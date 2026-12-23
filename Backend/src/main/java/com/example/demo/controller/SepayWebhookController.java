package com.example.demo.controller;

import com.example.demo.config.SepayConfig;
import com.example.demo.service.SepayPaymentService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.Map;

/**
 * Nhận webhook giao dịch từ SePay và đối soát tự động (US11).
 * <ul>
 *   <li>Chỉ chấp nhận request có header {@code Authorization: Apikey <SEPAY_API_TOKEN>}.</li>
 *   <li>Chỉ ghi nhận tiền vào, khi khớp mã tham chiếu (RF… cho khoản thu, INV… cho hóa đơn tổng hợp) và đúng số tiền.</li>
 *   <li>Không ghi nhận trùng: giao dịch đã xử lý hoặc khoản đã thanh toán thì bỏ qua.</li>
 *   <li>Trả 200 cho mọi giao dịch đã đọc được (kể cả không khớp) để SePay không gửi lại liên tục.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/webhook")
public class SepayWebhookController {

    private static final Logger log = LoggerFactory.getLogger(SepayWebhookController.class);

    private final ObjectMapper mapper = new ObjectMapper();

    @Autowired
    private SepayPaymentService sepayPaymentService;

    @Autowired
    private SepayConfig sepayConfig;

    @PostMapping("/sepay")
    public ResponseEntity<?> handleSepayWebhook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody String payload) {

        if (!validApiKey(authHeader)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("success", false, "message", "Invalid API Key"));
        }

        JsonNode data;
        try {
            data = mapper.readTree(payload);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Invalid JSON"));
        }

        String transactionId = data.path("id").asText("");
        String transferType = data.path("transferType").asText("");
        double amount = data.path("transferAmount").asDouble(0);
        // SePay đặt nội dung chuyển khoản ở "content"; một số ngân hàng chỉ có ở "description" hoặc "code"
        String text = String.join(" ",
                data.path("code").asText(""), data.path("content").asText(""), data.path("description").asText(""))
                .toUpperCase(Locale.ROOT);

        if (!"in".equalsIgnoreCase(transferType)) {
            return ok("Not an incoming transaction");
        }

        return ok(sepayPaymentService.applyIncoming(text, amount, transactionId));
    }

    private boolean validApiKey(String authHeader) {
        String expected = sepayConfig.getApiToken();
        if (expected == null || expected.isBlank() || authHeader == null) {
            return false;
        }
        String prefix = "apikey ";
        if (!authHeader.toLowerCase(Locale.ROOT).startsWith(prefix)) {
            return false;
        }
        String provided = authHeader.substring(prefix.length()).trim();
        return MessageDigest.isEqual(provided.getBytes(StandardCharsets.UTF_8),
                expected.trim().getBytes(StandardCharsets.UTF_8));
    }

    private static ResponseEntity<?> ok(String message) {
        return ResponseEntity.ok(Map.of("success", true, "message", message));
    }
}
