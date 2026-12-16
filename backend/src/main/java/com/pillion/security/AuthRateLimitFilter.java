package com.pillion.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pillion.common.ApiResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding-window rate limiter for authentication endpoints to protect against
 * brute-force login attempts, registration spam, and BCrypt CPU exhaustion.
 */
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_ENTRIES = 10_000;

    private final ObjectMapper objectMapper;
    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public AuthRateLimitFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        int limit = resolveLimit(path);
        if (limit <= 0) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientKey = path + "|" + request.getRemoteAddr();
        long now = Instant.now().toEpochMilli();
        long cutoff = now - WINDOW_MS;

        if (buckets.size() > MAX_ENTRIES) {
            buckets.entrySet().removeIf(entry -> {
                synchronized (entry.getValue()) {
                    while (!entry.getValue().isEmpty() && entry.getValue().peekFirst() < cutoff) {
                        entry.getValue().pollFirst();
                    }
                    return entry.getValue().isEmpty();
                }
            });
        }

        Deque<Long> timestamps = buckets.computeIfAbsent(clientKey, k -> new ArrayDeque<>());
        boolean allowed;
        long retryAfterSec = 60;
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= limit) {
                allowed = false;
                long oldest = timestamps.peekFirst();
                retryAfterSec = Math.max(1L, ((oldest + WINDOW_MS) - now + 999L) / 1000L);
            } else {
                timestamps.addLast(now);
                allowed = true;
            }
        }

        if (!allowed) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfterSec));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            objectMapper.writeValue(
                    response.getOutputStream(),
                    ApiResponse.fail("Too many attempts. Please wait a moment and try again.", "RATE_LIMIT_EXCEEDED")
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private int resolveLimit(String path) {
        return switch (path) {
            case "/api/auth/login" -> 10;
            case "/api/auth/register" -> 5;
            case "/api/auth/refresh" -> 30;
            default -> 0;
        };
    }

    /** Clears stored buckets (for unit/integration test isolation). */
    public void reset() {
        buckets.clear();
    }
}
