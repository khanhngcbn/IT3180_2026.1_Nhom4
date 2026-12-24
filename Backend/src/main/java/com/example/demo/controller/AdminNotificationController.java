package com.example.demo.controller;

import com.example.demo.dto.NotificationRequestDTO;
import com.example.demo.entity.ManualNotification;
import com.example.demo.entity.User;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.ManualNotificationService;
import com.example.demo.service.NotificationService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminNotificationController {

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private ManualNotificationService manualNotificationService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ResidentRepository residentRepository;

    /** Độ dài cột message trong bảng notifications. */
    private static final int MAX_MESSAGE_LENGTH = 255;

    // Gửi thông báo thủ công cho danh sách tài khoản
    @PostMapping("/send-noti")
    public ResponseEntity<?> sendNotification(@RequestBody NotificationRequestDTO request) {
        List<Long> userIds = request.getUserIds();
        String message = request.getMessage() == null ? "" : request.getMessage().trim();

        if (userIds == null || userIds.isEmpty()) {
            return badRequest("Vui lòng chọn ít nhất một người nhận");
        }
        if (message.isEmpty()) {
            return badRequest("Vui lòng nhập nội dung thông báo");
        }
        if (message.length() > MAX_MESSAGE_LENGTH) {
            return badRequest("Nội dung thông báo tối đa " + MAX_MESSAGE_LENGTH + " ký tự");
        }

        // Thông báo gắn với hồ sơ cư dân, mà mã tài khoản và mã cư dân có thể khác nhau
        List<Long> residentIds = userRepository.findAllById(userIds).stream()
                .map(User::getResidentId)
                .filter(id -> id != null && residentRepository.existsById(id))
                .distinct()
                .toList();
        if (residentIds.isEmpty()) {
            return badRequest("Tài khoản được chọn chưa có hồ sơ cư dân để nhận thông báo");
        }

        for (Long residentId : residentIds) {
            notificationService.createNotification(residentId, message, null, null);
        }

        manualNotificationService.createManualNotification(residentIds, message);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Đã gửi thông báo đến " + residentIds.size() + " cư dân");
        return ResponseEntity.ok(response);
    }

    private ResponseEntity<?> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "message", message));
    }

    // API xem toàn bộ thông báo thủ công đã gửi
    @GetMapping("/notifications/manual")
    public ResponseEntity<?> getAllManualNotifications() {
        List<ManualNotification> notifications = manualNotificationService.getAllManualNotifications();
        return ResponseEntity.ok(notifications);
    }
}
