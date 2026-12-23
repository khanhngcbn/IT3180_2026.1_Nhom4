package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillType;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Quy tắc tạo khoản thu điện nước hàng loạt: số liệu hợp lệ, không tạo trùng trong tháng, làm tròn tiền. */
class UtilityBillBatchRulesTest {

    @Test
    void negativeOrNonNumericUsageIsReportedNotSkipped() {
        List<String> errors = new ArrayList<>();
        assertThat(UtilityBillBatchController.parseUsage("", "0601", "điện", errors)).isEqualTo(0.0);
        assertThat(UtilityBillBatchController.parseUsage("12,5", "0601", "nước", errors)).isEqualTo(12.5);
        assertThat(UtilityBillBatchController.parseUsage("-3", "0601", "điện", errors)).isNull();
        assertThat(UtilityBillBatchController.parseUsage("abc", "0603", "nước", errors)).isNull();
        assertThat(errors).hasSize(2);
        assertThat(errors.get(0)).contains("0601").contains("âm");
    }

    private static Bill electricity(String apartment, LocalDateTime createdAt, String description) {
        Bill bill = new Bill();
        bill.setApartmentNumber(apartment);
        bill.setBillType(BillType.ELECTRICITY);
        bill.setCreatedAt(createdAt);
        bill.setDescription(description);
        return bill;
    }

    private static final YearMonth OCT = YearMonth.of(2026, 10);
    private static final YearMonth NOV = YearMonth.of(2026, 11);
    private static final YearMonth DEC = YearMonth.of(2026, 12);
    private static final LocalDateTime IN_DEC = LocalDateTime.of(2026, 12, 5, 9, 0);

    @Test
    void billsMadeThisMonthAreForThePreviousMonth() {
        assertThat(UtilityBillBatchController.usagePeriod(LocalDate.of(2026, 12, 24))).isEqualTo(NOV);
        assertThat(UtilityBillBatchController.usagePeriod(LocalDate.of(2027, 1, 1))).isEqualTo(DEC);
    }

    @Test
    void usageMonthOfAnExistingBill() {
        // Mô tả ghi tháng sử dụng
        assertThat(UtilityBillBatchController.usagePeriodOf(electricity("0601", IN_DEC, "Tiền điện tháng 11/2026 căn 0601"))).isEqualTo(NOV);
        assertThat(UtilityBillBatchController.usagePeriodOf(electricity("0601", IN_DEC, "Tiền điện tháng 10"))).isEqualTo(OCT);
        assertThat(UtilityBillBatchController.usagePeriodOf(
                electricity("0601", LocalDateTime.of(2027, 1, 5, 9, 0), "Tiền điện tháng 12"))).isEqualTo(DEC);
        // Không ghi tháng, hoặc khoản cũ ghi theo tháng lập: là tiền của tháng liền trước
        assertThat(UtilityBillBatchController.usagePeriodOf(electricity("0601", IN_DEC, "Tiền điện"))).isEqualTo(NOV);
        assertThat(UtilityBillBatchController.usagePeriodOf(electricity("0601", IN_DEC, null))).isEqualTo(NOV);
        assertThat(UtilityBillBatchController.usagePeriodOf(electricity("0601", IN_DEC, "Tiền điện tháng 12/2026 căn 0601"))).isEqualTo(NOV);
    }

    @Test
    void sameApartmentTypeAndUsageMonthIsADuplicate() {
        Bill november = electricity("0601", IN_DEC, "Tiền điện tháng 11/2026 căn 0601 (120 kWh)");
        List<Bill> existing = List.of(november);

        assertThat(UtilityBillBatchController.findBilled(existing, "0601", BillType.ELECTRICITY, NOV)).isSameAs(november);
        assertThat(UtilityBillBatchController.findBilled(existing, "0601", BillType.WATER, NOV)).isNull();
        assertThat(UtilityBillBatchController.findBilled(existing, "0603", BillType.ELECTRICITY, NOV)).isNull();
        assertThat(UtilityBillBatchController.findBilled(existing, "0601", BillType.ELECTRICITY, DEC)).isNull();
    }

    @Test
    void amountsAreRoundedToWholeDong() {
        assertThat(UtilityBillBatchController.roundVnd(12.5, 3500L)).isEqualTo(43750.0);
        assertThat(UtilityBillBatchController.roundVnd(0.333, 3500L)).isEqualTo(1166.0);
    }
}
