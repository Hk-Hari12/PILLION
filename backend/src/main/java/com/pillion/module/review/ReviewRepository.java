package com.pillion.module.review;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    boolean existsByBookingId(UUID bookingId);

    List<Review> findByBookingIdIn(Collection<UUID> bookingIds);

    @EntityGraph(attributePaths = {"reviewer", "ride"})
    List<Review> findTop10ByDriverIdOrderByCreatedAtDesc(UUID driverId);

    @EntityGraph(attributePaths = {"reviewer", "ride"})
    List<Review> findByDriverIdOrderByCreatedAtDesc(UUID driverId);

    @EntityGraph(attributePaths = {"driver", "ride"})
    List<Review> findByReviewerIdOrderByCreatedAtDesc(UUID reviewerId);
}
