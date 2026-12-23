package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.BillRepository;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.service.SepayTransactionClient;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Cửa sổ QR hỏi trạng thái: backend tự hỏi SePay nên không phải chờ webhook. */
@SpringBootTest
@AutoConfigureMockMvc
class PaymentStatusTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private BillRepository billRepository;
    @Autowired private NotificationRepository notificationRepository;

    @MockBean private SepayTransactionClient sepay;

    private String login(String name, String password) throws Exception {
        return "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString().trim();
    }

    private Bill unpaidBill(String code, double amount) {
        Bill bill = new Bill();
        bill.setApartmentNumber("A0012");
        bill.setBillType(BillType.OTHER);
        bill.setAmount(amount);
        bill.setDueDate(LocalDate.now().plusDays(7));
        bill.setDescription("Khoản thu thử thanh toán");
        bill.setStatus(BillStatus.UNPAID);
        bill.setPaymentReferenceCode(code);
        return billRepository.save(bill);
    }

    @Test
    void statusTurnsPaidAsSoonAsSepayHasTheTransfer() throws Exception {
        Bill bill = unpaidBill("RF900120261223", 2000.0);
        when(sepay.isConfigured()).thenReturn(true);
        when(sepay.recentIncoming(anyInt())).thenReturn(List.of(
                new SepayTransactionClient.Incoming("tx-1", "MBVCB.123 RF900120261223 thanh toan", 2000.0)));

        mockMvc.perform(get("/api/payments/bill/" + bill.getId() + "/status")
                        .header("Authorization", login("cudan01", "Cudan@123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"));

        Bill saved = billRepository.findById(bill.getId()).orElseThrow();
        assertThat(saved.getStatus()).isEqualTo(BillStatus.PAID);
        assertThat(saved.getTransactionId()).isEqualTo("tx-1");
    }

    @Test
    void wrongAmountIsReportedOnceNotOnEveryPoll() throws Exception {
        Bill bill = unpaidBill("RF900220261223", 5000.0);
        when(sepay.isConfigured()).thenReturn(true);
        when(sepay.recentIncoming(anyInt())).thenReturn(List.of(
                new SepayTransactionClient.Incoming("tx-2", "RF900220261223", 2000.0)));
        String token = login("cudan01", "Cudan@123");
        long afterFirstPoll = -1;

        for (int i = 0; i < 3; i++) {
            mockMvc.perform(get("/api/payments/bill/" + bill.getId() + "/status").header("Authorization", token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("UNPAID"));
            if (i == 0) {
                afterFirstPoll = notificationRepository.count();
            }
            Thread.sleep(4100); // qua khoảng chống gọi SePay dồn dập
        }

        assertThat(billRepository.findById(bill.getId()).orElseThrow().getPaymentError()).contains("không khớp");
        // Lần hỏi đầu báo cho cư dân; các lần sau cùng giao dịch đó không báo thêm
        assertThat(notificationRepository.count()).isEqualTo(afterFirstPoll);
    }

    @Test
    void residentCannotPollAnotherApartmentsBill() throws Exception {
        Bill bill = unpaidBill("RF900320261223", 1000.0);
        bill.setApartmentNumber("A0040");
        billRepository.save(bill);

        mockMvc.perform(get("/api/payments/bill/" + bill.getId() + "/status")
                        .header("Authorization", login("cudan01", "Cudan@123")))
                .andExpect(status().isForbidden());
    }
}
