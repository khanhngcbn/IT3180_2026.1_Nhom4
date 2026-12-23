package com.example.demo.service;

import com.example.demo.service.mail.MailSendStrategy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.io.UnsupportedEncodingException;
import java.security.SecureRandom;
import java.util.List;

/**
 * Soạn email của hệ thống với tên người gửi riêng (mặc định "BlueMoon SE04").
 * Việc gửi giao cho một {@link MailSendStrategy} (mẫu Strategy): Gmail API nếu đã cấu hình, không thì SMTP.
 * Địa chỉ người gửi là MAIL_FROM_ADDRESS nếu có, không thì MAIL_USERNAME.
 */
@Service
public class MailService {
    @Autowired
    private JavaMailSender mailSender;

    @Autowired
    private List<MailSendStrategy> strategies;

    @Value("${spring.mail.username:}")
    private String senderAddress;

    @Value("${app.mail.from-name:BlueMoon SE04}")
    private String senderName;

    @Value("${app.mail.from-address:}")
    private String fromAddress;

    private static final int OTP_LENGTH = 6;
    private final SecureRandom secureRandom = new SecureRandom();

    @Async
    public void sendOTP(String toEmail, String otp) {
        String subject = "[" + senderName + "] Mã xác minh OTP";
        String text = "Xin chào,\n\n"
                + "Mã OTP của bạn trên hệ thống BlueMoon là: " + otp + "\n"
                + "Mã có hiệu lực trong 5 phút và chỉ dùng được một lần.\n"
                + "Nếu bạn không yêu cầu mã này, hãy bỏ qua email.\n\n"
                + senderName + " - Ban quản lý chung cư BlueMoon";
        String html = "<div style=\"font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1b2559\">"
                + "<h2 style=\"color:#4318ff;margin-bottom:4px\">" + escape(senderName) + "</h2>"
                + "<p style=\"margin-top:0;color:#707eae\">Ban quản lý chung cư BlueMoon</p>"
                + "<p>Mã OTP của bạn là:</p>"
                + "<p style=\"font-size:32px;font-weight:bold;letter-spacing:8px;margin:12px 0\">" + escape(otp) + "</p>"
                + "<p>Mã có hiệu lực trong <b>5 phút</b> và chỉ dùng được một lần.</p>"
                + "<p style=\"color:#707eae;font-size:13px\">Nếu bạn không yêu cầu mã này, hãy bỏ qua email.</p>"
                + "</div>";
        send(toEmail, subject, text, html);
    }

    /** Gửi một email có cả bản chữ thường và bản HTML, từ tên người gửi của hệ thống. */
    public void send(String toEmail, String subject, String text, String html) {
        MimeMessage message = buildMessage(toEmail, subject, text, html);
        chooseStrategy().send(toEmail, message);
    }

    /** Chiến lược đầu tiên đã được cấu hình, theo thứ tự ưu tiên @Order của từng lớp. */
    MailSendStrategy chooseStrategy() {
        return strategies.stream()
                .filter(MailSendStrategy::isAvailable)
                .findFirst()
                .orElseThrow(() -> new MailSendException("Chưa cấu hình cách gửi email nào"));
    }

    /** Địa chỉ người gửi: MAIL_FROM_ADDRESS nếu có, không thì hộp Gmail đăng nhập SMTP. */
    String effectiveFromAddress() {
        if (notBlank(fromAddress)) return fromAddress.trim();
        return senderAddress == null ? "" : senderAddress.trim();
    }

    MimeMessage buildMessage(String toEmail, String subject, String text, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            String from = effectiveFromAddress();
            if (!from.isBlank()) {
                helper.setFrom(new InternetAddress(from, senderName, "UTF-8"));
            }
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(text, html);
            return message;
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new MailSendException("Không tạo được email gửi tới " + toEmail, e);
        }
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value);
    }

    public String generateOTP() {
        StringBuilder otp = new StringBuilder();
        for (int i = 0; i < OTP_LENGTH; i++) {
            otp.append(secureRandom.nextInt(10)); // Sinh số từ 0-9
        }
        return otp.toString();
    }
}
