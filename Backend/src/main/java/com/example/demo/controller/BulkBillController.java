package com.example.demo.controller;

import com.example.demo.service.BulkBillService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Tạo phí dịch vụ, phí quản lý và phí khác một lần cho tất cả căn hộ (US06). */
@RestController
@RequestMapping("/api/admin/bulk-bills")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class BulkBillController {

    private final BulkBillService bulkBillService;

    public BulkBillController(BulkBillService bulkBillService) {
        this.bulkBillService = bulkBillService;
    }

    /** Xem trước danh sách khoản sẽ tạo, chưa lưu. */
    @PostMapping("/preview")
    public ResponseEntity<?> preview(@RequestBody BulkBillService.Request request) {
        try {
            return ResponseEntity.ok(bulkBillService.preview(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    /** Tạo khoản thu và gửi thông báo; 409 khi mọi khoản đều bị bỏ qua. */
    @PostMapping
    public ResponseEntity<?> create(@RequestBody BulkBillService.Request request) {
        try {
            BulkBillService.Plan plan = bulkBillService.create(request);
            return ResponseEntity.status(plan.bills().isEmpty() ? HttpStatus.CONFLICT : HttpStatus.OK).body(plan);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
