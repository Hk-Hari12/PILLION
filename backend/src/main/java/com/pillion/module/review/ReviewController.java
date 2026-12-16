package com.pillion.module.review;

import com.pillion.common.ApiResponse;
import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.module.booking.Booking;
import com.pillion.module.booking.BookingRepository;
import com.pillion.module.booking.BookingStatus;
import com.pillion.module.ride.Ride;
import com.pillion.module.ride.RideStatus;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRepository;
import com.pillion.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;

    public ReviewController(
            ReviewRepository reviewRepository,
            BookingRepository bookingRepository,
            UserRepository userRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
    }

    public record CreateReviewRequest(
            @NotNull UUID bookingId,
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(min = 6, max = 500) String comment
    ) {}

    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateReviewRequest request
    ) {
        Booking booking = bookingRepository.findByIdForUpdate(request.bookingId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Booking not found.", "BOOKING_NOT_FOUND"));
        Ride ride = booking.getRide();

        if (!booking.getPassenger().getId().equals(principal.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only review rides you booked.", "FORBIDDEN");
        }
        if (booking.getStatus() != BookingStatus.ACCEPTED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Only confirmed bookings can be reviewed.", "REVIEW_NOT_ELIGIBLE");
        }
        if (ride.getStatus() != RideStatus.COMPLETED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Reviews can be submitted after the journey is completed.", "REVIEW_NOT_ELIGIBLE");
        }
        if (reviewRepository.existsByBookingId(booking.getId())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "You have already submitted a review for this booking.", "REVIEW_NOT_ELIGIBLE");
        }

        User driver = userRepository.findByIdForUpdate(ride.getDriver().getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Driver not found.", "USER_NOT_FOUND"));
        User reviewer = userRepository.findById(principal.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        Review review = new Review();
        review.setBooking(booking);
        review.setRide(ride);
        review.setReviewer(reviewer);
        review.setDriver(driver);
        review.setRating(request.rating());
        review.setComment(request.comment().trim());
        Review saved = reviewRepository.save(review);

        int totalRatings = driver.getTotalRatings() + 1;
        double sum = driver.getAverageRating() * driver.getTotalRatings() + request.rating();
        double averageRating = Math.round((sum / totalRatings) * 100.0) / 100.0;
        driver.setTotalRatings(totalRatings);
        driver.setAverageRating(averageRating);
        userRepository.save(driver);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(
                        Map.of("review", DtoMapper.toReviewDto(saved, false, false, false)),
                        "Review published. Thank you for rating your journey."
                ));
    }

    @GetMapping("/driver/{driverId}")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> driverReviews(@PathVariable UUID driverId) {
        var list = reviewRepository.findByDriverIdOrderByCreatedAtDesc(driverId)
                .stream()
                .map(r -> DtoMapper.toReviewDto(r, true, false, true))
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(Map.of("reviews", list)));
    }

    @GetMapping("/my-reviews")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> myReviews(@AuthenticationPrincipal UserPrincipal principal) {
        UUID userId = principal.getId();

        var received = reviewRepository.findByDriverIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(r -> DtoMapper.toReviewDto(r, true, false, true))
                .toList();

        var written = reviewRepository.findByReviewerIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(r -> DtoMapper.toReviewDto(r, false, true, true))
                .toList();

        List<Booking> completedBookings = bookingRepository.findByPassengerIdOrderByCreatedAtDesc(userId)
                .stream()
                .filter(b -> b.getStatus() == BookingStatus.ACCEPTED && b.getRide().getStatus() == RideStatus.COMPLETED)
                .toList();

        List<UUID> completedIds = completedBookings.stream().map(Booking::getId).toList();
        Set<UUID> reviewedIds = completedIds.isEmpty()
                ? Set.of()
                : reviewRepository.findByBookingIdIn(completedIds).stream()
                        .map(r -> r.getBooking().getId())
                        .collect(Collectors.toSet());

        List<Map<String, Object>> pendingReviewBookings = completedBookings.stream()
                .filter(b -> !reviewedIds.contains(b.getId()))
                .map(b -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("bookingId", b.getId().toString());
                    item.put("rideId", b.getRide().getId().toString());
                    item.put("origin", b.getRide().getOrigin());
                    item.put("destination", b.getRide().getDestination());
                    item.put("departureDate", b.getRide().getDepartureDate());
                    item.put("driver", DtoMapper.toPublicUserDto(b.getRide().getDriver(), false, false));
                    return item;
                })
                .toList();

        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "received", received,
                "written", written,
                "pendingReviewBookings", pendingReviewBookings
        )));
    }
}
