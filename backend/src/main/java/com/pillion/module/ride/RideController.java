package com.pillion.module.ride;

import com.pillion.common.ApiResponse;
import com.pillion.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/rides")
public class RideController {

    private final RideService rideService;

    public RideController(RideService rideService) {
        this.rideService = rideService;
    }

    public record PublishRideRequest(
            @NotBlank @Size(min = 2, max = 100) String origin,
            @NotBlank @Size(min = 2, max = 100) String destination,
            @NotBlank @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "Use YYYY-MM-DD date format") String departureDate,
            @NotBlank @Pattern(regexp = "^\\d{2}:\\d{2}$", message = "Use HH:mm time format") String departureTime,
            @Min(1) @Max(8) int availableSeats,
            @Min(1) @Max(2000) int pricePerSeat,
            @NotNull UUID vehicleId,
            @Size(max = 6) List<@NotBlank @Size(max = 80) String> stops,
            @Size(max = 600) String description,
            @Size(max = 10) List<@NotBlank @Size(max = 50) String> preferences
    ) {}

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Map<String, Object>>> search(
            @RequestParam(required = false) String origin,
            @RequestParam(required = false) String destination,
            @RequestParam(required = false) String date,
            @RequestParam(required = false, defaultValue = "1") Integer passengers,
            @RequestParam(required = false) Integer minPrice,
            @RequestParam(required = false) Integer maxPrice,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false, defaultValue = "all") String departureWindow,
            @RequestParam(required = false, defaultValue = "departure_asc") String sort,
            @RequestParam(required = false, defaultValue = "0") Integer page,
            @RequestParam(required = false, defaultValue = "20") Integer size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                rideService.search(origin, destination, date, passengers, minPrice, maxPrice, minRating, departureWindow, sort, page, size)
        ));
    }

    @GetMapping("/my-rides")
    public ResponseEntity<ApiResponse<Map<String, Object>>> myRides(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("rides", rideService.myRides(principal.getId()))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UUID callerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok(rideService.getRideDetail(id, callerId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> publish(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PublishRideRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(rideService.publish(principal.getId(), request), "Ride published successfully."));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> update(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PublishRideRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(rideService.update(id, principal.getId(), request), "Ride updated successfully."));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cancel(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(rideService.cancel(id, principal.getUser()), "Ride cancelled and passengers notified."));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<Map<String, Object>>> complete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(rideService.complete(id, principal.getUser()), "Journey marked as completed."));
    }
}
