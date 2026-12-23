package com.example.demo.controller;

import com.example.demo.entity.Bill;
import com.example.demo.entity.Invoice;
import com.example.demo.enums.BillStatus;
import com.example.demo.security.CurrentUserAccess;
import com.example.demo.service.BillService;
import com.example.demo.service.InvoiceService;
import com.example.demo.service.SepayReconcileService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

/**
 * Trạng thái thanh toán cho cửa sổ mã QR (giao diện hỏi vài giây một lần).
 * Khoản còn chờ thì hỏi SePay ngay, nên tiền về là màn hình đổi sang "Đã thanh toán" trong vài giây.
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentStatusController {

    @Autowired private BillService billService;
    @Autowired private InvoiceService invoiceService;
    @Autowired private SepayReconcileService reconcileService;
    @Autowired private CurrentUserAccess access;

    @GetMapping("/bill/{id}/status")
    public ResponseEntity<?> billStatus(@PathVariable Long id) {
        Bill bill = billService.getBillById(id);
        if (bill == null) {
            return ResponseEntity.notFound().build();
        }
        if (!access.canAccessApartment(bill.getApartmentNumber())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (bill.getStatus() != BillStatus.PAID) {
            reconcileService.reconcile(bill.getPaymentReferenceCode());
            bill = billService.getBillById(id);
        }
        return ResponseEntity.ok(body(bill.getStatus().name(), bill.getPaymentError()));
    }

    @GetMapping("/invoice/{id}/status")
    public ResponseEntity<?> invoiceStatus(@PathVariable Long id) {
        Invoice invoice = invoiceService.findById(id).orElse(null);
        if (invoice == null) {
            return ResponseEntity.notFound().build();
        }
        if (!access.canAccessApartment(invoice.getApartmentNumber())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (!invoice.isPaid()) {
            reconcileService.reconcile(invoice.getPaymentReferenceCode());
            invoice = invoiceService.findById(id).orElse(invoice);
        }
        return ResponseEntity.ok(body(invoice.getStatus().name(), null));
    }

    private static Map<String, Object> body(String status, String paymentError) {
        Map<String, Object> m = new HashMap<>();
        m.put("status", status);
        m.put("paymentError", paymentError);
        return m;
    }
}
