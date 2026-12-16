package com.pillion.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RouteEstimatorTest {

    @Test
    void estimatesKnownCorridorsAccurately() {
        RouteEstimator.RouteMetrics metrics = RouteEstimator.estimate("Seattle", "Portland");
        assertEquals(280, metrics.distanceKm());
        assertEquals(185, metrics.estimatedDurationMin());
    }

    @Test
    void sanitizesImageUrlsSafely() {
        assertEquals("/src/assets/images/avatar.jpg", RouteEstimator.sanitizeImageUrl("/src/assets/images/avatar.jpg"));
        assertEquals("https://cdn.example.com/photo.png", RouteEstimator.sanitizeImageUrl("https://cdn.example.com/photo.png"));
        assertNull(RouteEstimator.sanitizeImageUrl("javascript:alert(1)"));
        assertNull(RouteEstimator.sanitizeImageUrl("http://insecure.example.com/a.png"));
    }
}
