package com.example.demo.service;

import com.example.demo.config.SepayConfig;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/** Đọc các giao dịch gần nhất của tài khoản nhận tiền qua API của SePay (userapi/transactions/list). */
@Component
public class SepayTransactionClient {

    private static final Logger log = LoggerFactory.getLogger(SepayTransactionClient.class);

    /** Một giao dịch tiền vào. */
    public record Incoming(String id, String content, double amount) {
    }

    @Autowired
    private SepayConfig sepayConfig;

    private final ObjectMapper mapper = new ObjectMapper();
    private volatile HttpClient http;

    private HttpClient http() {
        if (http == null) {
            synchronized (this) {
                if (http == null) {
                    http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
                }
            }
        }
        return http;
    }

    public boolean isConfigured() {
        return notBlank(sepayConfig.getApiToken()) && notBlank(sepayConfig.getApiUrl());
    }

    /** Các giao dịch tiền vào mới nhất; lỗi mạng hoặc cấu hình thì trả danh sách rỗng. */
    public List<Incoming> recentIncoming(int limit) {
        List<Incoming> result = new ArrayList<>();
        if (!isConfigured()) {
            return result;
        }
        try {
            StringBuilder url = new StringBuilder(sepayConfig.getApiUrl().replaceAll("/+$", ""))
                    .append("/transactions/list?limit=").append(limit);
            if (notBlank(sepayConfig.getAccountNumber())) {
                url.append("&account_number=")
                        .append(URLEncoder.encode(sepayConfig.getAccountNumber().trim(), StandardCharsets.UTF_8));
            }
            HttpRequest request = HttpRequest.newBuilder(URI.create(url.toString()))
                    .timeout(Duration.ofSeconds(6))
                    .header("Authorization", "Bearer " + sepayConfig.getApiToken().trim())
                    .header("Accept", "application/json")
                    .GET().build();
            HttpResponse<String> response = http().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("SePay API trả {} khi đọc giao dịch", response.statusCode());
                return result;
            }
            for (JsonNode tx : mapper.readTree(response.body()).path("transactions")) {
                double amountIn = tx.path("amount_in").asDouble(0);
                if (amountIn > 0) {
                    result.add(new Incoming(tx.path("id").asText(""),
                            tx.path("transaction_content").asText("") + " " + tx.path("code").asText(""),
                            amountIn));
                }
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.warn("Không đọc được giao dịch SePay: {}", e.getMessage());
        }
        return result;
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
