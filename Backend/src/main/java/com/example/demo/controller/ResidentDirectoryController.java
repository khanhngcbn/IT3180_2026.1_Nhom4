package com.example.demo.controller;

import com.example.demo.util.ResidentProfile;
import com.example.demo.entity.ManualNotification;
import com.example.demo.entity.Resident;
import com.example.demo.entity.User;
import com.example.demo.enums.ResidentStatus;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ComplaintRepository;
import com.example.demo.repository.ManualNotificationRepository;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.ApartmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Quản lý cư dân (hồ sơ người ở): họ tên, ngày sinh, căn hộ, trạng thái cư trú.
 * Khác với "Quản lý tài khoản" (/api/admin/users): một cư dân không nhất thiết có tài khoản đăng nhập.
 */
@RestController
@RequestMapping("/api/admin/residents")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class ResidentDirectoryController {

    static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired private ResidentRepository residentRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ApartmentService apartmentService;
    @Autowired private UserRepository userRepository;
    @Autowired private ComplaintRepository complaintRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private ManualNotificationRepository manualNotificationRepository;

    /** Dữ liệu gửi lên khi thêm/sửa cư dân. */
    public record ResidentForm(String fullName, String dateOfBirth, String gender,
                               String apartmentNumber, String status) {
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        Set<Long> withAccount = userRepository.findAll().stream()
                .map(User::getResidentId).filter(Objects::nonNull).collect(Collectors.toSet());
        return residentRepository.findAll().stream()
                // chỉ người đang gắn với căn hộ (bỏ tài khoản nhân viên Ban quản lý không ở chung cư)
                .filter(r -> r.getApartmentNumbers() != null && !r.getApartmentNumbers().isEmpty())
                .sorted(Comparator.comparing((Resident r) -> firstApartment(r))
                        .thenComparing(r -> r.getDateOfBirth() == null ? LocalDate.MIN : r.getDateOfBirth())
                        .thenComparing(Resident::getId))
                .map(r -> toView(r, withAccount.contains(r.getId())))
                .collect(Collectors.toList());
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@RequestBody ResidentForm form) {
        String error = validate(form);
        if (error != null) return bad(error);

        Resident resident = new Resident();
        apply(resident, form);
        resident.setApartmentNumbers(new HashSet<>());
        resident = residentRepository.save(resident);

        // Gắn vào căn hộ như khi thêm cư dân từ tài khoản (cập nhật trạng thái căn hộ, lập phí nếu là người đầu tiên)
        apartmentService.updateResident(new HashSet<>(Set.of(form.apartmentNumber().trim())), resident);
        resident = residentRepository.save(resident);
        return ResponseEntity.status(HttpStatus.CREATED).body(toView(resident, false));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ResidentForm form) {
        Resident resident = residentRepository.findById(id).orElse(null);
        if (resident == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy cư dân"));
        String error = validate(form);
        if (error != null) return bad(error);

        apply(resident, form);
        String target = form.apartmentNumber().trim();
        Set<String> current = resident.getApartmentNumbers() == null ? new HashSet<>() : new HashSet<>(resident.getApartmentNumbers());
        resident.setApartmentNumbers(new HashSet<>(current));
        // Form chỉ có một ô căn hộ (căn đầu tiên): đổi thì thay đúng căn đó, các căn khác của cư dân giữ nguyên
        if (!current.contains(target)) {
            String shown = firstApartment(resident);
            if (!shown.isEmpty()) apartmentService.deleteResident(new HashSet<>(Set.of(shown)), resident);
            apartmentService.updateResident(new HashSet<>(Set.of(target)), resident);
        }
        resident = residentRepository.save(resident);
        return ResponseEntity.ok(toView(resident, userRepository.findByResidentId(id) != null));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Resident resident = residentRepository.findById(id).orElse(null);
        if (resident == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy cư dân"));
        if (userRepository.findByResidentId(id) != null) {
            return conflict("Cư dân này đang có tài khoản đăng nhập, hãy xóa ở trang Quản lý tài khoản");
        }
        if (!complaintRepository.findByResident_IdOrderByCreatedAtDesc(id).isEmpty()) {
            return conflict("Cư dân này đã gửi phản ánh nên không xóa được; hãy đổi trạng thái cư trú thay vì xóa");
        }
        notificationRepository.deleteAll(notificationRepository.findByResidentOrderByCreatedAtDesc(resident));
        for (ManualNotification n : manualNotificationRepository.findAll()) {
            if (n.getResidents() != null && n.getResidents().removeIf(r -> id.equals(r.getId()))) {
                manualNotificationRepository.save(n);
            }
        }
        if (resident.getApartmentNumbers() != null && !resident.getApartmentNumbers().isEmpty()) {
            resident.setApartmentNumbers(new HashSet<>(resident.getApartmentNumbers()));
            apartmentService.deleteResident(new HashSet<>(resident.getApartmentNumbers()), resident);
        }
        residentRepository.delete(resident);
        return ResponseEntity.ok(Map.of("message", "Đã xóa cư dân " + resident.getFullName()));
    }

    // ---------------------------------------------------------------------------------------------

    private String validate(ResidentForm form) {
        if (form == null || form.fullName() == null || form.fullName().isBlank()) return "Vui lòng nhập họ tên";
        if (form.fullName().trim().length() > 100) return "Họ tên quá dài";
        if (form.dateOfBirth() == null || form.dateOfBirth().isBlank()) return "Vui lòng chọn ngày sinh";
        LocalDate dob;
        try {
            dob = LocalDate.parse(form.dateOfBirth());
        } catch (DateTimeParseException e) {
            return "Ngày sinh không hợp lệ";
        }
        LocalDate today = LocalDate.now(VN);
        if (dob.isAfter(today)) return "Ngày sinh không được sau ngày hôm nay";
        if (dob.isBefore(today.minusYears(120))) return "Ngày sinh không hợp lệ";
        if (form.apartmentNumber() == null || form.apartmentNumber().isBlank()) return "Vui lòng chọn căn hộ";
        if (apartmentRepository.findByApartmentNumber(form.apartmentNumber().trim()) == null) {
            return "Căn hộ " + form.apartmentNumber() + " không tồn tại";
        }
        if (parseStatus(form.status()) == null) return "Vui lòng chọn trạng thái cư trú";
        return null;
    }

    private void apply(Resident resident, ResidentForm form) {
        LocalDate dob = LocalDate.parse(form.dateOfBirth());
        resident.setFullName(form.fullName().trim().replaceAll("\\s+", " "));
        resident.setDateOfBirth(dob);
        resident.setAge((long) Period.between(dob, LocalDate.now(VN)).getYears());
        ResidentProfile.applyGender(resident, form.gender());
        resident.setStatus(parseStatus(form.status()));
    }

    private static ResidentStatus parseStatus(String value) {
        if (value == null) return null;
        try {
            return ResidentStatus.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    static String firstApartment(Resident r) {
        return r.getApartmentNumbers() == null || r.getApartmentNumbers().isEmpty()
                ? "" : new TreeSet<>(r.getApartmentNumbers()).first();
    }

    static Map<String, Object> toView(Resident r, boolean hasAccount) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("fullName", r.getFullName());
        m.put("dateOfBirth", r.getDateOfBirth() == null ? null : r.getDateOfBirth().toString());
        m.put("age", r.getDateOfBirth() != null
                ? Period.between(r.getDateOfBirth(), LocalDate.now(VN)).getYears()
                : r.getAge());
        m.put("gender", ResidentProfile.normalizeGender(r.getGender()));
        m.put("apartmentNumber", firstApartment(r));
        m.put("apartmentNumbers", r.getApartmentNumbers() == null ? List.of() : new TreeSet<>(r.getApartmentNumbers()));
        m.put("status", r.getStatus() == null ? null : r.getStatus().name());
        m.put("hasAccount", hasAccount);
        return m;
    }

    private static ResponseEntity<Map<String, String>> bad(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    private static ResponseEntity<Map<String, String>> conflict(String message) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", message));
    }
}
