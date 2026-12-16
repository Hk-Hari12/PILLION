package com.pillion.module.auth;

import com.pillion.common.AppException;
import com.pillion.common.DtoMapper;
import com.pillion.module.notification.NotificationService;
import com.pillion.module.user.User;
import com.pillion.module.user.UserRepository;
import com.pillion.module.user.UserRole;
import com.pillion.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    public record AuthSessionResult(Map<String, Object> body, String rawRefreshToken) {}

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final NotificationService notificationService;
    private final String ownerAdminEmail;
    private final boolean allowDemoLogin;
    private final long refreshExpirationMs;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            NotificationService notificationService,
            @Value("${pillion.admin.owner-email:}") String ownerAdminEmail,
            @Value("${pillion.demo.allow-login:false}") boolean allowDemoLogin,
            @Value("${pillion.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.notificationService = notificationService;
        this.ownerAdminEmail = ownerAdminEmail != null ? ownerAdminEmail.trim().toLowerCase() : "";
        this.allowDemoLogin = allowDemoLogin;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @Transactional
    public AuthSessionResult register(AuthController.RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Passwords do not match.", "PASSWORD_MISMATCH");
        }

        String emailLower = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(emailLower)) {
            throw new AppException(HttpStatus.CONFLICT, "An account with this email already exists.", "EMAIL_EXISTS");
        }

        User user = new User();
        user.setUid("local:" + UUID.randomUUID());
        user.setFullName(request.fullName().trim());
        user.setEmail(emailLower);
        user.setPhone(request.phone().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(!ownerAdminEmail.isEmpty() && emailLower.equals(ownerAdminEmail)
                ? UserRole.ADMIN
                : UserRole.PASSENGER);

        User saved = userRepository.save(user);
        return issueSession(saved);
    }

    @Transactional
    public AuthSessionResult login(AuthController.LoginRequest request) {
        String emailLower = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(emailLower)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, "Invalid email or password.", "INVALID_CREDENTIALS"));

        if (!allowDemoLogin && user.getUid() != null && user.getUid().startsWith("seed:")) {
            throw new AppException(HttpStatus.UNAUTHORIZED, "Invalid email or password.", "INVALID_CREDENTIALS");
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new AppException(HttpStatus.UNAUTHORIZED, "Invalid email or password.", "INVALID_CREDENTIALS");
        }

        if (user.isSuspended()) {
            throw new AppException(HttpStatus.FORBIDDEN, "Your account has been suspended by an administrator.", "ACCOUNT_SUSPENDED");
        }

        return issueSession(user);
    }

    @Transactional
    public AuthSessionResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new AppException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again.", "REFRESH_MISSING");
        }

        String hash = hashToken(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again.", "REFRESH_INVALID"));

        Instant now = Instant.now();
        if (existing.getRevokedAt() != null) {
            // Replay of a rotated token revokes all active refresh tokens for this user.
            refreshTokenRepository.revokeAllActiveForUser(existing.getUser().getId(), now);
            throw new AppException(HttpStatus.UNAUTHORIZED, "Session revoked. Please sign in again.", "REFRESH_REVOKED");
        }
        if (existing.getExpiresAt().isBefore(now)) {
            existing.setRevokedAt(now);
            refreshTokenRepository.save(existing);
            throw new AppException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again.", "REFRESH_EXPIRED");
        }

        User user = existing.getUser();
        if (user.isSuspended()) {
            refreshTokenRepository.revokeAllActiveForUser(user.getId(), now);
            throw new AppException(HttpStatus.FORBIDDEN, "Your account has been suspended by an administrator.", "ACCOUNT_SUSPENDED");
        }

        existing.setRevokedAt(now);
        refreshTokenRepository.save(existing);
        return issueSession(user);
    }

    @Transactional
    public void revokeRefreshToken(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(hashToken(rawRefreshToken)).ifPresent(rt -> {
            if (rt.getRevokedAt() == null) {
                rt.setRevokedAt(Instant.now());
                refreshTokenRepository.save(rt);
            }
        });
    }

    @Transactional(readOnly = true)
    public Map<String, Object> currentSession(User user) {
        long unread = notificationService.countUnread(user.getId());
        return Map.of(
                "user", DtoMapper.toUserDto(user),
                "unreadNotifications", unread
        );
    }

    public long getRefreshExpirationSeconds() {
        return Math.max(60L, refreshExpirationMs / 1000L);
    }

    private AuthSessionResult issueSession(User user) {
        String accessToken = jwtService.generateToken(user);
        String rawRefresh = generateRawToken();

        RefreshToken refreshEntity = new RefreshToken();
        refreshEntity.setUser(user);
        refreshEntity.setTokenHash(hashToken(rawRefresh));
        refreshEntity.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        refreshTokenRepository.save(refreshEntity);

        long unread = notificationService.countUnread(user.getId());
        Map<String, Object> body = Map.of(
                "token", accessToken,
                "user", DtoMapper.toUserDto(user),
                "unreadNotifications", unread
        );
        return new AuthSessionResult(body, rawRefresh);
    }

    private static String generateRawToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hashToken(String raw) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(raw.trim().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}

