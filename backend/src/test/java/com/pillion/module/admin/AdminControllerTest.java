package com.pillion.module.admin;

import com.pillion.common.AppException;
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
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class AdminControllerTest {

    @SuppressWarnings("unchecked")
    private static <T> T proxy(Class<T> iface, java.lang.reflect.InvocationHandler handler) {
        return (T) Proxy.newProxyInstance(iface.getClassLoader(), new Class<?>[]{iface}, handler);
    }

    @Test
    void removeRideSoftCancelsInsteadOfHardDeleting() {
        UUID rideId = UUID.randomUUID();
        User driver = new User();
        driver.setId(UUID.randomUUID());

        User passenger = new User();
        passenger.setId(UUID.randomUUID());

        Ride ride = new Ride();
        ride.setId(rideId);
        ride.setDriver(driver);
        ride.setOrigin("Austin");
        ride.setDestination("Dallas");
        ride.setDepartureDate("2026-12-20");
        ride.setStatus(RideStatus.ACTIVE);
        ride.setAvailableSeats(3);

        Booking pending = new Booking();
        pending.setId(UUID.randomUUID());
        pending.setRide(ride);
        pending.setPassenger(passenger);
        pending.setStatus(BookingStatus.PENDING);

        AtomicBoolean deleteCalled = new AtomicBoolean(false);
        AtomicBoolean rideSaved = new AtomicBoolean(false);
        AtomicBoolean bookingSaved = new AtomicBoolean(false);
        List<UUID> notifiedUsers = new ArrayList<>();

        RideRepository rideRepo = proxy(RideRepository.class, (p, m, args) -> switch (m.getName()) {
            case "findByIdForUpdate" -> Optional.of(ride);
            case "save" -> {
                rideSaved.set(true);
                yield args[0];
            }
            case "delete" -> {
                deleteCalled.set(true);
                yield null;
            }
            default -> null;
        });
        BookingRepository bookingRepo = proxy(BookingRepository.class, (p, m, args) -> switch (m.getName()) {
            case "findByRideIdAndStatusIn" -> List.of(pending);
            case "save" -> {
                bookingSaved.set(true);
                yield args[0];
            }
            default -> List.of();
        });
        UserRepository userRepo = proxy(UserRepository.class, (p, m, args) -> null);
        NotificationService notificationService = new NotificationService(null, null) {
            @Override
            public void create(UUID userId, NotificationType type, String title, String message, UUID rId, UUID bId) {
                notifiedUsers.add(userId);
            }
        };

        AdminController adminController = new AdminController(userRepo, rideRepo, bookingRepo, notificationService);
        var response = adminController.removeRide(rideId, new AdminController.ModerateRideRequest("Policy check"));

        assertEquals(200, response.getStatusCode().value());
        assertEquals(RideStatus.CANCELLED, ride.getStatus());
        assertEquals(0, ride.getAvailableSeats());
        assertNotNull(ride.getModeratedAt());
        assertEquals("Policy check", ride.getModerationReason());
        assertEquals(BookingStatus.CANCELLED, pending.getStatus());

        assertFalse(deleteCalled.get());
        assertTrue(rideSaved.get());
        assertTrue(bookingSaved.get());
        assertEquals(List.of(passenger.getId(), driver.getId()), notifiedUsers);
    }

    @Test
    void removeRideRejectsCompletedRides() {
        UUID rideId = UUID.randomUUID();
        Ride ride = new Ride();
        ride.setId(rideId);
        ride.setStatus(RideStatus.COMPLETED);

        AtomicBoolean deleteCalled = new AtomicBoolean(false);
        AtomicBoolean saveCalled = new AtomicBoolean(false);

        RideRepository rideRepo = proxy(RideRepository.class, (p, m, args) -> switch (m.getName()) {
            case "findByIdForUpdate" -> Optional.of(ride);
            case "save" -> {
                saveCalled.set(true);
                yield args[0];
            }
            case "delete" -> {
                deleteCalled.set(true);
                yield null;
            }
            default -> null;
        });

        AdminController adminController = new AdminController(
                proxy(UserRepository.class, (p, m, args) -> null),
                rideRepo,
                proxy(BookingRepository.class, (p, m, args) -> List.of()),
                new NotificationService(null, null)
        );

        assertThrows(AppException.class, () -> adminController.removeRide(rideId, null));
        assertFalse(saveCalled.get());
        assertFalse(deleteCalled.get());
    }
}
