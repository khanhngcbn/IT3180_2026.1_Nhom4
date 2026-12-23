package com.example.demo.service.mail;

import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayInputStream;
import java.util.Base64;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class MailSendStrategyTest {

    @Test
    void gmailApiIsAvailableOnlyWhenAllCredentialsAreSet() {
        GmailApiMailStrategy gmail = new GmailApiMailStrategy();
        assertThat(gmail.isAvailable()).isFalse();
        ReflectionTestUtils.setField(gmail, "clientId", "id");
        ReflectionTestUtils.setField(gmail, "clientSecret", "secret");
        assertThat(gmail.isAvailable()).isFalse();
        ReflectionTestUtils.setField(gmail, "refreshToken", "token");
        assertThat(gmail.isAvailable()).isTrue();
    }

    @Test
    void smtpIsAlwaysAvailableAndUsesTheMailSender() {
        JavaMailSender sender = mock(JavaMailSender.class);
        SmtpMailStrategy smtp = new SmtpMailStrategy();
        ReflectionTestUtils.setField(smtp, "mailSender", sender);
        MimeMessage message = new MimeMessage((Session) null);

        assertThat(smtp.isAvailable()).isTrue();
        smtp.send("cu.dan@example.com", message);
        verify(sender).send(message);
    }

    @Test
    void rawMessageDecodesBackToTheSameEmail() throws Exception {
        MimeMessage message = new MimeMessage((Session) null);
        message.setFrom(new InternetAddress("bluemoonse04.noreply@gmail.com", "BlueMoon SE04", "UTF-8"));
        message.setRecipients(MimeMessage.RecipientType.TO, "cu.dan@example.com");
        message.setSubject("[BlueMoon SE04] Mã xác minh OTP", "UTF-8");
        message.setText("OTP 123456", "UTF-8");

        String raw = GmailApiMailStrategy.toRaw(message);
        assertThat(raw).doesNotContain("+", "/", "=");

        MimeMessage decoded = new MimeMessage(Session.getInstance(new Properties()),
                new ByteArrayInputStream(Base64.getUrlDecoder().decode(raw)));
        assertThat(decoded.getSubject()).isEqualTo("[BlueMoon SE04] Mã xác minh OTP");
        assertThat(decoded.getFrom()[0].toString()).contains("BlueMoon SE04").contains("bluemoonse04.noreply@gmail.com");
        assertThat(decoded.getAllRecipients()[0].toString()).isEqualTo("cu.dan@example.com");
    }
}
