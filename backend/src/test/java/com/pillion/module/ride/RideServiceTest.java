package com.pillion.module.ride;

import com.pillion.common.AppException;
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
import com.pillion.module.vehicle.VehicleType;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class RideServiceTest {

    @SuppressWarnings("unchecked")
    private static <T> T proxy(Class<T> iface, java.lang.reflect.InvocationHandler handler) {
        return (T) Proxy.newProxyInstance(iface.getClassLoader(), new Class<?>[]{iface}, handler);
    }

    @Test
    void updatePreservesAcceptedSeatsAndNotifiesPassengersOnRouteChange() {
        UUID driverId = UUID.randomUUID();
        UUID vehicleId = UUID.randomUUID();
        UUID rideId = UUID.randomUUID();
        String futureDate = LocalDate.now().plusDays(5).toString();

        User driver = new User();
        driver.setId(driverId);
        driver.setFullName("Arjun Mehta");
        driver.setRole(UserRole.DRIVER);
        driver.setCreatedAt(Instant.now());

        Vehicle vehicle = new Vehicle();
        vehicle.setId(vehicleId);
        vehicle.setOwner(driver);
        vehicle.setBrand("Hyundai");
        vehicle.setModel("Ioniq 5");
        vehicle.setRegistrationNumber("CA-8PIL204");
        vehicle.setVehicleType(VehicleType.ELECTRIC);
        vehicle.setColor("Gray");
        vehicle.setTotalSeats(4);
        vehicle.setCreatedAt(Instant.now());

        Ride existing = new Ride();
        existing.setId(rideId);
        existing.setDriver(driver);
        existing.setVehicle(vehicle);
        existing.setOrigin("Seattle");
        existing.setDestination("Portland");
        existing.setDepartureDate(futureDate);
        existing.setDepartureTime("08:00");
        existing.setAvailableSeats(2);
        existing.setTotalOfferedSeats(4);
        existing.setPricePerSeat(24);
        existing.setStatus(RideStatus.ACTIVE);
        existing.setCreatedAt(Instant.now());

        User passenger = new User();
        passenger.setId(UUID.randomUUID());
        passenger.setFullName("Priya Nair");
        passenger.setCreatedAt(Instant.now());

        Booking accepted = new Booking();
        accepted.setId(UUID.randomUUID());
        accepted.setRide(existing);
        accepted.setPassenger(passenger);
        accepted.setSeatsRequested(2);
        accepted.setStatus(BookingStatus.ACCEPTED);

        List<String> notifications = new ArrayList<>();

        RideRepository rideRepo = proxy(RideRepository.class, (p, m, args) -> switch (m.getName()) {
            case "findByIdForUpdate" -> Optional.of(existing);
            case "save" -> args[0];
            default -> null;
        });
        VehicleRepository vehicleRepo = proxy(VehicleRepository.class, (p, m, args) -> switch (m.getName()) {
            case "findById" -> Optional.of(vehicle);
            default -> null;
        });
        UserRepository userRepo = proxy(UserRepository.class, (p, m, args) -> null);
        BookingRepository bookingRepo = proxy(BookingRepository.class, (p, m, args) -> switch (m.getName()) {
            case "findByRideIdAndStatus", "findByRideIdAndStatusIn" -> List.of(accepted);
            default -> List.of();
        });
        ReviewRepository reviewRepo = proxy(ReviewRepository.class, (p, m, args) -> List.of());
        NotificationService notificationService = new NotificationService(null, null) {
            @Override
            public void create(UUID userId, NotificationType type, String title, String message, UUID rId, UUID bId) {
                notifications.add(userId + "|" + type + "|" + title);
            }
        };

        RideService rideService = new RideService(
                rideRepo, vehicleRepo, userRepo, bookingRepo, reviewRepo, notificationService
        );

        // 2 seats already accepted out of 4 total -> requesting 3 remaining exceeds capacity
        RideController.PublishRideRequest invalidReq = new RideController.PublishRideRequest(
                "Seattle", "Portland", futureDate, "09:00", 3, 25, vehicleId, List.of(), "Updated", List.of()
        );
        assertThrows(AppException.class, () -> rideService.update(rideId, driverId, invalidReq));

        // Requesting 2 remaining seats succeeds, sets totalOfferedSeats = 4, and notifies passenger
        RideController.PublishRideRequest validReq = new RideController.PublishRideRequest(
                "Seattle", "Portland", futureDate, "09:00", 2, 25, vehicleId, List.of(), "Updated", List.of()
        );
        rideService.update(rideId, driverId, validReq);

        assertEquals(2, existing.getAvailableSeats());
        assertEquals(4, existing.getTotalOfferedSeats());
        assertEquals(280, existing.getDistanceKm());
        assertEquals(1, notifications.size());
        assertTrue(notifications.get(0).contains(passenger.getId().toString()));
        assertTrue(notifications.get(0).contains("Ride Details Updated"));
    }
}
