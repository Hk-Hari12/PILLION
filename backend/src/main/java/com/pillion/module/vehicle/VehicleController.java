package com.pillion.module.vehicle;

import com.pillion.common.ApiResponse;
import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.module.ride.RideRepository;
import com.pillion.module.ride.RideStatus;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRepository;
import com.pillion.module.user.UserRole;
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

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;
    private final RideRepository rideRepository;

    public VehicleController(
            VehicleRepository vehicleRepository,
            UserRepository userRepository,
            RideRepository rideRepository
    ) {
        this.vehicleRepository = vehicleRepository;
        this.userRepository = userRepository;
        this.rideRepository = rideRepository;
    }

    public record VehicleRequest(
            @NotBlank @Size(min = 2, max = 50) String brand,
            @NotBlank @Size(min = 1, max = 50) String model,
            @NotBlank @Size(min = 4, max = 24) String registrationNumber,
            @NotNull VehicleType vehicleType,
            @NotBlank @Size(min = 2, max = 30) String color,
            @Min(2) @Max(9) int totalSeats
    ) {}

    @GetMapping("/my-vehicles")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> myVehicles(@AuthenticationPrincipal UserPrincipal principal) {
        var list = vehicleRepository.findByOwnerIdOrderByCreatedAtDesc(principal.getId())
                .stream()
                .map(DtoMapper::toVehicleDto)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(Map.of("vehicles", list)));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VehicleRequest request
    ) {
        String normalizedReg = request.registrationNumber().trim().toUpperCase();
        if (vehicleRepository.existsByRegistrationNumberIgnoreCase(normalizedReg)) {
            throw new AppException(HttpStatus.CONFLICT, "A vehicle with this registration number is already registered.", "DUPLICATE_REGISTRATION");
        }

        User owner = userRepository.findById(principal.getId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found.", "USER_NOT_FOUND"));

        Vehicle vehicle = new Vehicle();
        vehicle.setOwner(owner);
        vehicle.setBrand(request.brand().trim());
        vehicle.setModel(request.model().trim());
        vehicle.setRegistrationNumber(normalizedReg);
        vehicle.setVehicleType(request.vehicleType());
        vehicle.setColor(request.color().trim());
        vehicle.setTotalSeats(request.totalSeats());

        Vehicle saved = vehicleRepository.save(vehicle);

        if (owner.getRole() == UserRole.PASSENGER) {
            owner.setRole(UserRole.DRIVER);
            userRepository.save(owner);
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(Map.of("vehicle", DtoMapper.toVehicleDto(saved)), "Vehicle added successfully."));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> update(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VehicleRequest request
    ) {
        Vehicle existing = vehicleRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Vehicle not found.", "VEHICLE_NOT_FOUND"));

        if (!existing.getOwner().getId().equals(principal.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only update your own vehicles.", "FORBIDDEN");
        }

        String normalizedReg = request.registrationNumber().trim().toUpperCase();
        if (!existing.getRegistrationNumber().equalsIgnoreCase(normalizedReg)
                && vehicleRepository.existsByRegistrationNumberIgnoreCase(normalizedReg)) {
            throw new AppException(HttpStatus.CONFLICT, "Another vehicle already uses this registration number.", "DUPLICATE_REGISTRATION");
        }

        existing.setBrand(request.brand().trim());
        existing.setModel(request.model().trim());
        existing.setRegistrationNumber(normalizedReg);
        existing.setVehicleType(request.vehicleType());
        existing.setColor(request.color().trim());
        existing.setTotalSeats(request.totalSeats());

        Vehicle saved = vehicleRepository.save(existing);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("vehicle", DtoMapper.toVehicleDto(saved)), "Vehicle updated successfully."));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Vehicle existing = vehicleRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Vehicle not found.", "VEHICLE_NOT_FOUND"));

        if (!existing.getOwner().getId().equals(principal.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, "You can only delete your own vehicles.", "FORBIDDEN");
        }

        boolean inUse = rideRepository.existsByVehicleIdAndStatusIn(id, List.of(RideStatus.ACTIVE, RideStatus.FULL));
        if (inUse) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    "Cannot remove a vehicle assigned to an active upcoming ride. Cancel or complete the ride first.",
                    "VEHICLE_IN_USE"
            );
        }

        vehicleRepository.delete(existing);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("deletedId", id.toString()), "Vehicle removed."));
    }
}
