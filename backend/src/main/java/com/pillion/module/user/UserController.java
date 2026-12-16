package com.pillion.module.user;

import com.pillion.common.ApiResponse;
import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.common.RouteEstimator;
import com.pillion.module.booking.Booking;
import com.pillion.module.booking.BookingRepository;
import com.pillion.module.booking.BookingStatus;
import com.pillion.module.review.ReviewRepository;
import com.pillion.module.ride.Ride;
import com.pillion.module.ride.RideRepository;
import com.pillion.module.ride.RideStatus;
import com.pillion.module.vehicle.VehicleRepository;
import com.pillion.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final RideRepository rideRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;

    public UserController(
            UserRepository userRepository,
            VehicleRepository vehicleRepository,
            RideRepository rideRepository,
            BookingRepository bookingRepository,
            ReviewRepository reviewRepository
    ) {
        this.userRepository = userRepository;
        this.vehicleRepository = vehicleRepository;
        this.rideRepository = rideRepository;
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
    }

    public record ProfileUpdateRequest(
            @NotBlank @Size(min = 2, max = 80) String fullName,
            @NotBlank @Size(min = 7, max = 24) @Pattern(regexp = "^[+\\d\\s()-]+$", message = "Phone number contains invalid characters") String phone,
            @Size(max = 400) String bio,
            @Size(max = 500) String profilePicture
    ) {}

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        UUID userId = principal.getId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        long vehiclesCount = vehicleRepository.countByOwnerId(userId);
        List<Ride> userRides = rideRepository.findByDriverId(userId);
        List<Booking> userBookings = bookingRepository.findByPassengerId(userId);

        Map<String, Object> summary = Map.of(
                "vehiclesCount", vehiclesCount,
                "publishedRidesCount", userRides.size(),
                "activeRidesCount", userRides.stream().filter(r -> r.getStatus() == RideStatus.ACTIVE).count(),
                "bookingsCount", userBookings.size(),
                "acceptedBookingsCount", userBookings.stream().filter(b -> b.getStatus() == BookingStatus.ACCEPTED).count()
        );

        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "user", DtoMapper.toUserDto(user),
                "summary", summary
        )));
    }

    @PutMapping("/profile")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProfileUpdateRequest request
    ) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        String safePicture = request.profilePicture() == null
                ? user.getProfilePicture()
                : RouteEstimator.sanitizeImageUrl(request.profilePicture());

        if (request.profilePicture() != null && !request.profilePicture().isBlank() && safePicture == null) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Profile picture must be a valid https:// URL.", "INVALID_IMAGE_URL");
        }

        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone().trim());
        user.setBio(request.bio() != null ? request.bio().trim() : "");
        user.setProfilePicture(safePicture);

        User saved = userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("user", DtoMapper.toUserDto(saved)), "Profile updated successfully."));
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPublicProfile(@PathVariable UUID id) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        var vehicles = vehicleRepository.findByOwnerIdOrderByCreatedAtDesc(id)
                .stream()
                .map(v -> DtoMapper.toVehicleDto(v, false))
                .toList();

        var reviews = reviewRepository.findByDriverIdOrderByCreatedAtDesc(id)
                .stream()
                .limit(20)
                .map(r -> DtoMapper.toReviewDto(r, true, false, false))
                .toList();

        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "user", DtoMapper.toPublicUserDto(target, false, false),
                "vehicles", vehicles,
                "reviews", reviews
        )));
    }
}
