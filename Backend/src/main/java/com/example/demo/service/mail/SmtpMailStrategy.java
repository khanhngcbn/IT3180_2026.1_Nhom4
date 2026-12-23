package com.example.demo.service.mail;

import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.annotation.Order;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/** Gửi qua SMTP Gmail (MAIL_USERNAME/MAIL_PASSWORD), dùng khi chạy ở máy. Là cách dự phòng nên luôn dùng được. */
@Component
@Order(2)
public class SmtpMailStrategy implements MailSendStrategy {

    @Autowired
    private JavaMailSender mailSender;

    @Override
    public boolean isAvailable() {
        return true;
    }

    @Override
    public void send(String toEmail, MimeMessage message) {
        mailSender.send(message);
    }
}
