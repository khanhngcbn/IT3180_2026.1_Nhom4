package com.example.demo.controller;

import com.example.demo.dto.ApartmentDTO;
import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.ApartmentType;
import com.example.demo.service.ApartmentService;
import com.example.demo.service.ResidentService;
import com.example.demo.util.ExcelImportUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.math.BigDecimal;
import java.util.*;

@Controller
@RequestMapping("/api/admin/apartment-list")
public class AdminListApartmentController {
    @Autowired
    private ApartmentService apartmentService;

    @Autowired
    private ResidentService residentService;

    // API lấy danh sách tất cả căn hộ
    @GetMapping
    public ResponseEntity<List<Apartment>> getAllApartments() {
        List<Apartment> apartments = apartmentService.getAllApartments();
        return ResponseEntity.ok(apartments);
    }

    // API thêm căn hộ mới
    @PostMapping("/add-apartment")
    public ResponseEntity<?> addApartment(@RequestBody ApartmentDTO apartmentDTO) {
        Map<String, String> errors = new LinkedHashMap<>();
        String number = apartmentDTO.getApartmentNumber() == null ? "" : apartmentDTO.getApartmentNumber().trim();
        if (number.isEmpty()) {
            errors.put("apartmentNumber", "Số căn hộ không được để trống");
        } else if (apartmentService.existsByApartmentNumber(number)) {
            errors.put("apartmentNumber", "Số căn hộ đã tồn tại");
        }
        if (apartmentDTO.getRoomNumber() == null || apartmentDTO.getRoomNumber().isBlank()) {
            errors.put("roomNumber", "Số phòng không được để trống");
        }
        if (apartmentDTO.getFloor() == null || apartmentDTO.getFloor() < 1) {
            errors.put("floor", "Tầng phải lớn hơn hoặc bằng 1");
        }
        if (apartmentDTO.getArea() == null || apartmentDTO.getArea() <= 0) {
            errors.put("area", "Diện tích phải lớn hơn 0");
        }
        if (!errors.isEmpty()) {
            return ResponseEntity.badRequest().body(errors);
        }
        apartmentDTO.setApartmentNumber(number);
        apartmentService.saveApartment(apartmentDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body("Apartment created successfully");
    }

    private static final List<ExcelImportUtil.Column> IMPORT_COLUMNS = List.of(
            new ExcelImportUtil.Column("number", true, "Số căn hộ"),
            new ExcelImportUtil.Column("room", true, "Số phòng"),
            new ExcelImportUtil.Column("floor", true, "Tầng"),
            new ExcelImportUtil.Column("area", true, "Diện tích (m²)"),
            new ExcelImportUtil.Column("type", false, "Kiểu căn hộ", "Loại căn hộ"),
            new ExcelImportUtil.Column("status", false, "Trạng thái"));

    /** Nhập danh sách căn hộ từ Excel: có dòng sai thì không lưu dòng nào. */
    @PostMapping("/import")
    @Transactional
    public ResponseEntity<?> importApartments(@RequestParam("file") MultipartFile file) {
        List<ExcelImportUtil.Row> rows;
        try {
            rows = ExcelImportUtil.read(file, IMPORT_COLUMNS);
        } catch (ExcelImportUtil.InvalidFileException e) {
            return ExcelImportUtil.fileError(e.getMessage());
        }

        Set<String> existing = new HashSet<>();
        apartmentService.getApartmentNumbers().forEach(n -> existing.add(n.toUpperCase(Locale.ROOT)));
        Set<String> inFile = new HashSet<>();
        List<ApartmentDTO> valid = new ArrayList<>();
        List<ExcelImportUtil.RowError> errors = new ArrayList<>();

        for (ExcelImportUtil.Row row : rows) {
            List<String> problems = new ArrayList<>();
            ApartmentDTO dto = new ApartmentDTO();

            String number = row.get("number");
            String key = number.toUpperCase(Locale.ROOT);
            if (number.isEmpty()) problems.add("thiếu số căn hộ");
            else if (number.length() > 50) problems.add("số căn hộ quá dài");
            else if (existing.contains(key)) problems.add("căn hộ " + number + " đã tồn tại");
            else if (!inFile.add(key)) problems.add("căn hộ " + number + " bị lặp trong file");
            dto.setApartmentNumber(number);

            Integer rooms = wholeNumber(row.get("room"), 100);
            if (rooms == null) problems.add("số phòng phải là số nguyên từ 1 đến 100");
            else dto.setRoomNumber(String.valueOf(rooms));

            Integer floor = wholeNumber(row.get("floor"), 200);
            if (floor == null) problems.add("tầng phải là số nguyên từ 1 đến 200");
            dto.setFloor(floor);

            BigDecimal area = ExcelImportUtil.parseNumber(row.get("area"));
            if (area == null || area.signum() <= 0 || area.compareTo(BigDecimal.valueOf(100_000)) > 0) {
                problems.add("diện tích phải là số lớn hơn 0");
            } else {
                dto.setArea(area.doubleValue());
            }

            // Bỏ trống thì lấy mặc định như khi thêm căn hộ bằng tay
            if (!row.get("type").isEmpty()) {
                dto.setType(parseType(row.get("type")));
                if (dto.getType() == null) problems.add("kiểu căn hộ phải là Ki-ốt, Tiêu chuẩn hoặc Penthouse");
            }
            if (!row.get("status").isEmpty()) {
                dto.setStatus(parseStatus(row.get("status")));
                if (dto.getStatus() == null) problems.add("trạng thái phải là Còn trống, Đang ở hoặc Đang cho thuê");
            }

            if (problems.isEmpty()) valid.add(dto);
            else errors.add(new ExcelImportUtil.RowError(row.number(), String.join("; ", problems)));
        }
        if (!errors.isEmpty()) return ExcelImportUtil.rowErrors(errors);

        valid.forEach(apartmentService::saveApartment);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("imported", valid.size(), "message", "Đã nhập " + valid.size() + " căn hộ"));
    }

    private static Integer wholeNumber(String value, int max) {
        BigDecimal number = ExcelImportUtil.parseNumber(value);
        if (number == null || number.compareTo(BigDecimal.ONE) < 0 || number.compareTo(BigDecimal.valueOf(max)) > 0) return null;
        return number.stripTrailingZeros().scale() > 0 ? null : number.intValue();
    }

    private static ApartmentType parseType(String value) {
        return switch (ExcelImportUtil.normalize(value)) {
            case "kiot", "ki ot" -> ApartmentType.KIOT;
            case "tieu chuan", "standard" -> ApartmentType.STANDARD;
            case "penthouse", "penhouse" -> ApartmentType.PENHOUSE;
            default -> null;
        };
    }

    /** Nhận cả cách ghi trên màn hình (Còn trống, Đang ở) và trong file Excel xuất ra (Trống, Đã mua). */
    private static ApartmentStatus parseStatus(String value) {
        return switch (ExcelImportUtil.normalize(value)) {
            case "con trong", "trong", "vacant" -> ApartmentStatus.VACANT;
            case "dang o", "da mua", "occupied" -> ApartmentStatus.OCCUPIED;
            case "dang cho thue", "cho thue", "rent" -> ApartmentStatus.RENT;
            default -> null;
        };
    }

    @GetMapping("/residents/{apartmentId}")
    public ResponseEntity<Set<Resident>> getResidentsByApartment(@PathVariable Long apartmentId) {
        Optional<Apartment> apartment = apartmentService.getApartmentById(apartmentId);
        if (apartment.isPresent()) {
            Set<Long> residentIds = new HashSet<>(apartment.get().getResidentIds());
            Set<Resident> residents = residentService.findByIdIn(residentIds);
            return ResponseEntity.ok(residents);
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.emptySet());
        }
    }

    @GetMapping("/edit-apartment/{id}")
    public ResponseEntity<Apartment> getApartmentById(@PathVariable("id") Long id) {
        Optional<Apartment> apartmentOpt = apartmentService.getApartmentById(id);
        return apartmentOpt.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }
    
    @PostMapping("/edit-apartment")
    public ResponseEntity<String> updateApartment(@RequestBody Apartment apartment) {
        ApartmentDTO apartmentDTO = new ApartmentDTO();

        apartmentDTO.setApartmentNumber(apartment.getApartmentNumber());
        apartmentDTO.setRoomNumber(apartment.getRoomNumber());
        apartmentDTO.setArea(apartment.getArea());
        apartmentDTO.setFloor(apartment.getFloor());
        apartmentDTO.setStatus(apartment.getStatus());
        apartmentDTO.setType(apartment.getType());

        apartmentService.updateApartment(apartmentDTO);
        return ResponseEntity.ok("Apartment updated successfully");
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteApartment(@PathVariable Long id) {
        apartmentService.deleteApartment(id);
        return ResponseEntity.noContent().build();
    }
}