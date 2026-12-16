package com.pillion.common;

import com.pillion.module.ride.Ride;
import com.pillion.module.ride.RideStatus;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRole;
import com.pillion.module.vehicle.Vehicle;
import com.pillion.module.vehicle.VehicleType;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class DtoMapperPrivacyTest {

    @Test
    @SuppressWarnings("unchecked")
    void masksPhoneAndVehicleRegistrationForPublicViews() {
        User driver = new User();
        driver.setId(UUID.randomUUID());
        driver.setFullName("Elena Vance");
        driver.setPhone("+1 206 555 0188");
        driver.setRole(UserRole.DRIVER);
        driver.setCreatedAt(Instant.now());

        Vehicle vehicle = new Vehicle();
        vehicle.setId(UUID.randomUUID());
        vehicle.setOwner(driver);
        vehicle.setBrand("Volvo");
        vehicle.setModel("V60");
        vehicle.setRegistrationNumber("WA-4TRK-219");
        vehicle.setVehicleType(VehicleType.CROSSOVER);
        vehicle.setColor("Silver");
        vehicle.setTotalSeats(5);
        vehicle.setCreatedAt(Instant.now());

        Ride ride = new Ride();
        ride.setId(UUID.randomUUID());
        ride.setDriver(driver);
        ride.setVehicle(vehicle);
        ride.setOrigin("Seattle");
        ride.setDestination("Portland");
        ride.setDepartureDate("2026-12-20");
        ride.setDepartureTime("09:00");
        ride.setAvailableSeats(3);
        ride.setTotalOfferedSeats(3);
        ride.setPricePerSeat(24);
        ride.setStatus(RideStatus.ACTIVE);
        ride.setCreatedAt(Instant.now());

        Map<String, Object> publicDto = DtoMapper.toRideDto(ride, false, false, null, null);
        Map<String, Object> publicDriver = (Map<String, Object>) publicDto.get("driver");
        Map<String, Object> publicVehicle = (Map<String, Object>) publicDto.get("vehicle");
        assertFalse(publicDriver.containsKey("phone"));
        assertFalse(publicVehicle.containsKey("registrationNumber"));

        Map<String, Object> confirmedDto = DtoMapper.toRideDto(ride, true, true, null, null);
        Map<String, Object> confirmedDriver = (Map<String, Object>) confirmedDto.get("driver");
        Map<String, Object> confirmedVehicle = (Map<String, Object>) confirmedDto.get("vehicle");
        assertEquals("+1 206 555 0188", confirmedDriver.get("phone"));
        assertEquals("WA-4TRK-219", confirmedVehicle.get("registrationNumber"));
    }
}
