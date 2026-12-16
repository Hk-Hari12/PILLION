package com.pillion.module.ride;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RideRepository extends JpaRepository<Ride, UUID>, JpaSpecificationExecutor<Ride> {

    @EntityGraph(attributePaths = {"driver", "vehicle"})
    Optional<Ride> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"driver", "vehicle"})
    List<Ride> findByDriverIdOrderByDepartureDateDescCreatedAtDesc(UUID driverId);

    @EntityGraph(attributePaths = {"driver", "vehicle"})
    List<Ride> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"driver", "vehicle"})
    Page<Ride> findAllByOrderByCreatedAtDesc(Pageable pageable);

    boolean existsByVehicleIdAndStatusIn(UUID vehicleId, Collection<RideStatus> statuses);

    List<Ride> findByDriverId(UUID driverId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Ride r JOIN FETCH r.driver JOIN FETCH r.vehicle WHERE r.id = :id")
    Optional<Ride> findByIdForUpdate(UUID id);
}
