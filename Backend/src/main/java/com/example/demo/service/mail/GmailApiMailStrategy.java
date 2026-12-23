package com.example.demo.service.mail;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.mail.MailSendException;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

/**
 * Gửi qua Gmail API (HTTPS) khi có đủ GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN.
 * Dùng khi deploy, vì Render gói miễn phí chặn các cổng SMTP.
 */
@Component
@Order(1)
public class GmailApiMailStrategy implements MailSendStrategy {

    @Value("${app.mail.gmail.client-id:}")
    private String clientId;

    @Value("${app.mail.gmail.client-secret:}")
    private String clientSecret;

    @Value("${app.mail.gmail.refresh-token:}")
    private String refreshToken;

    static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    static final String SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private HttpClient httpClient;
    private String accessToken;
    private Instant accessTokenExpiry = Instant.EPOCH;

    @Override
    public boolean isAvailable() {
        return notBlank(clientId) && notBlank(clientSecret) && notBlank(refreshToken);
    }

    /** Thư MIME mã hóa base64url, đúng định dạng trường "raw" của Gmail API. */
    static String toRaw(MimeMessage message) throws IOException, MessagingException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        message.writeTo(out);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(out.toByteArray());
    }

    @Override
    public void send(String toEmail, MimeMessage message) {
        try {
            String body = objectMapper.writeValueAsString(Map.of("raw", toRaw(message)));
            HttpRequest request = HttpRequest.newBuilder(URI.create(SEND_URL))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", "Bearer " + accessToken())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = client().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                throw new MailSendException("Gmail API từ chối gửi email tới " + toEmail
                        + " (HTTP " + response.statusCode() + "): " + response.body());
            }
        } catch (IOException | MessagingException e) {
            throw new MailSendException("Không gửi được email tới " + toEmail + " qua Gmail API", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new MailSendException("Bị ngắt khi gửi email tới " + toEmail, e);
        }
    }

    /** Lấy access token từ refresh token, dùng lại cho tới gần lúc hết hạn. */
    private synchronized String accessToken() throws IOException, InterruptedException {
        if (accessToken != null && Instant.now().isBefore(accessTokenExpiry.minusSeconds(60))) {
            return accessToken;
        }
        String form = "grant_type=refresh_token"
                + "&client_id=" + enc(clientId.trim())
                + "&client_secret=" + enc(clientSecret.trim())
                + "&refresh_token=" + enc(refreshToken.trim());
        HttpRequest request = HttpRequest.newBuilder(URI.create(TOKEN_URL))
                .timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        HttpResponse<String> response = client().send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new MailSendException("Không lấy được access token Gmail (HTTP " + response.statusCode()
                    + "). Kiểm tra GMAIL_CLIENT_ID/SECRET/REFRESH_TOKEN: " + response.body());
        }
        JsonNode json = objectMapper.readTree(response.body());
        accessToken = json.path("access_token").asText();
        accessTokenExpiry = Instant.now().plusSeconds(json.path("expires_in").asLong(3600));
        return accessToken;
    }

    private synchronized HttpClient client() {
        if (httpClient == null) {
            httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        }
        return httpClient;
    }

    private static String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }
}
