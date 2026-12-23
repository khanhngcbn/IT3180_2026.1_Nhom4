package com.example.demo.service.mail;

import jakarta.mail.internet.MimeMessage;

/** Một cách gửi email (mẫu Strategy). MailService chọn cách đầu tiên đang dùng được. */
public interface MailSendStrategy {

    /** Đã có đủ cấu hình để gửi bằng cách này chưa. */
    boolean isAvailable();

    /** Gửi thư đã soạn sẵn; ném MailException nếu không gửi được. */
    void send(String toEmail, MimeMessage message);
}
