package com.example.demo.service;

import com.example.demo.service.mail.GmailApiMailStrategy;
import com.example.demo.service.mail.MailSendStrategy;
import com.example.demo.service.mail.SmtpMailStrategy;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.util.TestPropertyValues;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MailServiceTest {

    private MailService service(String smtpUser, String fromAddress) {
        MailService s = new MailService();
        ReflectionTestUtils.setField(s, "mailSender", new JavaMailSenderImpl());
        ReflectionTestUtils.setField(s, "senderAddress", smtpUser);
        ReflectionTestUtils.setField(s, "fromAddress", fromAddress);
        ReflectionTestUtils.setField(s, "senderName", "BlueMoon SE04");
        return s;
    }

    @Test
    void fromAddressOverridesSmtpUser() {
        assertThat(service("me@gmail.com", "bluemoonse04.noreply@gmail.com").effectiveFromAddress())
                .isEqualTo("bluemoonse04.noreply@gmail.com");
        assertThat(service("me@gmail.com", "").effectiveFromAddress()).isEqualTo("me@gmail.com");
    }

    @Test
    void sendsWithTheFirstAvailableStrategyOnly() {
        MailSendStrategy gmail = mock(MailSendStrategy.class);
        MailSendStrategy smtp = mock(MailSendStrategy.class);
        when(smtp.isAvailable()).thenReturn(true);
        MailService s = service("me@gmail.com", "");
        ReflectionTestUtils.setField(s, "strategies", List.of(gmail, smtp));

        s.send("cu.dan@example.com", "Tiêu đề", "Nội dung", "<b>Nội dung</b>");
        verify(smtp).send(eq("cu.dan@example.com"), any(MimeMessage.class));
        verify(gmail, never()).send(any(), any());

        when(gmail.isAvailable()).thenReturn(true);
        s.send("cu.dan@example.com", "Tiêu đề", "Nội dung", "<b>Nội dung</b>");
        verify(gmail).send(eq("cu.dan@example.com"), any(MimeMessage.class));
        verify(smtp, times(1)).send(any(), any());
    }

    @Test
    void springPrefersGmailApiAndFallsBackToSmtp() {
        assertThat(strategyChosenBySpring()).isInstanceOf(SmtpMailStrategy.class);
        assertThat(strategyChosenBySpring("app.mail.gmail.client-id=id", "app.mail.gmail.client-secret=secret",
                "app.mail.gmail.refresh-token=token")).isInstanceOf(GmailApiMailStrategy.class);
    }

    private MailSendStrategy strategyChosenBySpring(String... properties) {
        try (var context = new AnnotationConfigApplicationContext()) {
            TestPropertyValues.of(properties).applyTo(context);
            context.registerBean(JavaMailSender.class, JavaMailSenderImpl::new);
            // Đăng ký SMTP trước để chắc thứ tự do @Order quyết định
            context.register(SmtpMailStrategy.class, GmailApiMailStrategy.class, MailService.class);
            context.refresh();
            return context.getBean(MailService.class).chooseStrategy();
        }
    }

    @Test
    void messageCarriesSubjectSenderAndRecipient() throws Exception {
        MimeMessage message = service("me@gmail.com", "bluemoonse04.noreply@gmail.com")
                .buildMessage("cu.dan@example.com", "[BlueMoon SE04] Mã xác minh OTP", "OTP 123456", "<b>123456</b>");

        assertThat(message.getSubject()).isEqualTo("[BlueMoon SE04] Mã xác minh OTP");
        assertThat(message.getFrom()[0].toString()).contains("bluemoonse04.noreply@gmail.com");
        assertThat(message.getAllRecipients()[0].toString()).isEqualTo("cu.dan@example.com");
    }
}
