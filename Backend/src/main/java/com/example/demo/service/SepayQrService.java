package com.example.demo.service;

import com.example.demo.config.SepayConfig;
import com.example.demo.entity.Bill;
import com.example.demo.entity.Invoice;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
public class SepayQrService {
    
    @Autowired
    private SepayConfig sepayConfig;
    
    public String generateReferenceCode(Bill bill) {
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String billId = (bill.getId() != null) ? bill.getId().toString() : "NEW";
        String referenceCode = String.format("RF%s%s", billId, timestamp);
        return referenceCode;
    }

    public String generateInvoiceReferenceCode(Invoice invoice) {
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String invoiceId = (invoice.getId() != null) ? invoice.getId().toString() : "NEW";
        String referenceCode = String.format("INV%s%s", invoiceId, timestamp);
        return referenceCode;
    }

    public String generateQrCodeUrl(Bill bill, boolean forced) {
        String accountNumber = sepayConfig.getAccountNumber();
        String bankName = sepayConfig.getAccountBank();
        double amount = bill.getTotalDue(); // gồm tiền phạt nếu quá hạn
        
        if (forced || bill.getPaymentReferenceCode() == null || bill.getPaymentReferenceCode().isEmpty()) {
            bill.setPaymentReferenceCode(generateReferenceCode(bill));
        }
        
        String description = bill.getPaymentReferenceCode() + " " + bill.getDescription();
        
        String encodedDescription;
        try {
            encodedDescription = URLEncoder.encode(description, StandardCharsets.UTF_8.toString());
        } catch (UnsupportedEncodingException e) {
            encodedDescription = bill.getPaymentReferenceCode();
        }
        
        String qrCodeUrl = String.format(
            "https://qr.sepay.vn/img?acc=%s&bank=%s&amount=%s&des=%s",
            accountNumber,
            bankName,
            Math.round(amount),
            encodedDescription
        );
        
        // Cột qr_code_url dài tối đa 255 ký tự; mô tả dài thì chỉ giữ mã tham chiếu, đủ để đối soát
        if (qrCodeUrl.length() > 255) {
            qrCodeUrl = String.format("https://qr.sepay.vn/img?acc=%s&bank=%s&amount=%s&des=%s",
                    accountNumber, bankName, Math.round(amount), bill.getPaymentReferenceCode());
        }

        return qrCodeUrl;
    }

    public String generateQrCodeUrl(Invoice invoice, boolean forced) {
        return generateQrCodeUrl(invoice, forced, invoice.getTotalAmount());
    }

    /** Mã QR hóa đơn tổng hợp với số phải nộp `amount` (gồm tiền phạt nếu quá hạn). */
    public String generateQrCodeUrl(Invoice invoice, boolean forced, Long amount) {
        String accountNumber = sepayConfig.getAccountNumber();
        String bankName = sepayConfig.getAccountBank();
        
        if (forced || invoice.getPaymentReferenceCode() == null || invoice.getPaymentReferenceCode().isEmpty()) {
            invoice.setPaymentReferenceCode(generateInvoiceReferenceCode(invoice));
        }
        
        String description = invoice.getPaymentReferenceCode() + " HoaDon-" + invoice.getInvoiceNumber();
        
        String encodedDescription;
        try {
            encodedDescription = URLEncoder.encode(description, StandardCharsets.UTF_8.toString());
        } catch (UnsupportedEncodingException e) {
            encodedDescription = invoice.getPaymentReferenceCode();
        }
        
        String qrCodeUrl = String.format(
            "https://qr.sepay.vn/img?acc=%s&bank=%s&amount=%s&des=%s",
            accountNumber,
            bankName,
            amount.toString(),
            encodedDescription
        );
        
        return qrCodeUrl;
    }
} 