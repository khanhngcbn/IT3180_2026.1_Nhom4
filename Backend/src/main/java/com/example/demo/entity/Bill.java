package com.example.demo.entity;

import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.util.AppClock;
import com.example.demo.util.LateFee;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "bills")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "apartment_number", nullable = false)
    private String apartmentNumber;

    @Column(name = "bill_type", nullable = false)
    @Enumerated(EnumType.STRING)
    private BillType billType;

    @Column(name = "amount", nullable = false)
    private Double amount;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "description")
    private String description;

    @Column(name = "status", nullable = false)
    @Enumerated(EnumType.STRING)
    private BillStatus status;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "qr_code_url")
    private String qrCodeUrl;

    @Column(name = "transaction_id")
    private String transactionId;

    @Column(name = "last_check_time")
    private LocalDateTime lastCheckTime;

    @Column(name = "payment_error")
    private String paymentError;

    @Column(name = "payment_reference_code")
    private String paymentReferenceCode;

    @Column(name = "invoice_id")
    private Long invoiceId;

    /** Ngày nộp tiền; các khoản đã nộp trước khi có tính năng phạt quá hạn thì để trống. */
    @Column(name = "paid_date")
    private LocalDate paidDate;

    /** Tiền phạt đã chốt khi nộp; để trống khi chưa nộp. */
    @Column(name = "late_fee")
    private Double lateFee;

    public boolean isPaid() {
        return this.status == BillStatus.PAID;
    }

    /** Ghi nhận đã nộp vào ngày `paidDate` và chốt tiền phạt của ngày đó (US11). */
    public void settle(LocalDate paidDate) {
        this.lateFee = lateFeeOn(paidDate);
        this.paidDate = paidDate;
        this.status = BillStatus.PAID;
    }

    /** Chuyển về chưa thanh toán: tiền phạt lại tính theo ngày hiện tại. */
    public void reopen() {
        this.lateFee = null;
        this.paidDate = null;
        this.status = BillStatus.UNPAID;
    }

    /** Số ngày quá hạn: đến ngày nộp nếu đã nộp, đến hôm nay nếu chưa. Khoản đóng góp tự nguyện không tính. */
    public long getOverdueDays() {
        return isPaid() ? (paidDate == null ? 0 : overdueDaysOn(paidDate)) : overdueDaysOn(AppClock.today());
    }

    /** Tiền phạt: số đã chốt khi nộp, hoặc số tính đến hôm nay nếu chưa nộp. */
    public Double getLateFee() {
        if (isPaid()) {
            return lateFee == null ? 0 : lateFee;
        }
        return lateFeeOn(AppClock.today());
    }

    /** Tổng phải nộp (hoặc đã nộp) gồm cả tiền phạt. */
    public Double getTotalDue() {
        return (amount == null ? 0 : amount) + getLateFee();
    }

    /** Tổng phải nộp nếu nộp vào ngày `date`. */
    public double totalDueOn(LocalDate date) {
        return (amount == null ? 0 : amount) + lateFeeOn(date);
    }

    /** Đã nộp nhưng nộp sau hạn: hiển thị "Thanh toán quá hạn". */
    public boolean isPaidLate() {
        return isPaid() && getOverdueDays() > 0;
    }

    private long overdueDaysOn(LocalDate date) {
        return billType == BillType.CONTRIBUTION ? 0 : LateFee.overdueDays(dueDate, date);
    }

    private double lateFeeOn(LocalDate date) {
        return LateFee.calculate(amount, overdueDaysOn(date));
    }
}
