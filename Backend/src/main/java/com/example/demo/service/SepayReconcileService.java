package com.example.demo.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Locale;

/**
 * Chủ động hỏi SePay khi cư dân đang mở mã QR, để không phải chờ webhook
 * (webhook có thể đến chậm, hoặc bị lỡ khi máy chủ vừa khởi động lại).
 * Mỗi mã tham chiếu chỉ hỏi SePay tối đa một lần trong 4 giây để không vượt giới hạn gọi API.
 */
@Service
public class SepayReconcileService {

    private final Cache<String, Boolean> recentlyChecked = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofSeconds(4)).maximumSize(1_000).build();

    @Autowired
    private SepayTransactionClient client;

    @Autowired
    private SepayPaymentService paymentService;

    /** Tìm giao dịch có mã tham chiếu này trong các giao dịch gần nhất và ghi nhận nếu có. */
    public void reconcile(String referenceCode) {
        if (referenceCode == null || referenceCode.isBlank() || !client.isConfigured()) {
            return;
        }
        String code = referenceCode.trim().toUpperCase(Locale.ROOT);
        if (recentlyChecked.asMap().putIfAbsent(code, Boolean.TRUE) != null) {
            return;
        }
        for (SepayTransactionClient.Incoming tx : client.recentIncoming(30)) {
            if (tx.content().toUpperCase(Locale.ROOT).contains(code)) {
                paymentService.applyIncoming(tx.content(), tx.amount(), tx.id());
            }
        }
    }
}
