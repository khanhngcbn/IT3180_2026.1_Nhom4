package com.example.demo.performance;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.BillRepository;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Database nằm xa máy chủ (Aiven Bengaluru, Render Singapore) nên mỗi câu truy vấn tốn một vòng mạng.
 * Test này giữ số câu truy vấn của các màn hình hay dùng ở mức cố định, không tăng theo số dòng.
 */
@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class QueryCountTest {

    private static final int MAX_QUERIES = 12;

    @Autowired private MockMvc mockMvc;
    @Autowired private BillRepository billRepository;
    @Autowired private EntityManagerFactory emf;

    @BeforeAll
    void seedBills() {
        List<Bill> bills = new ArrayList<>();
        for (int i = 0; i < 300; i++) {
            Bill b = new Bill();
            b.setApartmentNumber(i % 3 == 0 ? "A0012" : String.format("A%04d", 1 + i % 50));
            b.setBillType(BillType.values()[i % BillType.values().length]);
            b.setAmount(100_000.0 + i);
            b.setDueDate(LocalDate.now().plusDays(10));
            b.setDescription("Khoản thu thử " + i);
            b.setStatus(i % 4 == 0 ? BillStatus.PAID : BillStatus.UNPAID);
            bills.add(b);
        }
        billRepository.saveAll(bills);
    }

    private String login(String name, String password) throws Exception {
        return "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString().trim();
    }

    private long queries(String token, String url) throws Exception {
        Statistics stats = emf.unwrap(SessionFactory.class).getStatistics();
        stats.clear();
        mockMvc.perform(get(url).header("Authorization", token)).andExpect(status().isOk());
        return stats.getPrepareStatementCount();
    }

    @Test
    void commonScreensUseAFixedNumberOfQueries() throws Exception {
        String admin = login("admin", "1234567890");
        String resident = login("cudan01", "Cudan@123");

        Map<String, Long> counts = new LinkedHashMap<>();
        for (String url : List.of("/api/bills/list", "/api/admin/bills", "/api/invoices/list",
                "/api/admin/users", "/api/apartments/list", "/api/residents/admin/filter",
                "/api/complaints/all", "/api/contributions/admin")) {
            counts.put("admin " + url, queries(admin, url));
        }
        for (String url : List.of("/api/user/home", "/api/notifications/check",
                "/api/invoices/user", "/api/contributions/user", "/api/complaints/my")) {
            counts.put("cudan01 " + url, queries(resident, url));
        }
        counts.forEach((k, v) -> System.out.println("QUERY-COUNT " + v + "  " + k));

        assertThat(counts).allSatisfy((url, n) -> assertThat(n).as(url).isLessThanOrEqualTo(MAX_QUERIES));
    }
}
