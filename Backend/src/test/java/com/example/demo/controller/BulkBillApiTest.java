package com.example.demo.controller;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Bill;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.BillRepository;
import com.example.demo.repository.NotificationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Tạo khoản thu một lần cho tất cả căn hộ: phí theo diện tích, phí khác cùng số tiền, không tạo trùng. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:bulkbill;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class BulkBillApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private BillRepository bills;
    @Autowired private ApartmentRepository apartments;
    @Autowired private NotificationRepository notifications;
    @Autowired private ObjectMapper json;

    private final YearMonth month = YearMonth.now();
    private long occupied;

    @BeforeEach
    void startWithoutBills() {
        bills.deleteAll();
        occupied = apartments.findAll().stream().filter(BulkBillApiTest::isOccupied).count();
        assertThat(occupied).isPositive().isLessThan(apartments.count());
    }

    private static boolean isOccupied(Apartment a) {
        return a.getStatus() != ApartmentStatus.VACANT || (a.getResidentIds() != null && !a.getResidentIds().isEmpty());
    }

    private String login(String name, String password) throws Exception {
        return "Bearer " + mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", name, "password", password))))
                .andReturn().getResponse().getContentAsString().trim();
    }

    private MockHttpServletResponse send(String path, Map<String, Object> body) throws Exception {
        return mockMvc.perform(post("/api/admin/bulk-bills" + path)
                .header("Authorization", login("admin", "1234567890"))
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body))).andReturn().getResponse();
    }

    private Map<String, Object> request(String... fees) {
        Map<String, Object> body = new HashMap<>();
        body.put("fees", List.of(fees));
        body.put("period", month.toString());
        body.put("dueDate", LocalDate.now().plusDays(10).toString());
        return body;
    }

    private JsonNode body(MockHttpServletResponse response) throws Exception {
        return json.readTree(response.getContentAsString(StandardCharsets.UTF_8));
    }

    private List<Bill> billsOf(String apartment) {
        return bills.findAll().stream().filter(b -> apartment.equals(b.getApartmentNumber())).toList();
    }

    @Test
    void oneCallCreatesAreaFeesAndOtherFeeForEveryOccupiedApartment() throws Exception {
        long before = notifications.count();
        Map<String, Object> body = request("SERVICE", "MANAGEMENT", "OTHER");
        body.put("otherName", "Phí sửa thang máy");
        body.put("otherAmount", 50000);

        MockHttpServletResponse response = send("", body);

        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(body(response).get("bills")).hasSize((int) occupied * 3);
        assertThat(bills.count()).isEqualTo(occupied * 3);
        for (Apartment a : apartments.findAll()) {
            List<Bill> own = billsOf(a.getApartmentNumber());
            if (!isOccupied(a)) {
                assertThat(own).isEmpty();
                continue;
            }
            assertThat(own).extracting(Bill::getBillType)
                    .containsExactlyInAnyOrder(BillType.SERVICE_COST, BillType.FIXED_COST, BillType.OTHER);
            for (Bill b : own) {
                double expected = switch (b.getBillType()) {
                    case SERVICE_COST -> Math.round(a.getArea() * 15000);
                    case FIXED_COST -> Math.round(a.getArea() * 7000);
                    default -> 50000;
                };
                assertThat(b.getAmount()).isEqualTo(expected);
                assertThat(b.getStatus()).isEqualTo(BillStatus.UNPAID);
                assertThat(b.getPaymentReferenceCode()).startsWith("RF" + b.getId());
                assertThat(b.getQrCodeUrl()).contains("amount=" + (long) expected + "&").hasSizeLessThanOrEqualTo(255);
                assertThat(a.getBillIds()).contains(b.getId());
            }
        }
        long residents = apartments.findAll().stream()
                .mapToLong(a -> a.getResidentIds() == null ? 0 : a.getResidentIds().size()).sum();
        assertThat(notifications.count() - before).isEqualTo(residents * 3);
    }

    @Test
    void previewSavesNothingAndMatchesWhatIsCreated() throws Exception {
        JsonNode preview = body(send("/preview", request("SERVICE")));
        assertThat(bills.count()).isZero();
        assertThat(preview.get("apartmentCount").asLong()).isEqualTo(occupied);

        JsonNode created = body(send("", request("SERVICE")));
        assertThat(created).isEqualTo(preview);
        assertThat(bills.findAll().stream().mapToDouble(Bill::getAmount).sum())
                .isEqualTo(preview.get("totalAmount").asDouble());
    }

    @Test
    void secondRunCreatesNothingAndNextMonthIsAllowed() throws Exception {
        assertThat(send("", request("SERVICE")).getStatus()).isEqualTo(200);

        MockHttpServletResponse again = send("", request("SERVICE"));
        assertThat(again.getStatus()).isEqualTo(409);
        assertThat(body(again).get("skipped")).hasSize((int) occupied);
        assertThat(body(again).get("skipped").get(0).get("reason").asText()).isEqualTo("ALREADY_BILLED");
        assertThat(bills.count()).isEqualTo(occupied);

        Map<String, Object> next = request("SERVICE");
        next.put("period", month.plusMonths(1).toString());
        assertThat(send("", next).getStatus()).isEqualTo(200);
        assertThat(bills.count()).isEqualTo(occupied * 2);
    }

    @Test
    void feeCreatedWhenTheFirstResidentMovedInCountsForThatMonth() throws Exception {
        String number = apartments.findAll().stream().filter(BulkBillApiTest::isOccupied).findFirst().orElseThrow()
                .getApartmentNumber();
        Bill movedIn = new Bill();
        movedIn.setApartmentNumber(number);
        movedIn.setBillType(BillType.FIXED_COST);
        movedIn.setAmount(1000.0);
        movedIn.setStatus(BillStatus.PAID);
        movedIn.setDescription("Phí dịch vụ căn hộ " + number);
        movedIn.setCreatedAt(LocalDateTime.now());
        bills.save(movedIn);

        JsonNode created = body(send("", request("SERVICE", "MANAGEMENT")));

        assertThat(created.get("skipped")).hasSize(1);
        assertThat(created.get("skipped").get(0).get("apartmentNumber").asText()).isEqualTo(number);
        assertThat(billsOf(number)).hasSize(2);
    }

    @Test
    void otherFeeWithTheSameNameIsNotRepeatedButANewNameIs() throws Exception {
        Map<String, Object> body = request("OTHER");
        body.put("otherName", "Phí diệt côn trùng");
        body.put("otherAmount", 30000);
        assertThat(send("", body).getStatus()).isEqualTo(200);
        assertThat(send("", body).getStatus()).isEqualTo(409);
        body.put("otherName", "Phí vệ sinh bể nước");
        assertThat(send("", body).getStatus()).isEqualTo(200);
        assertThat(bills.count()).isEqualTo(occupied * 2);
    }

    @Test
    void vacantApartmentsAreIncludedOnlyWhenAsked() throws Exception {
        Map<String, Object> body = request("MANAGEMENT");
        body.put("includeVacant", true);
        assertThat(send("", body).getStatus()).isEqualTo(200);
        assertThat(bills.count()).isEqualTo(apartments.count());
    }

    @Test
    void apartmentWithoutAreaIsReported() throws Exception {
        Apartment a = apartments.findAll().stream().filter(BulkBillApiTest::isOccupied).findFirst().orElseThrow();
        a.setArea(null);
        apartments.save(a);
        JsonNode created = body(send("", request("SERVICE")));
        assertThat(created.get("skipped")).hasSize(1);
        assertThat(created.get("skipped").get(0).get("reason").asText()).isEqualTo("NO_AREA");
    }

    @Test
    void invalidRequestsCreateNothing() throws Exception {
        Map<String, Object> noFee = request();
        Map<String, Object> dueToday = request("SERVICE");
        dueToday.put("dueDate", LocalDate.now().toString());
        Map<String, Object> noName = request("OTHER");
        noName.put("otherAmount", 1000);
        Map<String, Object> noAmount = request("OTHER");
        noAmount.put("otherName", "Phí khác");
        Map<String, Object> farMonth = request("SERVICE");
        farMonth.put("period", month.plusMonths(2).toString());
        for (Map<String, Object> bad : List.of(noFee, dueToday, noName, noAmount, farMonth)) {
            MockHttpServletResponse response = send("", bad);
            assertThat(response.getStatus()).as(bad.toString()).isEqualTo(400);
            assertThat(body(response).get("message").asText()).isNotBlank();
        }
        assertThat(bills.count()).isZero();
    }

    @Test
    void signedOutRequestsAreRejected() throws Exception {
        int status = mockMvc.perform(post("/api/admin/bulk-bills").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(request("SERVICE")))).andReturn().getResponse().getStatus();
        assertThat(status).isIn(401, 403);
        assertThat(bills.count()).isZero();
    }

    @Test
    void longFeeNameStillGetsAQrCodeThatFits() throws Exception {
        Map<String, Object> body = request("OTHER");
        body.put("otherName", "Phí bảo dưỡng định kỳ hệ thống phòng cháy chữa cháy và máy phát điện dự phòng quý bốn năm nay");
        body.put("otherAmount", 12000000);
        assertThat(send("", body).getStatus()).isEqualTo(200);
        assertThat(bills.findAll()).allSatisfy(b -> assertThat(b.getQrCodeUrl())
                .contains("amount=12000000&").contains(b.getPaymentReferenceCode()).hasSizeLessThanOrEqualTo(255));
    }
}
