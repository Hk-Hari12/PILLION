package com.pillion.module.booking;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    List<Booking> findByRideIdAndPassengerId(UUID rideId, UUID passengerId);

    List<Booking> findByRideIdIn(Collection<UUID> rideIds);

    @EntityGraph(attributePaths = {"passenger"})
    List<Booking> findByRideIdOrderByCreatedAtDesc(UUID rideId);

    List<Booking> findByRideIdAndStatusIn(UUID rideId, Collection<BookingStatus> statuses);

    List<Booking> findByRideIdAndStatus(UUID rideId, BookingStatus status);

    List<Booking> findByPassengerId(UUID passengerId);

    @EntityGraph(attributePaths = {"ride", "ride.driver", "ride.vehicle"})
    List<Booking> findByPassengerIdOrderByCreatedAtDesc(UUID passengerId);

    @EntityGraph(attributePaths = {"ride", "ride.driver", "ride.vehicle", "passenger"})
    List<Booking> findByRideDriverIdOrderByCreatedAtDesc(UUID driverId);

    @EntityGraph(attributePaths = {"ride", "ride.driver", "ride.vehicle", "passenger"})
    List<Booking> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"ride", "ride.driver", "ride.vehicle", "passenger"})
    Page<Booking> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b JOIN FETCH b.ride JOIN FETCH b.passenger WHERE b.id = :id")
    Optional<Booking> findByIdForUpdate(UUID id);
}
