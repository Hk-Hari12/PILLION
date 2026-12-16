package com.pillion.module.booking;

import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.module.notification.NotificationService;
import com.pillion.module.notification.NotificationType;
import com.pillion.module.review.Review;
import com.pillion.module.review.ReviewRepository;
import com.pillion.module.ride.Ride;
import com.pillion.module.ride.RideRepository;
import com.pillion.module.ride.RideStatus;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRepository;
import com.pillion.module.user.UserRole;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final RideRepository rideRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final NotificationService notificationService;

    public BookingService(
            BookingRepository bookingRepository,
            RideRepository rideRepository,
            UserRepository userRepository,
            ReviewRepository reviewRepository,
            NotificationService notificationService
    ) {
        this.bookingRepository = bookingRepository;
        this.rideRepository = rideRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public Map<String, Object> create(User passenger, BookingController.CreateBookingRequest req) {
        Ride ride = rideRepository.findByIdForUpdate(req.rideId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));

        if (ride.getDriver().getId().equals(passenger.getId())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "You cannot book a seat on your own ride.", "BOOKING_RULE_VIOLATION");
        }
        if (ride.getStatus() != RideStatus.ACTIVE) {
            throw new AppException(HttpStatus.BAD_REQUEST, "This ride is currently " + ride.getStatus().name().toLowerCase() + " and not accepting requests.", "BOOKING_RULE_VIOLATION");
        }

        List<Booking> existing = bookingRepository.findByRideIdAndPassengerId(ride.getId(), passenger.getId());
        boolean hasActive = existing.stream().anyMatch(b -> b.getStatus() == BookingStatus.PENDING || b.getStatus() == BookingStatus.ACCEPTED);
        if (hasActive) {
            throw new AppException(HttpStatus.BAD_REQUEST, "You already have an active booking request for this ride.", "BOOKING_RULE_VIOLATION");
        }
        if (req.seatsRequested() > ride.getAvailableSeats()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    "Only " + ride.getAvailableSeats() + " seat" + (ride.getAvailableSeats() == 1 ? "" : "s") + " remaining on this ride.",
                    "BOOKING_RULE_VIOLATION"
            );
        }

        User managedPassenger = userRepository.findById(passenger.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        Booking booking = new Booking();
        booking.setRide(ride);
        booking.setPassenger(managedPassenger);
        booking.setSeatsRequested(req.seatsRequested());
        booking.setTotalPrice(ride.getPricePerSeat() * req.seatsRequested());
        booking.setStatus(BookingStatus.PENDING);
        booking.setNote(req.note() != null ? req.note().trim() : "");

        Booking saved = bookingRepository.save(booking);

        notificationService.create(
                ride.getDriver().getId(),
                NotificationType.BOOKING_REQUEST,
                "New Seat Request",
                managedPassenger.getFullName() + " requested " + saved.getSeatsRequested()
                        + " seat" + (saved.getSeatsRequested() == 1 ? "" : "s")
                        + " on " + ride.getOrigin() + " → " + ride.getDestination()
                        + " (" + ride.getDepartureDate() + ").",
                ride.getId(),
                saved.getId()
        );

        return Map.of("booking", DtoMapper.toBookingDto(saved, null, null, null));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> myBookings(UUID passengerId) {
        List<Booking> rows = bookingRepository.findByPassengerIdOrderByCreatedAtDesc(passengerId);
        List<UUID> bookingIds = rows.stream().map(Booking::getId).toList();
        Set<UUID> reviewedIds = bookingIds.isEmpty()
                ? Set.of()
                : reviewRepository.findByBookingIdIn(bookingIds).stream()
                        .map(r -> r.getBooking().getId())
                        .collect(Collectors.toSet());

        return rows.stream().map(b -> DtoMapper.toBookingDto(
                b,
                reviewedIds.contains(b.getId()),
                null,
                DtoMapper.toRideDto(b.getRide(), b.getStatus() == BookingStatus.ACCEPTED, null, null)
        )).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> driverRequests(UUID driverId) {
        return bookingRepository.findByRideDriverIdOrderByCreatedAtDesc(driverId).stream().map(b -> {
            boolean accepted = b.getStatus() == BookingStatus.ACCEPTED;
            return DtoMapper.toBookingDto(
                    b,
                    null,
                    DtoMapper.toPublicUserDto(b.getPassenger(), accepted, accepted),
                    DtoMapper.toRideDto(b.getRide(), true, null, null)
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> rideBookings(UUID rideId, User caller) {
        Ride ride = rideRepository.findWithDetailsById(rideId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));
        if (!ride.getDriver().getId().equals(caller.getId()) && caller.getRole() != UserRole.ADMIN) {
            throw new AppException(HttpStatus.FORBIDDEN, "Only the driver can view bookings for this ride.", "FORBIDDEN");
        }
        return bookingRepository.findByRideIdOrderByCreatedAtDesc(rideId).stream().map(b -> {
            boolean accepted = b.getStatus() == BookingStatus.ACCEPTED;
            return DtoMapper.toBookingDto(
                    b,
                    null,
                    DtoMapper.toPublicUserDto(b.getPassenger(), accepted, accepted),
                    null
            );
        }).toList();
    }

    @Transactional
    public Map<String, Object> accept(UUID bookingId, User driver) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Booking request not found.", "BOOKING_NOT_FOUND"));
        Ride ride = rideRepository.findByIdForUpdate(booking.getRide().getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Associated ride not found.", "RIDE_NOT_FOUND"));

        if (!ride.getDriver().getId().equals(driver.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, "Only the ride driver can accept this booking.", "FORBIDDEN");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new AppException(HttpStatus.CONFLICT, "Only pending booking requests can be accepted.", "ACCEPT_RULE_VIOLATION");
        }
        if (ride.getStatus() != RideStatus.ACTIVE) {
            throw new AppException(HttpStatus.CONFLICT, "Cannot accept bookings for a ride that is not active.", "ACCEPT_RULE_VIOLATION");
        }
        if (booking.getSeatsRequested() > ride.getAvailableSeats()) {
            throw new AppException(HttpStatus.CONFLICT, "Not enough seats remaining to accept this request.", "ACCEPT_RULE_VIOLATION");
        }

        int nextSeats = ride.getAvailableSeats() - booking.getSeatsRequested();
        RideStatus nextStatus = nextSeats == 0 ? RideStatus.FULL : RideStatus.ACTIVE;
        ride.setAvailableSeats(nextSeats);
        ride.setStatus(nextStatus);
        rideRepository.save(ride);

        booking.setStatus(BookingStatus.ACCEPTED);
        bookingRepository.save(booking);

        notificationService.create(
                booking.getPassenger().getId(),
                NotificationType.BOOKING_ACCEPTED,
                "Seat Request Confirmed",
                driver.getFullName() + " accepted your request for " + booking.getSeatsRequested()
                        + " seat" + (booking.getSeatsRequested() == 1 ? "" : "s")
                        + " on " + ride.getOrigin() + " → " + ride.getDestination()
                        + " (" + ride.getDepartureDate() + ").",
                ride.getId(),
                booking.getId()
        );

        return Map.of(
                "bookingId", bookingId.toString(),
                "status", BookingStatus.ACCEPTED.name(),
                "availableSeats", nextSeats,
                "rideStatus", nextStatus.name()
        );
    }

    @Transactional
    public Map<String, Object> reject(UUID bookingId, User driver) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Booking request not found.", "BOOKING_NOT_FOUND"));
        Ride ride = rideRepository.findWithDetailsById(booking.getRide().getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Associated ride not found.", "RIDE_NOT_FOUND"));

        if (!ride.getDriver().getId().equals(driver.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, "Only the ride driver can reject this booking.", "FORBIDDEN");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Only pending requests can be rejected.", "INVALID_STATUS");
        }

        booking.setStatus(BookingStatus.REJECTED);
        bookingRepository.save(booking);

        notificationService.create(
                booking.getPassenger().getId(),
                NotificationType.BOOKING_REJECTED,
                "Seat Request Declined",
                "Your request for " + ride.getOrigin() + " → " + ride.getDestination()
                        + " on " + ride.getDepartureDate() + " was declined by the driver.",
                ride.getId(),
                booking.getId()
        );

        return Map.of("bookingId", bookingId.toString(), "status", BookingStatus.REJECTED.name());
    }

    @Transactional
    public Map<String, Object> cancel(UUID bookingId, User caller) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Booking not found.", "BOOKING_NOT_FOUND"));
        if (!booking.getPassenger().getId().equals(caller.getId()) && caller.getRole() != UserRole.ADMIN) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only cancel your own bookings.", "FORBIDDEN");
        }

        Ride ride = rideRepository.findByIdForUpdate(booking.getRide().getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Associated ride not found.", "RIDE_NOT_FOUND"));

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.REJECTED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "This booking is already closed.", "CANCEL_RULE_VIOLATION");
        }
        if (ride.getStatus() == RideStatus.COMPLETED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Completed journeys cannot be cancelled.", "CANCEL_RULE_VIOLATION");
        }

        boolean wasAccepted = booking.getStatus() == BookingStatus.ACCEPTED;
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        int restoredSeats = ride.getAvailableSeats();
        if (wasAccepted && (ride.getStatus() == RideStatus.ACTIVE || ride.getStatus() == RideStatus.FULL)) {
            restoredSeats = Math.min(ride.getTotalOfferedSeats(), ride.getAvailableSeats() + booking.getSeatsRequested());
            ride.setAvailableSeats(restoredSeats);
            if (restoredSeats > 0) {
                ride.setStatus(RideStatus.ACTIVE);
            }
            rideRepository.save(ride);
        }

        notificationService.create(
                ride.getDriver().getId(),
                NotificationType.RIDE_CANCELLED,
                "Passenger Cancelled Booking",
                caller.getFullName() + " cancelled their " + (wasAccepted ? "confirmed" : "pending")
                        + " booking on " + ride.getOrigin() + " → " + ride.getDestination() + ".",
                ride.getId(),
                booking.getId()
        );

        return Map.of(
                "bookingId", bookingId.toString(),
                "status", BookingStatus.CANCELLED.name(),
                "availableSeats", restoredSeats,
                "wasAccepted", wasAccepted
        );
    }
}
