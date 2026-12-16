package com.pillion.module.admin;

import com.pillion.common.ApiResponse;
import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.module.booking.Booking;
import com.pillion.module.booking.BookingRepository;
import com.pillion.module.booking.BookingStatus;
import com.pillion.module.notification.NotificationService;
import com.pillion.module.notification.NotificationType;
import com.pillion.module.ride.Ride;
import com.pillion.module.ride.RideRepository;
import com.pillion.module.ride.RideStatus;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRepository;
import com.pillion.module.user.UserRole;
import com.pillion.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository userRepository;
    private final RideRepository rideRepository;
    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;

    public AdminController(
            UserRepository userRepository,
            RideRepository rideRepository,
            BookingRepository bookingRepository,
            NotificationService notificationService
    ) {
        this.userRepository = userRepository;
        this.rideRepository = rideRepository;
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
    }

    public record SuspendUserRequest(Boolean isSuspended) {}
    public record UpdateUserRoleRequest(UserRole role) {}
    public record ModerateRideRequest(String reason) {}

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> dashboard() {
        List<User> allUsers = userRepository.findAllByOrderByCreatedAtDesc();
        List<Ride> allRides = rideRepository.findAllByOrderByCreatedAtDesc();
        List<Booking> allBookings = bookingRepository.findAllByOrderByCreatedAtDesc();

        int totalRides = allRides.size();
        long averageFare = totalRides > 0
                ? Math.round(allRides.stream().mapToInt(Ride::getPricePerSeat).average().orElse(0.0))
                : 0;

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", allUsers.size());
        stats.put("totalDrivers", allUsers.stream().filter(u -> u.getRole() == UserRole.DRIVER || u.getRole() == UserRole.ADMIN).count());
        stats.put("suspendedUsers", allUsers.stream().filter(User::isSuspended).count());
        stats.put("totalRides", totalRides);
        stats.put("activeRides", allRides.stream().filter(r -> r.getStatus() == RideStatus.ACTIVE).count());
        stats.put("completedRides", allRides.stream().filter(r -> r.getStatus() == RideStatus.COMPLETED).count());
        stats.put("totalBookings", allBookings.size());
        stats.put("acceptedBookings", allBookings.stream().filter(b -> b.getStatus() == BookingStatus.ACCEPTED).count());
        stats.put("pendingBookings", allBookings.stream().filter(b -> b.getStatus() == BookingStatus.PENDING).count());
        stats.put("averageFare", averageFare);

        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "stats", stats,
                "recentUsers", allUsers.stream().limit(6).map(DtoMapper::toUserDto).toList(),
                "recentRides", allRides.stream().limit(6).map(r -> DtoMapper.toRideDto(r, false, null, null)).toList(),
                "recentBookings", allBookings.stream().limit(6).map(b -> DtoMapper.toBookingDto(
                        b,
                        null,
                        DtoMapper.toPublicUserDto(b.getPassenger(), true, true),
                        DtoMapper.toRideDto(b.getRide(), false, null, null)
                )).toList()
        )));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> users(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<User> result = userRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize));
        var list = result.getContent().stream().map(DtoMapper::toUserDto).toList();
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "users", list,
                "page", result.getNumber(),
                "totalPages", result.getTotalPages(),
                "totalElements", result.getTotalElements()
        )));
    }

    @PatchMapping("/users/{id}/suspend")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> suspendUser(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) SuspendUserRequest request
    ) {
        if (id.equals(principal.getId())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "You cannot suspend your own administrator account.", "SELF_SUSPEND");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        boolean nextSuspended = (request != null && request.isSuspended() != null)
                ? request.isSuspended()
                : !target.isSuspended();
        target.setSuspended(nextSuspended);
        User saved = userRepository.save(target);

        return ResponseEntity.ok(ApiResponse.ok(
                Map.of("user", DtoMapper.toUserDto(saved)),
                nextSuspended ? "User account suspended." : "User account reinstated."
        ));
    }

    @PatchMapping("/users/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateUserRole(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody UpdateUserRoleRequest request
    ) {
        if (request == null || request.role() == null) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Role is required.", "INVALID_ROLE");
        }
        if (id.equals(principal.getId())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "You cannot change your own administrator role.", "SELF_ROLE_CHANGE");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));
        target.setRole(request.role());
        User saved = userRepository.save(target);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("user", DtoMapper.toUserDto(saved)), "User role updated."));
    }

    @GetMapping("/rides")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> rides(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<Ride> result = rideRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize));
        var list = result.getContent().stream()
                .map(r -> DtoMapper.toRideDto(r, true, true, null, null))
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "rides", list,
                "page", result.getNumber(),
                "totalPages", result.getTotalPages(),
                "totalElements", result.getTotalElements()
        )));
    }

    @DeleteMapping("/rides/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> removeRide(
            @PathVariable UUID id,
            @RequestBody(required = false) ModerateRideRequest request
    ) {
        Ride ride = rideRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));

        if (ride.getStatus() == RideStatus.COMPLETED || ride.getStatus() == RideStatus.CANCELLED) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    "Completed or already cancelled rides cannot be moderated.",
                    "RIDE_ALREADY_CLOSED"
            );
        }

        String reason = request != null && request.reason() != null && !request.reason().isBlank()
                ? request.reason().trim()
                : "Cancelled by platform moderation";

        ride.setStatus(RideStatus.CANCELLED);
        ride.setAvailableSeats(0);
        ride.setModeratedAt(Instant.now());
        ride.setModerationReason(reason);
        rideRepository.save(ride);

        List<Booking> activeBookings = bookingRepository.findByRideIdAndStatusIn(
                id, List.of(BookingStatus.PENDING, BookingStatus.ACCEPTED)
        );
        for (Booking booking : activeBookings) {
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);
            notificationService.create(
                    booking.getPassenger().getId(),
                    NotificationType.RIDE_CANCELLED,
                    "Booked Ride Cancelled",
                    "The ride " + ride.getOrigin() + " → " + ride.getDestination()
                            + " (" + ride.getDepartureDate() + ") was cancelled by platform moderation.",
                    id,
                    booking.getId()
            );
        }

        notificationService.create(
                ride.getDriver().getId(),
                NotificationType.RIDE_CANCELLED,
                "Ride Cancelled by Moderation",
                "Your ride " + ride.getOrigin() + " → " + ride.getDestination()
                        + " (" + ride.getDepartureDate() + ") was cancelled by an administrator.",
                id,
                null
        );

        return ResponseEntity.ok(ApiResponse.ok(
                Map.of("rideId", id.toString(), "status", RideStatus.CANCELLED.name()),
                "Ride cancelled by moderation and affected users notified."
        ));
    }

    @GetMapping("/bookings")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> bookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<Booking> result = bookingRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize));
        var list = result.getContent().stream().map(b -> DtoMapper.toBookingDto(
                b,
                null,
                DtoMapper.toPublicUserDto(b.getPassenger(), true, true),
                DtoMapper.toRideDto(b.getRide(), false, false, null, null)
        )).toList();
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "bookings", list,
                "page", result.getNumber(),
                "totalPages", result.getTotalPages(),
                "totalElements", result.getTotalElements()
        )));
    }
}
