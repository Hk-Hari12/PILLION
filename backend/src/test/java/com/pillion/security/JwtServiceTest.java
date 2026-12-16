package com.pillion.security;

import com.pillion.module.user.User;
import com.pillion.module.user.UserRole;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String STRONG_SECRET = "test-only-signing-secret-with-more-than-32-chars";

    @Test
    void rejectsWeakOrPlaceholderSecrets() {
        assertThrows(IllegalStateException.class, () -> new JwtService("", 900_000));
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short", 900_000));
        assertThrows(IllegalStateException.class,
                () -> new JwtService("change-this-256-bit-jwt-secret-key-for-production-environments-only", 900_000));
        assertThrows(IllegalStateException.class,
                () -> new JwtService("MY_STRONG_256_BIT_JWT_SECRET_KEY", 900_000));
    }

    @Test
    void generatesAndParsesTokenForValidSecret() {
        JwtService jwtService = new JwtService(STRONG_SECRET, 900_000);
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("alex@example.com");
        user.setRole(UserRole.DRIVER);

        String token = jwtService.generateToken(user);
        assertEquals(userId, jwtService.extractUserId(token));
    }
}
