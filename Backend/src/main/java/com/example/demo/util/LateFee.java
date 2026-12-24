package com.example.demo.util;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Tiền phạt chậm nộp, tính theo từng ngày quá hạn.
 * Pháp luật nhà ở không quy định mức phạt riêng cho phí chung cư, nên áp dụng lãi chậm trả của
 * Bộ luật Dân sự 2015: không có thỏa thuận khác thì 10%/năm (khoản 2 Điều 357, khoản 2 Điều 468);
 * nếu nội quy tòa nhà có thỏa thuận mức khác thì không được quá 20%/năm (khoản 1 Điều 468).
 */
public final class LateFee {

    public static final double ANNUAL_RATE = 0.10;
    private static final int DAYS_PER_YEAR = 365;

    private LateFee() {
    }

    /** Số ngày quá hạn tính đến ngày `on`; nộp đúng ngày hạn vẫn là đúng hạn. */
    public static long overdueDays(LocalDate dueDate, LocalDate on) {
        return dueDate == null || on == null ? 0 : Math.max(0, ChronoUnit.DAYS.between(dueDate, on));
    }

    /** Số tiền × 10% ÷ 365 × số ngày quá hạn, làm tròn đến đồng. */
    public static double calculate(Double amount, long overdueDays) {
        return amount == null || overdueDays <= 0 ? 0 : Math.round(amount * ANNUAL_RATE * overdueDays / DAYS_PER_YEAR);
    }

    /** Nội dung nhắc nộp tiền: sắp đến hạn, hoặc đã quá hạn kèm tiền phạt đến hôm nay. */
    public static String reminder(String name, String apartmentNumber, LocalDate dueDate, LocalDate today,
                                  double amount, double lateFee) {
        String due = dueDate.format(AppClock.DATE_FORMAT);
        long days = overdueDays(dueDate, today);
        if (days == 0) {
            return String.format(VnFormat.VN,
                    "NHẮC NHỞ THANH TOÁN: %s cho căn hộ %s sắp đến hạn. "
                            + "Số tiền: %,.0f VNĐ. Hạn thanh toán: %s. Vui lòng thanh toán đúng hạn!",
                    name, apartmentNumber, amount, due);
        }
        return String.format(VnFormat.VN,
                "QUÁ HẠN THANH TOÁN: %s cho căn hộ %s đã quá hạn %d ngày (hạn %s). "
                        + "Số tiền: %,.0f VNĐ, tiền phạt: %,.0f VNĐ, tổng phải nộp: %,.0f VNĐ. Vui lòng thanh toán sớm!",
                name, apartmentNumber, days, due, amount, lateFee, amount + lateFee);
    }

    /** Phần ghi thêm vào thông báo thanh toán thành công khi có tiền phạt. */
    public static String paidNote(double lateFee) {
        return lateFee <= 0 ? "" : String.format(VnFormat.VN, " (gồm %,.0f VNĐ tiền phạt quá hạn)", lateFee);
    }
}
