package com.pillion.module.notification;

import com.pillion.common.ApiResponse;
import com.pillion.common.DtoMapper;
import com.pillion.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> list(@AuthenticationPrincipal UserPrincipal principal) {
        List<Notification> rows = notificationService.listForUser(principal.getId());
        long unreadCount = rows.stream().filter(n -> !n.isRead()).count();
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "notifications", rows.stream().map(DtoMapper::toNotificationDto).toList(),
                "unreadCount", unreadCount
        )));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Map<String, Object>>> markAllRead(@AuthenticationPrincipal UserPrincipal principal) {
        notificationService.markAllRead(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(Map.of("allRead", true), "All notifications marked as read."));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Map<String, Object>>> markOneRead(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Notification updated = notificationService.markOneRead(id, principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(Map.of("notification", DtoMapper.toNotificationDto(updated))));
    }
}
