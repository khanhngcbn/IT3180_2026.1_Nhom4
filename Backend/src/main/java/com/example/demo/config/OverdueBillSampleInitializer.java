package com.example.demo.config;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.BillRepository;
import com.example.demo.service.BillService;
import com.example.demo.service.SepayQrService;
import com.example.demo.util.AppClock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Khoản thu mẫu để trình bày tính năng quá hạn, tạo cho căn hộ của tài khoản cudan01:
 * 2 khoản quá hạn chưa nộp và 1 khoản đã nộp nhưng nộp muộn.
 * Chỉ tạo khi chưa có khoản nào mang dấu "(mẫu quá hạn)". Tắt bằng SEED_SAMPLE_RESIDENTS=false.
 */
@Component
@Order(5)
public class OverdueBillSampleInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(OverdueBillSampleInitializer.class);

    public static final String APARTMENT = "A0012";
    public static final String MARK = "(mẫu quá hạn)";

    @Value("${app.seed.sample-residents:true}")
    private boolean enabled;

    @Autowired private BillRepository billRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private BillService billService;
    @Autowired private SepayQrService sepayQrService;

    @Override
    public void run(String... args) {
        if (!enabled) return;
        try {
            if (!seed().isEmpty()) log.info("Đã tạo 3 khoản thu mẫu quá hạn cho căn hộ {}", APARTMENT);
        } catch (RuntimeException e) {
            log.warn("Không tạo được khoản thu mẫu quá hạn: {}", e.getMessage());
        }
    }

    public List<Bill> seed() {
        Apartment apartment = apartmentRepository.findByApartmentNumber(APARTMENT);
        if (apartment == null || !billRepository.findByDescriptionContainingIgnoreCase(MARK).isEmpty()) {
            return List.of();
        }
        LocalDate today = AppClock.today();
        List<Bill> bills = List.of(
                bill(BillType.SERVICE_COST, "Phí dịch vụ", 1_200_000, today.minusDays(30), null),
                bill(BillType.ELECTRICITY, "Tiền điện", 850_000, today.minusDays(12), null),
                bill(BillType.FIXED_COST, "Phí quản lý", 1_000_000, today.minusDays(40), today.minusDays(25)));

        Set<Long> ids = apartment.getBillIds() == null ? new HashSet<>() : new HashSet<>(apartment.getBillIds());
        bills.forEach(b -> ids.add(b.getId()));
        apartment.setBillIds(ids);
        apartmentRepository.save(apartment);

        bills.stream().filter(b -> !b.isPaid()).forEach(billService::sendReminder);
        return bills;
    }

    private Bill bill(BillType type, String name, double amount, LocalDate dueDate, LocalDate paidDate) {
        Bill bill = new Bill();
        bill.setApartmentNumber(APARTMENT);
        bill.setBillType(type);
        bill.setAmount(amount);
        bill.setDueDate(dueDate);
        bill.setDescription(name + " tháng " + dueDate.format(DateTimeFormatter.ofPattern("MM/yyyy")) + " " + MARK);
        bill.setStatus(BillStatus.UNPAID);
        bill.setCreatedAt(dueDate.minusDays(10).atTime(9, 0));
        bill = billRepository.save(bill);
        bill.setPaymentReferenceCode(sepayQrService.generateReferenceCode(bill));
        bill.setQrCodeUrl(sepayQrService.generateQrCodeUrl(bill, false));
        if (paidDate != null) bill.settle(paidDate);
        return billRepository.save(bill);
    }
}
