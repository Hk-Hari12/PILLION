package com.pillion.common;

import com.pillion.module.booking.Booking;
import com.pillion.module.notification.Notification;
import com.pillion.module.review.Review;
import com.pillion.module.ride.Ride;
import com.pillion.module.user.User;
import com.pillion.module.vehicle.Vehicle;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Serializes JPA entities into the exact JSON DTO shapes consumed by the React frontend.
 */
public final class DtoMapper {

    private DtoMapper() {}

    public static Map<String, Object> toUserDto(User u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", u.getId().toString());
        map.put("fullName", u.getFullName());
        map.put("email", u.getEmail());
        map.put("phone", u.getPhone());
        map.put("profilePicture", u.getProfilePicture());
        map.put("bio", u.getBio());
        map.put("role", u.getRole().name());
        map.put("isSuspended", u.isSuspended());
        map.put("averageRating", u.getAverageRating());
        map.put("totalRatings", u.getTotalRatings());
        map.put("totalCompletedRides", u.getTotalCompletedRides());
        map.put("createdAt", u.getCreatedAt().toString());
        return map;
    }

    public static Map<String, Object> toPublicUserDto(User u, boolean includePhone, boolean includeEmail) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", u.getId().toString());
        map.put("fullName", u.getFullName());
        map.put("profilePicture", u.getProfilePicture());
        map.put("bio", u.getBio());
        map.put("role", u.getRole().name());
        map.put("averageRating", u.getAverageRating());
        map.put("totalRatings", u.getTotalRatings());
        map.put("totalCompletedRides", u.getTotalCompletedRides());
        map.put("createdAt", u.getCreatedAt().toString());
        if (includePhone) {
            map.put("phone", u.getPhone());
        }
        if (includeEmail) {
            map.put("email", u.getEmail());
        }
        return map;
    }

    public static Map<String, Object> toVehicleDto(Vehicle v) {
        return toVehicleDto(v, true);
    }

    public static Map<String, Object> toVehicleDto(Vehicle v, boolean includeRegistration) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", v.getId().toString());
        map.put("ownerId", v.getOwner().getId().toString());
        map.put("brand", v.getBrand());
        map.put("model", v.getModel());
        if (includeRegistration) {
            map.put("registrationNumber", v.getRegistrationNumber());
        }
        map.put("vehicleType", v.getVehicleType().name());
        map.put("color", v.getColor());
        map.put("totalSeats", v.getTotalSeats());
        map.put("createdAt", v.getCreatedAt().toString());
        return map;
    }

    public static Map<String, Object> toRideDto(
            Ride r,
            boolean includeDriverPhone,
            Integer pendingRequestsCount,
            Integer acceptedSeatsCount
    ) {
        return toRideDto(r, includeDriverPhone, includeDriverPhone, pendingRequestsCount, acceptedSeatsCount);
    }

    public static Map<String, Object> toRideDto(
            Ride r,
            boolean includeDriverPhone,
            boolean includeVehicleRegistration,
            Integer pendingRequestsCount,
            Integer acceptedSeatsCount
    ) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", r.getId().toString());
        map.put("driverId", r.getDriver().getId().toString());
        map.put("vehicleId", r.getVehicle().getId().toString());
        map.put("origin", r.getOrigin());
        map.put("destination", r.getDestination());
        map.put("departureDate", r.getDepartureDate());
        map.put("departureTime", r.getDepartureTime());
        map.put("availableSeats", r.getAvailableSeats());
        map.put("totalOfferedSeats", r.getTotalOfferedSeats());
        map.put("pricePerSeat", r.getPricePerSeat());
        map.put("stops", r.getStops() != null ? r.getStops() : List.of());
        map.put("description", r.getDescription());
        map.put("preferences", r.getPreferences() != null ? r.getPreferences() : List.of());
        map.put("status", r.getStatus().name());
        map.put("distanceKm", r.getDistanceKm());
        map.put("estimatedDurationMin", r.getEstimatedDurationMin());
        map.put("createdAt", r.getCreatedAt().toString());
        map.put("driver", toPublicUserDto(r.getDriver(), includeDriverPhone, false));
        map.put("vehicle", toVehicleDto(r.getVehicle(), includeVehicleRegistration));
        if (pendingRequestsCount != null) {
            map.put("pendingRequestsCount", pendingRequestsCount);
        }
        if (acceptedSeatsCount != null) {
            map.put("acceptedSeatsCount", acceptedSeatsCount);
        }
        return map;
    }

    public static Map<String, Object> toBookingDto(
            Booking b,
            Boolean hasReview,
            Map<String, Object> passengerDto,
            Map<String, Object> rideDto
    ) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", b.getId().toString());
        map.put("rideId", b.getRide().getId().toString());
        map.put("passengerId", b.getPassenger().getId().toString());
        map.put("seatsRequested", b.getSeatsRequested());
        map.put("totalPrice", b.getTotalPrice());
        map.put("status", b.getStatus().name());
        map.put("note", b.getNote());
        map.put("createdAt", b.getCreatedAt().toString());
        if (hasReview != null) {
            map.put("hasReview", hasReview);
        }
        if (passengerDto != null) {
            map.put("passenger", passengerDto);
        }
        if (rideDto != null) {
            map.put("ride", rideDto);
        }
        return map;
    }

    public static Map<String, Object> toReviewDto(Review rev, boolean includeReviewer, boolean includeDriver, boolean includeRideSummary) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", rev.getId().toString());
        map.put("bookingId", rev.getBooking().getId().toString());
        map.put("rideId", rev.getRide().getId().toString());
        map.put("reviewerId", rev.getReviewer().getId().toString());
        map.put("driverId", rev.getDriver().getId().toString());
        map.put("rating", rev.getRating());
        map.put("comment", rev.getComment());
        map.put("createdAt", rev.getCreatedAt().toString());
        if (includeReviewer) {
            map.put("reviewer", toPublicUserDto(rev.getReviewer(), false, false));
        }
        if (includeDriver) {
            map.put("driver", toPublicUserDto(rev.getDriver(), false, false));
        }
        if (includeRideSummary) {
            Map<String, Object> summary = new LinkedHashMap<>();
            summary.put("origin", rev.getRide().getOrigin());
            summary.put("destination", rev.getRide().getDestination());
            summary.put("departureDate", rev.getRide().getDepartureDate());
            map.put("rideSummary", summary);
        }
        return map;
    }

    public static Map<String, Object> toNotificationDto(Notification n) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", n.getId().toString());
        map.put("userId", n.getUser().getId().toString());
        map.put("type", n.getType().name());
        map.put("title", n.getTitle());
        map.put("message", n.getMessage());
        map.put("relatedRideId", n.getRelatedRideId() != null ? n.getRelatedRideId().toString() : null);
        map.put("relatedBookingId", n.getRelatedBookingId() != null ? n.getRelatedBookingId().toString() : null);
        map.put("isRead", n.isRead());
        map.put("createdAt", n.getCreatedAt().toString());
        return map;
    }
}
