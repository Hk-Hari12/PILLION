package com.pillion.module.booking;

import com.pillion.common.ApiResponse;
import com.pillion.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    public record CreateBookingRequest(
            @NotNull UUID rideId,
            @Min(1) @Max(8) int seatsRequested,
            @Size(max = 300) String note
    ) {}

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateBookingRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(bookingService.create(principal.getUser(), request), "Booking request sent to the driver."));
    }

    @GetMapping("/my-bookings")
    public ResponseEntity<ApiResponse<Map<String, Object>>> myBookings(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("bookings", bookingService.myBookings(principal.getId()))));
    }

    @GetMapping("/driver-requests")
    public ResponseEntity<ApiResponse<Map<String, Object>>> driverRequests(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("bookings", bookingService.driverRequests(principal.getId()))));
    }

    @GetMapping("/ride/{rideId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> rideBookings(
            @PathVariable UUID rideId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("bookings", bookingService.rideBookings(rideId, principal.getUser()))));
    }

    @PatchMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<Map<String, Object>>> accept(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.accept(id, principal.getUser()), "Booking accepted and seat availability updated."));
    }

    @PatchMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<Map<String, Object>>> reject(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.reject(id, principal.getUser()), "Booking request rejected."));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cancel(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Map<String, Object> result = bookingService.cancel(id, principal.getUser());
        boolean wasAccepted = Boolean.TRUE.equals(result.get("wasAccepted"));
        String msg = wasAccepted ? "Booking cancelled and seats restored to the ride." : "Booking request cancelled.";
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "bookingId", result.get("bookingId"),
                "status", result.get("status"),
                "availableSeats", result.get("availableSeats")
        ), msg));
    }
}
