package com.pillion.module.ride;

import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.common.RouteEstimator;
import com.pillion.module.booking.Booking;
import com.pillion.module.booking.BookingRepository;
import com.pillion.module.booking.BookingStatus;
import com.pillion.module.notification.NotificationService;
import com.pillion.module.notification.NotificationType;
import com.pillion.module.review.ReviewRepository;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRepository;
import com.pillion.module.user.UserRole;
import com.pillion.module.vehicle.Vehicle;
import com.pillion.module.vehicle.VehicleRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class RideService {

    private final RideRepository rideRepository;
    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;
    private final NotificationService notificationService;

    public RideService(
            RideRepository rideRepository,
            VehicleRepository vehicleRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository,
            ReviewRepository reviewRepository,
            NotificationService notificationService
    ) {
        this.rideRepository = rideRepository;
        this.vehicleRepository = vehicleRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(
            String origin,
            String destination,
            String date,
            Integer passengers,
            Integer minPrice,
            Integer maxPrice,
            Double minRating,
            String departureWindow,
            String sort,
            Integer page,
            Integer size
    ) {
        String todayIso = LocalDate.now().toString();
        String nowTime = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"));
        int safePage = page != null && page >= 0 ? page : 0;
        int safeSize = size != null && size >= 1 ? Math.min(size, 50) : 20;

        Specification<Ride> spec = (root, query, cb) -> {
            if (query != null && Long.class != query.getResultType() && long.class != query.getResultType()) {
                root.fetch("driver");
                root.fetch("vehicle");
            }
            Join<Ride, User> driverJoin = root.join("driver");
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), RideStatus.ACTIVE));
            predicates.add(cb.isFalse(driverJoin.get("suspended")));
            predicates.add(cb.or(
                    cb.greaterThan(root.get("departureDate"), todayIso),
                    cb.and(
                            cb.equal(root.get("departureDate"), todayIso),
                            cb.greaterThanOrEqualTo(root.get("departureTime"), nowTime)
                    )
            ));

            if (origin != null && !origin.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("origin")), "%" + origin.trim().toLowerCase() + "%"));
            }
            if (destination != null && !destination.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("destination")), "%" + destination.trim().toLowerCase() + "%"));
            }
            if (date != null && date.trim().matches("^\\d{4}-\\d{2}-\\d{2}$")) {
                predicates.add(cb.equal(root.get("departureDate"), date.trim()));
            }
            int minSeats = (passengers != null && passengers >= 1) ? passengers : 1;
            predicates.add(cb.greaterThanOrEqualTo(root.get("availableSeats"), minSeats));

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("pricePerSeat"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("pricePerSeat"), maxPrice));
            }
            if (minRating != null && minRating > 0) {
                predicates.add(cb.greaterThanOrEqualTo(driverJoin.get("averageRating"), minRating));
            }
            if (departureWindow != null && !departureWindow.isBlank() && !"all".equalsIgnoreCase(departureWindow)) {
                switch (departureWindow.toLowerCase()) {
                    case "morning" -> predicates.add(cb.lessThan(root.get("departureTime"), "12:00"));
                    case "afternoon" -> {
                        predicates.add(cb.greaterThanOrEqualTo(root.get("departureTime"), "12:00"));
                        predicates.add(cb.lessThan(root.get("departureTime"), "17:00"));
                    }
                    case "evening" -> predicates.add(cb.greaterThanOrEqualTo(root.get("departureTime"), "17:00"));
                    default -> {}
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sortSpec = switch (sort != null ? sort : "departure_asc") {
            case "price_asc" -> Sort.by(Sort.Order.asc("pricePerSeat"), Sort.Order.asc("departureDate"));
            case "rating_desc" -> Sort.by(Sort.Order.desc("driver.averageRating"), Sort.Order.asc("departureDate"));
            default -> Sort.by(Sort.Order.asc("departureDate"), Sort.Order.asc("departureTime"));
        };

        Page<Ride> resultPage = rideRepository.findAll(spec, PageRequest.of(safePage, safeSize, sortSpec));
        List<Map<String, Object>> rides = resultPage.getContent()
                .stream()
                .map(r -> DtoMapper.toRideDto(r, false, false, null, null))
                .toList();

        return Map.of(
                "rides", rides,
                "total", resultPage.getTotalElements(),
                "page", resultPage.getNumber(),
                "size", resultPage.getSize(),
                "totalPages", resultPage.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> myRides(UUID driverId) {
        List<Ride> rides = rideRepository.findByDriverIdOrderByDepartureDateDescCreatedAtDesc(driverId);
        List<UUID> rideIds = rides.stream().map(Ride::getId).toList();
        List<Booking> allBookings = rideIds.isEmpty() ? List.of() : bookingRepository.findByRideIdIn(rideIds);

        return rides.stream().map(ride -> {
            List<Booking> related = allBookings.stream().filter(b -> b.getRide().getId().equals(ride.getId())).toList();
            int pendingCount = (int) related.stream().filter(b -> b.getStatus() == BookingStatus.PENDING).count();
            int acceptedSeats = related.stream()
                    .filter(b -> b.getStatus() == BookingStatus.ACCEPTED)
                    .mapToInt(Booking::getSeatsRequested)
                    .sum();
            return DtoMapper.toRideDto(ride, true, pendingCount, acceptedSeats);
        }).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRideDetail(UUID rideId, UUID callerId) {
        Ride ride = rideRepository.findWithDetailsById(rideId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));

        boolean isDriver = callerId != null && callerId.equals(ride.getDriver().getId());

        var driverReviews = reviewRepository.findTop10ByDriverIdOrderByCreatedAtDesc(ride.getDriver().getId())
                .stream()
                .map(r -> DtoMapper.toReviewDto(r, true, false, false))
                .toList();

        List<Booking> rideBookings = callerId != null
                ? bookingRepository.findByRideIdOrderByCreatedAtDesc(rideId)
                : List.of();

        Booking myBooking = callerId != null
                ? rideBookings.stream().filter(b -> b.getPassenger().getId().equals(callerId)).findFirst().orElse(null)
                : null;

        boolean includeDriverPhone = isDriver || (myBooking != null && myBooking.getStatus() == BookingStatus.ACCEPTED);

        List<Map<String, Object>> confirmedPassengers = isDriver
                ? rideBookings.stream()
                        .filter(b -> b.getStatus() == BookingStatus.ACCEPTED)
                        .map(b -> {
                            Map<String, Object> item = new LinkedHashMap<>();
                            item.put("bookingId", b.getId().toString());
                            item.put("seatsRequested", b.getSeatsRequested());
                            item.put("note", b.getNote());
                            item.put("passenger", DtoMapper.toPublicUserDto(b.getPassenger(), true, true));
                            return item;
                        })
                        .toList()
                : List.of();

        Map<String, Object> myBookingDto = null;
        if (myBooking != null) {
            myBookingDto = new LinkedHashMap<>();
            myBookingDto.put("id", myBooking.getId().toString());
            myBookingDto.put("seatsRequested", myBooking.getSeatsRequested());
            myBookingDto.put("totalPrice", myBooking.getTotalPrice());
            myBookingDto.put("status", myBooking.getStatus().name());
            myBookingDto.put("note", myBooking.getNote());
            myBookingDto.put("createdAt", myBooking.getCreatedAt().toString());
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ride", DtoMapper.toRideDto(ride, includeDriverPhone, null, null));
        response.put("driverReviews", driverReviews);
        response.put("myBooking", myBookingDto);
        response.put("confirmedPassengers", confirmedPassengers);
        return response;
    }

    @Transactional
    public Map<String, Object> publish(UUID driverId, RideController.PublishRideRequest req) {
        Vehicle vehicle = vehicleRepository.findById(req.vehicleId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Selected vehicle was not found.", "VEHICLE_NOT_FOUND"));
        if (!vehicle.getOwner().getId().equals(driverId)) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only publish rides using your own registered vehicle.", "FORBIDDEN");
        }

        validateRideRules(req.origin(), req.destination(), req.departureDate(), req.departureTime(), req.availableSeats(), vehicle.getTotalSeats(), req.pricePerSeat());

        User driver = userRepository.findById(driverId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        RouteEstimator.RouteMetrics metrics = RouteEstimator.estimate(req.origin(), req.destination());

        Ride ride = new Ride();
        ride.setDriver(driver);
        ride.setVehicle(vehicle);
        ride.setOrigin(req.origin().trim());
        ride.setDestination(req.destination().trim());
        ride.setDepartureDate(req.departureDate().trim());
        ride.setDepartureTime(req.departureTime().trim());
        ride.setAvailableSeats(req.availableSeats());
        ride.setTotalOfferedSeats(req.availableSeats());
        ride.setPricePerSeat(req.pricePerSeat());
        ride.setStops(req.stops() != null ? req.stops() : List.of());
        ride.setDescription(req.description() != null ? req.description().trim() : "");
        ride.setPreferences(req.preferences() != null ? req.preferences() : List.of());
        ride.setStatus(RideStatus.ACTIVE);
        ride.setDistanceKm(metrics.distanceKm());
        ride.setEstimatedDurationMin(metrics.estimatedDurationMin());

        Ride saved = rideRepository.save(ride);

        if (driver.getRole() == UserRole.PASSENGER) {
            driver.setRole(UserRole.DRIVER);
            userRepository.save(driver);
        }

        return Map.of("ride", DtoMapper.toRideDto(saved, true, null, null));
    }

    @Transactional
    public Map<String, Object> update(UUID rideId, UUID driverId, RideController.PublishRideRequest req) {
        Ride existing = rideRepository.findByIdForUpdate(rideId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));
        if (!existing.getDriver().getId().equals(driverId)) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only edit your own rides.", "FORBIDDEN");
        }
        if (existing.getStatus() == RideStatus.CANCELLED || existing.getStatus() == RideStatus.COMPLETED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Completed or cancelled rides cannot be modified.", "RIDE_LOCKED");
        }

        Vehicle vehicle = vehicleRepository.findById(req.vehicleId())
                .filter(v -> v.getOwner().getId().equals(driverId))
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Selected vehicle was not found in your garage.", "VEHICLE_NOT_FOUND"));

        int acceptedSeats = bookingRepository.findByRideIdAndStatus(rideId, BookingStatus.ACCEPTED)
                .stream()
                .mapToInt(Booking::getSeatsRequested)
                .sum();

        int maxRemainingAllowed = vehicle.getTotalSeats() - acceptedSeats;
        if (maxRemainingAllowed <= 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    "Selected vehicle capacity (" + vehicle.getTotalSeats() + ") cannot accommodate existing confirmed bookings (" + acceptedSeats + ").",
                    "RIDE_RULE_VIOLATION"
            );
        }

        validateRideRules(
                req.origin(),
                req.destination(),
                req.departureDate(),
                req.departureTime(),
                req.availableSeats(),
                maxRemainingAllowed,
                req.pricePerSeat()
        );

        boolean scheduleOrRouteChanged = !existing.getOrigin().equalsIgnoreCase(req.origin().trim())
                || !existing.getDestination().equalsIgnoreCase(req.destination().trim())
                || !existing.getDepartureDate().equals(req.departureDate().trim())
                || !existing.getDepartureTime().equals(req.departureTime().trim());

        RouteEstimator.RouteMetrics metrics = RouteEstimator.estimate(req.origin(), req.destination());

        existing.setOrigin(req.origin().trim());
        existing.setDestination(req.destination().trim());
        existing.setDepartureDate(req.departureDate().trim());
        existing.setDepartureTime(req.departureTime().trim());
        existing.setAvailableSeats(req.availableSeats());
        existing.setTotalOfferedSeats(acceptedSeats + req.availableSeats());
        existing.setPricePerSeat(req.pricePerSeat());
        existing.setVehicle(vehicle);
        existing.setStops(req.stops() != null ? req.stops() : List.of());
        existing.setDescription(req.description() != null ? req.description().trim() : "");
        existing.setPreferences(req.preferences() != null ? req.preferences() : List.of());
        existing.setDistanceKm(metrics.distanceKm());
        existing.setEstimatedDurationMin(metrics.estimatedDurationMin());
        existing.setStatus(req.availableSeats() > 0 ? RideStatus.ACTIVE : RideStatus.FULL);

        Ride saved = rideRepository.save(existing);

        if (scheduleOrRouteChanged) {
            List<Booking> activeBookings = bookingRepository.findByRideIdAndStatusIn(
                    rideId, List.of(BookingStatus.PENDING, BookingStatus.ACCEPTED)
            );
            for (Booking booking : activeBookings) {
                notificationService.create(
                        booking.getPassenger().getId(),
                        NotificationType.RIDE_REMINDER,
                        "Ride Details Updated",
                        "Your upcoming ride was updated to " + saved.getOrigin() + " → " + saved.getDestination()
                                + " on " + saved.getDepartureDate() + " at " + saved.getDepartureTime() + ".",
                        rideId,
                        booking.getId()
                );
            }
        }

        return Map.of("ride", DtoMapper.toRideDto(saved, true, true, null, null));
    }

    @Transactional
    public Map<String, Object> cancel(UUID rideId, User caller) {
        Ride ride = rideRepository.findByIdForUpdate(rideId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));

        if (!ride.getDriver().getId().equals(caller.getId()) && caller.getRole() != UserRole.ADMIN) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only cancel your own rides.", "FORBIDDEN");
        }
        if (ride.getStatus() == RideStatus.CANCELLED || ride.getStatus() == RideStatus.COMPLETED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Ride is already closed.", "RIDE_ALREADY_CLOSED");
        }

        ride.setStatus(RideStatus.CANCELLED);
        ride.setAvailableSeats(0);
        rideRepository.save(ride);

        List<Booking> activeBookings = bookingRepository.findByRideIdAndStatusIn(
                rideId, List.of(BookingStatus.PENDING, BookingStatus.ACCEPTED)
        );
        for (Booking booking : activeBookings) {
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);
            notificationService.create(
                    booking.getPassenger().getId(),
                    NotificationType.RIDE_CANCELLED,
                    "Ride Cancelled by Driver",
                    "The journey from " + ride.getOrigin() + " to " + ride.getDestination()
                            + " on " + ride.getDepartureDate() + " has been cancelled.",
                    rideId,
                    booking.getId()
            );
        }

        return Map.of("rideId", rideId.toString(), "status", RideStatus.CANCELLED.name());
    }

    @Transactional
    public Map<String, Object> complete(UUID rideId, User caller) {
        Ride ride = rideRepository.findByIdForUpdate(rideId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Ride not found.", "RIDE_NOT_FOUND"));

        if (!ride.getDriver().getId().equals(caller.getId()) && caller.getRole() != UserRole.ADMIN) {
            throw new AppException(HttpStatus.FORBIDDEN, "Only the driver can mark this ride completed.", "FORBIDDEN");
        }
        if (ride.getStatus() == RideStatus.CANCELLED || ride.getStatus() == RideStatus.COMPLETED) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Ride is already closed.", "RIDE_ALREADY_CLOSED");
        }

        ride.setStatus(RideStatus.COMPLETED);
        ride.setAvailableSeats(0);
        rideRepository.save(ride);

        User driver = ride.getDriver();
        driver.setTotalCompletedRides(driver.getTotalCompletedRides() + 1);
        userRepository.save(driver);

        List<Booking> acceptedBookings = bookingRepository.findByRideIdAndStatus(rideId, BookingStatus.ACCEPTED);
        for (Booking b : acceptedBookings) {
            User passenger = b.getPassenger();
            passenger.setTotalCompletedRides(passenger.getTotalCompletedRides() + 1);
            userRepository.save(passenger);

            notificationService.create(
                    passenger.getId(),
                    NotificationType.RIDE_REMINDER,
                    "Journey Completed — Leave a Review",
                    "Your trip from " + ride.getOrigin() + " to " + ride.getDestination()
                            + " is complete. Share a rating for your driver!",
                    rideId,
                    b.getId()
            );
        }

        return Map.of("rideId", rideId.toString(), "status", RideStatus.COMPLETED.name());
    }

    private void validateRideRules(
            String origin,
            String destination,
            String departureDate,
            String departureTime,
            int availableSeats,
            int vehicleTotalSeats,
            int pricePerSeat
    ) {
        if (origin.trim().equalsIgnoreCase(destination.trim())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Starting location and destination must be different.", "RIDE_RULE_VIOLATION");
        }

        LocalDate today = LocalDate.now();
        LocalDate depDate = LocalDate.parse(departureDate.trim());
        if (depDate.isBefore(today)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Departure date cannot be in the past.", "RIDE_RULE_VIOLATION");
        }
        if (depDate.isEqual(today)) {
            String nowTime = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"));
            if (departureTime.trim().compareTo(nowTime) <= 0) {
                throw new AppException(HttpStatus.BAD_REQUEST, "Departure time for today must be in the future.", "RIDE_RULE_VIOLATION");
            }
        }
        if (availableSeats < 1) {
            throw new AppException(HttpStatus.BAD_REQUEST, "You must offer at least 1 available seat.", "RIDE_RULE_VIOLATION");
        }
        if (availableSeats > vehicleTotalSeats) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    "Available seats (" + availableSeats + ") cannot exceed remaining vehicle capacity (" + vehicleTotalSeats + ").",
                    "RIDE_RULE_VIOLATION"
            );
        }
        if (pricePerSeat < 1) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Price per passenger must be at least $1.", "RIDE_RULE_VIOLATION");
        }
    }
}
