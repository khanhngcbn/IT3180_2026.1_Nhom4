package com.example.demo;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.BillRepository;
import com.example.demo.util.AppClock;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** Máy chủ chạy giờ UTC vẫn phải ghi ngày giờ theo giờ Việt Nam. */
@SpringBootTest
class VietnamTimeTest {

    @Autowired private BillRepository billRepository;

    @Test
    void applicationRunsOnVietnamTime() {
        assertThat(ZoneId.systemDefault()).isEqualTo(AppClock.ZONE);
    }

    @Test
    void savedTimestampsReadBackInVietnamTime() {
        Bill bill = new Bill();
        bill.setApartmentNumber("A0012");
        bill.setBillType(BillType.OTHER);
        bill.setAmount(1000.0);
        bill.setDueDate(LocalDate.now().plusDays(7));
        bill.setDescription("Kiểm tra giờ");
        bill.setStatus(BillStatus.UNPAID);
        Long id = billRepository.save(bill).getId();

        LocalDateTime createdAt = billRepository.findById(id).orElseThrow().getCreatedAt();
        assertThat(createdAt).isCloseTo(LocalDateTime.now(AppClock.ZONE), within(1, ChronoUnit.MINUTES));
        billRepository.deleteById(id);
    }
}
