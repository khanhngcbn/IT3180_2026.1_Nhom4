package com.example.demo.controller;

import com.example.demo.entity.*;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.ComplaintStatus;
import com.example.demo.enums.ContributionStatus;
import com.example.demo.enums.ResidentStatus;
import com.example.demo.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

/** Số liệu tổng hợp cho trang chủ Ban quản lý (dashboard). */
@RestController
@RequestMapping("/api/admin/dashboard")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class AdminDashboardController {

    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    static final int MONTHS = 6;

    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private ComplaintRepository complaintRepository;
    @Autowired private BillRepository billRepository;
    @Autowired private ManualNotificationRepository manualNotificationRepository;
    @Autowired private ContributionRepository contributionRepository;

    @GetMapping
    public Map<String, Object> dashboard() {
        LocalDate today = LocalDate.now(VN);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("today", today.toString());
        body.put("apartments", apartments());
        body.put("residents", residents());
        body.put("complaints", complaints());
        body.put("fees", fees(today));
        body.put("notifications", notifications());
        body.put("events", events(today));
        return body;
    }

    private Map<String, Object> apartments() {
        List<Apartment> all = apartmentRepository.findAll();
        long occupied = all.stream()
                .filter(a -> (a.getResidentIds() != null && !a.getResidentIds().isEmpty()) || a.getStatus() != ApartmentStatus.VACANT)
                .count();
        return Map.of("total", all.size(), "occupied", occupied);
    }

    private Map<String, Object> residents() {
        // Chỉ tính người đang gắn với căn hộ (bỏ tài khoản nhân viên)
        List<Resident> living = residentRepository.findAll().stream()
                .filter(r -> r.getApartmentNumbers() != null && !r.getApartmentNumbers().isEmpty())
                .toList();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (ResidentStatus s : ResidentStatus.values()) byStatus.put(s.name(), 0L);
        living.forEach(r -> {
            if (r.getStatus() != null) byStatus.merge(r.getStatus().name(), 1L, Long::sum);
        });
        return Map.of("total", living.size(), "byStatus", byStatus);
    }

    private Map<String, Object> complaints() {
        List<Complaint> all = complaintRepository.findAll();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pending", all.stream().filter(c -> c.getStatus() == ComplaintStatus.PENDING).count());
        m.put("inProgress", all.stream().filter(c -> c.getStatus() == ComplaintStatus.IN_PROGRESS).count());
        m.put("resolved", all.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED).count());
        m.put("latest", all.stream()
                .sorted(Comparator.comparing(Complaint::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(20)
                .map(c -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    Resident r = c.getResident();
                    row.put("id", c.getId());
                    row.put("title", c.getTitle());
                    row.put("type", c.getType());
                    row.put("residentName", r == null ? null : r.getFullName());
                    row.put("apartmentNumber", r == null ? "" : ResidentDirectoryController.firstApartment(r));
                    row.put("createdAt", c.getCreatedAt() == null ? null : c.getCreatedAt().toString());
                    row.put("status", c.getStatus() == null ? null : c.getStatus().name());
                    return row;
                })
                .collect(Collectors.toList()));
        return m;
    }

    private Map<String, Object> fees(LocalDate today) {
        List<Bill> bills = billRepository.findAll();
        double unpaid = bills.stream()
                .filter(b -> b.getStatus() == BillStatus.UNPAID && b.getAmount() != null)
                .mapToDouble(Bill::getAmount).sum();
        long unpaidApartments = bills.stream()
                .filter(b -> b.getStatus() == BillStatus.UNPAID)
                .map(Bill::getApartmentNumber).filter(Objects::nonNull).distinct().count();

        YearMonth current = YearMonth.from(today);
        List<Map<String, Object>> monthly = new ArrayList<>();
        for (int i = MONTHS - 1; i >= 0; i--) {
            YearMonth month = current.minusMonths(i);
            double total = 0, paid = 0;
            for (Bill b : bills) {
                YearMonth billed = billedMonth(b);
                if (billed == null || b.getAmount() == null || !billed.equals(month)) continue;
                total += b.getAmount();
                if (b.getStatus() == BillStatus.PAID) paid += b.getAmount();
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("month", month.toString());
            row.put("total", total);
            row.put("paid", paid);
            row.put("unpaid", total - paid);
            monthly.add(row);
        }
        Map<String, Object> thisMonth = monthly.get(monthly.size() - 1);
        double monthTotal = (double) thisMonth.get("total");
        Double rate = monthTotal > 0 ? (double) thisMonth.get("paid") / monthTotal : null;

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("unpaidTotal", unpaid);
        m.put("unpaidApartments", unpaidApartments);
        m.put("collectionRate", rate);
        m.put("month", current.toString());
        m.put("monthly", monthly);
        return m;
    }

    /** Tháng lập khoản thu (ngày tạo); khoản cũ không có ngày tạo thì lấy theo hạn đóng. */
    static YearMonth billedMonth(Bill b) {
        if (b.getCreatedAt() != null) return YearMonth.from(b.getCreatedAt());
        return b.getDueDate() == null ? null : YearMonth.from(b.getDueDate());
    }

    private List<Map<String, Object>> notifications() {
        return manualNotificationRepository.findAll().stream()
                .sorted(Comparator.comparing(ManualNotification::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(3)
                .map(n -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", n.getId());
                    row.put("message", n.getMessage());
                    row.put("createdAt", n.getCreatedAt() == null ? null : n.getCreatedAt().toString());
                    row.put("recipients", n.getResidents() == null ? 0 : n.getResidents().size());
                    return row;
                })
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> events(LocalDate today) {
        return contributionRepository.findByStatus(ContributionStatus.ACTIVE).stream()
                .filter(c -> c.getEndDate() == null || !c.getEndDate().isBefore(today))
                .sorted(Comparator.comparing(Contribution::getEndDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(4)
                .map(c -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", c.getId());
                    row.put("title", c.getTitle());
                    row.put("startDate", c.getStartDate() == null ? null : c.getStartDate().toString());
                    row.put("endDate", c.getEndDate() == null ? null : c.getEndDate().toString());
                    return row;
                })
                .collect(Collectors.toList());
    }
}
