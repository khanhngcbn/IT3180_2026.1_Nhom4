package com.example.demo.service;

import com.example.demo.entity.Bill;
import com.example.demo.enums.BillStatus;
import com.example.demo.util.AppClock;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.function.ToDoubleFunction;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Ghi nhận một giao dịch tiền vào của SePay: tìm mã tham chiếu trong nội dung chuyển khoản
 * (RF… cho khoản thu, INV… cho hóa đơn tổng hợp), đối chiếu số tiền rồi chuyển sang "Đã thanh toán".
 * Dùng chung cho webhook và cho việc chủ động hỏi SePay ({@link SepayReconcileService}).
 */
@Service
public class SepayPaymentService {

    private static final Logger log = LoggerFactory.getLogger(SepayPaymentService.class);

    // Mã tham chiếu do hệ thống sinh: RF/INV + id + yyyyMMddHHmmss (chỉ gồm chữ số)
    static final Pattern BILL_CODE = Pattern.compile("RF\\d{6,}");
    static final Pattern INVOICE_CODE = Pattern.compile("INV\\d{6,}");

    /** Giao dịch không ghi nhận được (webhook và lượt hỏi SePay có thể cùng thấy một giao dịch). */
    private final Cache<String, String> handled = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofDays(2)).maximumSize(10_000).build();

    @Autowired
    private BillService billService;

    @Autowired
    private InvoiceService invoiceService;

    /** Kết quả xử lý, trả về cho SePay trong phản hồi webhook. */
    public String applyIncoming(String content, double amount, String transactionId) {
        if (transactionId != null && !transactionId.isBlank()) {
            String previous = handled.getIfPresent(transactionId);
            if (previous != null) {
                return previous;
            }
            String result = apply(content, amount, transactionId);
            // Chỉ nhớ các giao dịch không ghi nhận được (sai số tiền, sai mã) để không báo lỗi cho cư dân
            // mỗi lần hỏi lại; giao dịch đã ghi nhận thì lần sau tự trả "already paid".
            if (!result.endsWith("processed")) {
                handled.put(transactionId, result);
            }
            return result;
        }
        return apply(content, amount, transactionId);
    }

    private String apply(String content, double amount, String transactionId) {
        String text = content == null ? "" : content.toUpperCase(Locale.ROOT);

        String billCode = find(BILL_CODE, text);
        if (billCode != null) {
            return applyToBill(billCode, amount, transactionId);
        }

        String invoiceCode = find(INVOICE_CODE, text);
        if (invoiceCode != null) {
            boolean processed = invoiceService.processPaymentWebhook(invoiceCode, amount, transactionId);
            if (!processed) {
                invoiceService.notifyPaymentMismatch(invoiceCode, amount, transactionId);
            }
            return processed ? "Invoice payment processed" : "Invoice not found or amount does not match";
        }

        log.info("SePay: giao dịch {} không có mã tham chiếu của hệ thống", transactionId);
        return "No matching reference code";
    }

    private String applyToBill(String code, double amount, String transactionId) {
        List<Bill> bills = billService.findByPaymentReferenceCode(code);
        if (bills == null || bills.isEmpty()) {
            log.warn("SePay: không tìm thấy khoản thu có mã {}", code);
            return "Bill not found";
        }
        Bill bill = bills.get(0);

        if (bill.getStatus() == BillStatus.PAID) {
            return "Bill already paid";
        }
        if (transactionId != null && transactionId.equals(bill.getTransactionId())) {
            return "Transaction already recorded";
        }
        LocalDate paidDate = paidDate(amount, bill::totalDueOn);
        if (bill.getAmount() == null || paidDate == null) {
            bill.setPaymentError(String.format(com.example.demo.util.VnFormat.VN,
                    "Chuyển khoản %,.0f VNĐ không khớp số tiền %,.0f VNĐ (giao dịch %s)",
                    amount, bill.getTotalDue(), transactionId));
            bill.setTransactionId(transactionId);
            billService.save(bill);
            billService.sendPaymentMismatchNotice(bill, amount, transactionId);
            return "Amount does not match";
        }

        bill.settle(paidDate);
        bill.setPaymentError(null);
        bill.setTransactionId(transactionId);
        bill.setLastCheckTime(LocalDateTime.now());
        billService.save(bill);
        billService.sendPaymentConfirmation(bill);
        return "Bill payment processed";
    }

    /**
     * Ngày mà số tiền nhận được khớp số phải nộp (gồm tiền phạt), hoặc null nếu không khớp.
     * Chấp nhận cả số của hôm qua: cư dân quét mã trước nửa đêm thì tiền có thể về sang ngày hôm sau.
     */
    static LocalDate paidDate(double received, ToDoubleFunction<LocalDate> totalDueOn) {
        LocalDate today = AppClock.today();
        for (LocalDate date : List.of(today, today.minusDays(1))) {
            if (Math.abs(totalDueOn.applyAsDouble(date) - received) < 0.5) {
                return date;
            }
        }
        return null;
    }

    static String find(Pattern pattern, String text) {
        Matcher m = pattern.matcher(text);
        return m.find() ? m.group() : null;
    }
}
