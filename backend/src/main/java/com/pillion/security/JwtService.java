package com.pillion.security;

import com.pillion.module.user.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private static final String INSECURE_DEFAULT_SECRET =
            "change-this-256-bit-jwt-secret-key-for-production-environments-only";

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${pillion.jwt.secret}") String secret,
            @Value("${pillion.jwt.access-expiration-ms:${pillion.jwt.expiration-ms:900000}}") long expirationMs
    ) {
        if (secret == null || secret.isBlank() || secret.trim().length() < 32
                || INSECURE_DEFAULT_SECRET.equals(secret.trim())
                || "MY_STRONG_256_BIT_JWT_SECRET_KEY".equals(secret.trim())) {
            throw new IllegalStateException(
                    "JWT_SECRET must be configured with a strong, non-placeholder secret of at least 32 characters."
            );
        }
        this.signingKey = deriveKey(secret.trim());
        this.expirationMs = expirationMs;
    }

    private SecretKey deriveKey(String secret) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(secret.getBytes(StandardCharsets.UTF_8));
            return Keys.hmacShaKeyFor(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public UUID extractUserId(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return UUID.fromString(claims.getSubject());
    }
}
