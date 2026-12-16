package com.pillion.common;

import java.util.Map;

public final class RouteEstimator {

    public record RouteMetrics(int distanceKm, int estimatedDurationMin) {}

    private static final Map<String, RouteMetrics> KNOWN_CORRIDORS = Map.of(
            "san francisco-lake tahoe", new RouteMetrics(318, 225),
            "seattle-portland", new RouteMetrics(280, 185),
            "austin-san antonio", new RouteMetrics(129, 95),
            "san francisco-monterey", new RouteMetrics(192, 145),
            "portland-bend", new RouteMetrics(262, 195),
            "austin-dallas", new RouteMetrics(314, 195),
            "los angeles-san diego", new RouteMetrics(194, 130),
            "new york-boston", new RouteMetrics(346, 240),
            "bengaluru-mysuru", new RouteMetrics(145, 135),
            "mumbai-pune", new RouteMetrics(149, 170)
    );

    private RouteEstimator() {}

    public static RouteMetrics estimate(String origin, String destination) {
        String key = origin.trim().toLowerCase() + "-" + destination.trim().toLowerCase();
        RouteMetrics known = KNOWN_CORRIDORS.get(key);
        if (known != null) {
            return known;
        }
        int hash = 0;
        for (int i = 0; i < key.length(); i++) {
            hash = (hash * 31 + key.charAt(i)) % 350;
        }
        int distanceKm = 90 + Math.abs(hash);
        int estimatedDurationMin = (int) Math.round((distanceKm / 82.0) * 60.0);
        return new RouteMetrics(distanceKm, estimatedDurationMin);
    }

    public static String sanitizeImageUrl(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim();
        if (trimmed.startsWith("/src/assets/images/") && !trimmed.contains("..")) {
            return trimmed;
        }
        if (trimmed.startsWith("https://")) {
            return trimmed;
        }
        return null;
    }
}
