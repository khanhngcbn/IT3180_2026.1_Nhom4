package com.example.demo.controller.export;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.util.ExcelExportUtil;
import jakarta.servlet.http.HttpServletResponse;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/export")
@CrossOrigin(origins = "http://localhost:3000") // <-- đổi theo địa chỉ frontend nếu khác
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class ApartmentExcelExportController {

    @Autowired
    private ApartmentRepository apartmentRepository;

    @Autowired
    private ResidentRepository residentRepository;

    @GetMapping(value = "/apartments", produces = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public void exportApartmentsToExcel(HttpServletResponse response) throws IOException {
        List<Apartment> apartments = apartmentRepository.findAll();
        // Họ tên cư dân theo id, nạp một lần cho cả danh sách
        Set<Long> residentIds = new HashSet<>();
        apartments.forEach(a -> { if (a.getResidentIds() != null) residentIds.addAll(a.getResidentIds()); });
        Map<Long, String> residentNames = new HashMap<>();
        for (Resident r : residentRepository.findAllById(residentIds)) {
            residentNames.put(r.getId(), r.getFullName());
        }

        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        String filename = ExcelExportUtil.generateExcelFilename("Danh_sach_can_ho");
        response.setHeader("Content-Disposition", "attachment; filename=" + filename);

        Workbook workbook = ExcelExportUtil.createWorkbook();
        Sheet sheet = ExcelExportUtil.createSheet(workbook, "Danh sách căn hộ");

        ExcelExportUtil.createReportTitleRow(sheet, "DANH SÁCH CĂN HỘ", 8);
        ExcelExportUtil.createExportInfoRow(sheet, 8);

        List<String> headers = Arrays.asList(
                "ID", "Số căn hộ", "Số phòng", "Tầng", "Diện tích (m²)", "Kiểu căn hộ", "Trạng thái", "Danh sách cư dân"
        );

        ExcelExportUtil.createHeaderRow(sheet, headers, 3);

        List<List<Object>> data = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        for (Apartment apartment : apartments) {
            List<Object> rowData = new ArrayList<>();
            rowData.add(apartment.getId());
            rowData.add(apartment.getApartmentNumber());
            rowData.add(apartment.getRoomNumber());
            rowData.add(apartment.getFloor());
            rowData.add(apartment.getArea());
            rowData.add(formatApartmentType(apartment.getType() != null ? apartment.getType().name() : ""));
            rowData.add(formatApartmentStatus(apartment.getStatus() != null ? apartment.getStatus().name() : ""));

            rowData.add(residentList(apartment, residentNames));

            data.add(rowData);
        }

        ExcelExportUtil.createDataRows(sheet, data, 4);
        ExcelExportUtil.autoSizeColumns(sheet, headers.size());

        workbook.write(response.getOutputStream());
        workbook.close();
    }

    private String formatApartmentStatus(String status) {
        if (status == null) return "";
        return switch (status) {
            case "VACANT" -> "Trống";
            case "OCCUPIED" -> "Đã mua";
            case "RENT" -> "Đang cho thuê";
            default -> status;
        };
    }

    private String formatApartmentType(String type) {
        if (type == null) return "Không xác định";
        return switch (type) {
            case "KIOT" -> "Kiot";
            case "STANDARD" -> "Tiêu chuẩn";
            case "PENHOUSE" -> "Penhouse";
            default -> type;
        };
    }

    /** "Nguyễn Văn A, Trần Thị B" theo thứ tự tên; căn hộ chưa có ai thì "Không có cư dân". */
    static String residentList(Apartment apartment, Map<Long, String> residentNames) {
        if (apartment.getResidentIds() == null || apartment.getResidentIds().isEmpty()) {
            return "Không có cư dân";
        }
        List<String> names = new ArrayList<>();
        for (Long id : apartment.getResidentIds()) {
            String name = residentNames.get(id);
            if (name != null && !name.isBlank()) {
                names.add(name);
            }
        }
        if (names.isEmpty()) {
            return "Không có cư dân";
        }
        Collections.sort(names);
        return String.join(", ", names);
    }
}
