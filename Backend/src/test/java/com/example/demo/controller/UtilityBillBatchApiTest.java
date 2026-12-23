package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillType;
import com.example.demo.repository.BillRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Tạo điện nước hàng loạt qua API: ghi đúng tháng sử dụng, báo rõ khi không tạo được, chặn hạn đã qua. */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:utilitybatch;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class UtilityBillBatchApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private BillRepository billRepository;
    @Autowired private ObjectMapper json;

    private String token;

    private MockHttpServletResponse generate(LocalDate dueDate, Map<String, String> readings) throws Exception {
        if (token == null) {
            token = "Bearer " + mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"name\":\"admin\",\"password\":\"1234567890\"}"))
                    .andReturn().getResponse().getContentAsString().trim();
        }
        return mockMvc.perform(post("/api/utility-bills/generate").header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("dueDate", dueDate.toString(), "formData", readings))))
                .andReturn().getResponse();
    }

    private JsonNode body(MockHttpServletResponse response) throws Exception {
        return json.readTree(response.getContentAsString(StandardCharsets.UTF_8));
    }

    private List<Bill> billsOf(String apartment, BillType type) {
        return billRepository.findAll().stream()
                .filter(b -> apartment.equals(b.getApartmentNumber()) && b.getBillType() == type).toList();
    }

    @Test
    void billIsLabelledWithTheUsageMonthAndASecondTryIsAnError() throws Exception {
        YearMonth usage = YearMonth.now().minusMonths(1);
        LocalDate due = LocalDate.now().plusDays(5);

        MockHttpServletResponse first = generate(due, Map.of("electricity_A0012", "120"));
        assertThat(first.getStatus()).isEqualTo(200);
        assertThat(billsOf("A0012", BillType.ELECTRICITY)).singleElement().satisfies(bill ->
                assertThat(bill.getDescription()).startsWith(
                        "Tiền điện tháng " + usage.getMonthValue() + "/" + usage.getYear() + " căn A0012"));

        MockHttpServletResponse again = generate(due, Map.of("electricity_A0012", "90"));
        assertThat(again.getStatus()).isEqualTo(409);
        assertThat(body(again).get("message").asText()).contains("Không tạo được").contains("A0012");
        assertThat(billsOf("A0012", BillType.ELECTRICITY)).hasSize(1);

        // Căn đã có bị bỏ qua kèm lý do, căn chưa có vẫn được tạo
        MockHttpServletResponse mixed = generate(due, Map.of("electricity_A0012", "90", "electricity_A0023", "10"));
        assertThat(mixed.getStatus()).isEqualTo(200);
        assertThat(body(mixed).get("billsCount").asInt()).isEqualTo(1);
        assertThat(body(mixed).get("skipped")).hasSize(1);
        assertThat(body(mixed).get("skipped").get(0).get("apartmentNumber").asText()).isEqualTo("A0012");
    }

    @Test
    void waterOnlyReadingCreatesAWaterBill() throws Exception {
        MockHttpServletResponse response = generate(LocalDate.now().plusDays(5), Map.of("water_A0024", "8"));
        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(billsOf("A0024", BillType.WATER)).hasSize(1);
    }

    @Test
    void dueDateMustBeAtLeastOneDayAfterCreation() throws Exception {
        MockHttpServletResponse past = generate(LocalDate.now().minusDays(1), Map.of("electricity_A0031", "10"));
        assertThat(past.getStatus()).isEqualTo(400);
        assertThat(body(past).get("message").asText()).contains("Hạn thanh toán phải sau ngày lập khoản thu");

        MockHttpServletResponse sameDay = generate(LocalDate.now(), Map.of("electricity_A0031", "10"));
        assertThat(sameDay.getStatus()).isEqualTo(400);
        assertThat(billsOf("A0031", BillType.ELECTRICITY)).isEmpty();

        assertThat(generate(LocalDate.now().plusDays(1), Map.of("electricity_A0031", "10")).getStatus()).isEqualTo(200);
    }
}
