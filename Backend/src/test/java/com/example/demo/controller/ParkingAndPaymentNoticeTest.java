package com.example.demo.controller;

import com.example.demo.config.OverdueBillSampleInitializer;
import com.example.demo.entity.Apartment;
import com.example.demo.entity.Bill;
import com.example.demo.entity.Invoice;
import com.example.demo.entity.ParkingLot;
import com.example.demo.entity.ParkingRental;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.enums.ParkingLotStatus;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.BillRepository;
import com.example.demo.repository.ParkingLotRepository;
import com.example.demo.repository.ParkingRentalRepository;
import com.example.demo.service.InvoiceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US14 (ngày bắt đầu thuê chỗ đỗ) và US18 (thông báo khi xác nhận thu tiền mặt). */
@SpringBootTest
@AutoConfigureMockMvc
class ParkingAndPaymentNoticeTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ParkingLotRepository parkingLotRepository;
    @Autowired private ParkingRentalRepository parkingRentalRepository;
    @Autowired private BillRepository billRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private InvoiceService invoiceService;
    @Autowired private OverdueBillSampleInitializer overdueBillSample;

    private String login(String name, String password) throws Exception {
        return "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString().trim();
    }

    private ParkingLot freeLot() {
        return parkingLotRepository.findAll().stream()
                .filter(l -> l.getStatus() == ParkingLotStatus.AVAILABLE)
                .findFirst().orElseThrow();
    }

    @Test
    void residentChoosesTheRentalStartDate() throws Exception {
        String token = login("cudan01", "Cudan@123");
        ParkingLot lot = freeLot();
        LocalDate start = LocalDate.now().plusDays(3);
        LocalDate end = start.plusDays(40);

        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parkingLotCode\":\"" + lot.getLotCode() + "\",\"plate\":\"29A-11111\","
                                + "\"startDate\":\"" + start + "\",\"endDate\":\"" + end + "\"}"))
                .andExpect(status().isOk());

        ParkingRental rental = parkingRentalRepository.findByParkingLotId(lot.getId()).get(0);
        assertThat(rental.getStartDate()).isEqualTo(start);
        assertThat(rental.getEndDate()).isEqualTo(end);
    }

    @Test
    void rentalRejectsPastStartOrEndBeforeStart() throws Exception {
        String token = login("cudan01", "Cudan@123");
        ParkingLot lot = freeLot();
        LocalDate today = LocalDate.now();

        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parkingLotCode\":\"" + lot.getLotCode() + "\",\"plate\":\"29A-22222\","
                                + "\"startDate\":\"" + today.minusDays(1) + "\",\"endDate\":\"" + today.plusDays(30) + "\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/parking-rentals/new?apartmentNumber=A0012")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parkingLotCode\":\"" + lot.getLotCode() + "\",\"plate\":\"29A-22222\","
                                + "\"startDate\":\"" + today.plusDays(10) + "\",\"endDate\":\"" + today.plusDays(5) + "\"}"))
                .andExpect(status().isBadRequest());
        assertThat(parkingLotRepository.findById(lot.getId()).orElseThrow().getStatus())
                .isEqualTo(ParkingLotStatus.AVAILABLE);
    }

    @Test
    void cashConfirmationNotifiesTheResident() throws Exception {
        Bill bill = new Bill();
        bill.setApartmentNumber("A0012");
        bill.setBillType(BillType.SERVICE_COST);
        bill.setAmount(123000.0);
        bill.setDueDate(LocalDate.now().plusDays(10));
        bill.setDescription("Phí dịch vụ nộp tiền mặt");
        bill.setStatus(BillStatus.UNPAID);
        bill = billRepository.save(bill);

        mockMvc.perform(post("/api/admin/bills/" + bill.getId() + "/confirm-payment")
                        .header("Authorization", login("admin", "1234567890")))
                .andExpect(status().isOk());

        // Đọc thông báo đúng như cư dân nhìn thấy trên hệ thống
        String body = mockMvc.perform(get("/api/notifications/check")
                        .header("Authorization", login("cudan01", "Cudan@123")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(body).contains("Thanh toán thành công!").contains("123.000");
    }

    private String residentNotices() throws Exception {
        return mockMvc.perform(get("/api/notifications/check").header("Authorization", login("cudan01", "Cudan@123")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }

    /** Dữ liệu mẫu: 2 khoản quá hạn chưa nộp, 1 khoản nộp muộn; gộp 2 khoản vào hóa đơn rồi chuyển khoản. */
    @Test
    void overdueSamplesCanBePaidThroughOneInvoiceWithTheLateFee() throws Exception {
        List<Bill> samples = overdueBillSample.seed();
        assertThat(samples).extracting(Bill::getStatus)
                .containsExactly(BillStatus.UNPAID, BillStatus.UNPAID, BillStatus.PAID);
        assertThat(samples).extracting(Bill::getLateFee).containsExactly(9863.0, 2795.0, 4110.0);
        assertThat(samples.get(2).isPaidLate()).isTrue();
        assertThat(overdueBillSample.seed()).isEmpty(); // khởi động lại không tạo thêm
        assertThat(residentNotices()).contains("QUÁ HẠN THANH TOÁN").contains("đã quá hạn 30 ngày").contains("1.209.863");

        Invoice invoice = invoiceService.createInvoice("A0012", new ArrayList<>(List.of(samples.get(0).getId(), samples.get(1).getId())));
        assertThat(invoice.getQrCodeUrl()).contains("amount=2062658&");
        invoiceService.sendInvoicePaymentReminders();
        assertThat(residentNotices()).contains("QUÁ HẠN THANH TOÁN: Hóa đơn tổng hợp " + invoice.getInvoiceNumber());

        assertThat(invoiceService.processPaymentWebhook(invoice.getPaymentReferenceCode(), 2050000.0, "HD-1")).isFalse();
        assertThat(invoiceService.processPaymentWebhook(invoice.getPaymentReferenceCode(), 2062658.0, "HD-2")).isTrue();
        assertThat(invoiceService.findById(invoice.getId()).orElseThrow().isPaidLate()).isTrue();
        assertThat(billRepository.findById(samples.get(0).getId()).orElseThrow().isPaidLate()).isTrue();
        assertThat(residentNotices()).contains("Thanh toán thành công! Hóa đơn tổng hợp " + invoice.getInvoiceNumber())
                .contains("gồm 12.658 VNĐ tiền phạt quá hạn");
    }

    /** Căn 0601 (cudan01 trên trang đang chạy) có đúng 1 khoản quá hạn, khởi động lại không tạo thêm. */
    @Test
    void liveApartmentGetsOneOverdueSample() {
        assertThat(overdueBillSample.seedLive()).isEmpty(); // chưa có căn 0601 thì bỏ qua
        Apartment apartment = new Apartment();
        apartment.setApartmentNumber("0601");
        apartment.setRoomNumber("2");
        apartment.setArea(75.0);
        apartment.setType(com.example.demo.enums.ApartmentType.STANDARD);
        apartment.setFloor(6);
        apartment.setStatus(ApartmentStatus.OCCUPIED);
        apartmentRepository.save(apartment);
        try {
            List<Bill> bills = overdueBillSample.seedLive();
            assertThat(bills).singleElement().satisfies(b -> {
                assertThat(b.getApartmentNumber()).isEqualTo("0601");
                assertThat(b.getOverdueDays()).isEqualTo(30);
                assertThat(b.getTotalDue()).isEqualTo(1209863);
            });
            assertThat(apartmentRepository.findByApartmentNumber("0601").getBillIds()).contains(bills.get(0).getId());
            assertThat(overdueBillSample.seedLive()).isEmpty();
            billRepository.deleteAll(bills);
        } finally {
            apartmentRepository.delete(apartmentRepository.findByApartmentNumber("0601"));
        }
    }
}
