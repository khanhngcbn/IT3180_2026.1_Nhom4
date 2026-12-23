package com.example.demo.controller;

import com.example.demo.entity.*;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/utility-bills")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class UtilityBillBatchController {

    @Autowired
    private ApartmentService apartmentService;

    @Autowired
    private BillService billService;

    @Autowired
    private ApartmentFeeUnitService feeUnitService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private SepayQrService sepayQrService;


    @GetMapping
    public ResponseEntity<Map<String, Object>> getUtilityBillsData() {
        List<Apartment> apartments = apartmentService.getAllApartments();
        
        apartments.removeIf(apartment -> apartment.getStatus() == null || apartment.getStatus().name().equals("VACANT"));

        ApartmentFeeUnit feeUnit = feeUnitService.getFeeUnit();

        LocalDate now = LocalDate.now();
        
        Map<String, Object> response = new HashMap<>();
        response.put("apartments", apartments);
        response.put("waterFeePerM3", feeUnit.getWaterFeePerM3());
        response.put("electricityFeePerKWh", feeUnit.getElectricityFeePerKWh());
        response.put("currentMonth", now.getMonthValue());
        response.put("currentYear", now.getYear());
        response.put("usagePeriod", usagePeriod(now).toString());
        response.put("defaultDueDate", now.plusDays(5));

        return ResponseEntity.ok(response);
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateUtilityBills(
            @RequestBody Map<String, Object> requestData) {
        try {
            @SuppressWarnings("unchecked")
            Map<String, String> formData = (Map<String, String>) requestData.get("formData");
            LocalDate today = LocalDate.now();
            String rawDueDate = (String) requestData.get("dueDate");
            if (rawDueDate == null || rawDueDate.isBlank()) {
                return rejected("Vui lòng chọn hạn thanh toán, chưa tạo khoản thu nào");
            }
            LocalDate dueDate = LocalDate.parse(rawDueDate);
            // Hạn thanh toán phải sau ngày lập khoản thu ít nhất 1 ngày
            if (!dueDate.isAfter(today)) {
                return rejected("Hạn thanh toán phải sau ngày lập khoản thu (" + today.format(DAY)
                        + ") ít nhất 1 ngày, chưa tạo khoản thu nào");
            }

            ApartmentFeeUnit feeUnit = feeUnitService.getFeeUnit();
            
            Long waterFeePerM3 = feeUnit.getWaterFeePerM3();
            Long electricityFeePerKWh = feeUnit.getElectricityFeePerKWh();
            
            // Kiểm tra toàn bộ số liệu trước: có ô sai thì không tạo khoản nào
            List<String> errors = new ArrayList<>();
            Map<String, double[]> usage = new java.util.TreeMap<>();
            Set<String> apartmentNumbers = new TreeSet<>();
            for (String key : formData.keySet()) {
                // Căn chỉ nhập điện hoặc chỉ nhập nước vẫn phải được xử lý
                if (key.startsWith("electricity_")) apartmentNumbers.add(key.substring("electricity_".length()));
                if (key.startsWith("water_")) apartmentNumbers.add(key.substring("water_".length()));
            }
            for (String apartmentNumber : apartmentNumbers) {
                Double electricity = parseUsage(formData.get("electricity_" + apartmentNumber), apartmentNumber, "điện", errors);
                Double water = parseUsage(formData.get("water_" + apartmentNumber), apartmentNumber, "nước", errors);
                if (electricity != null && water != null) {
                    usage.put(apartmentNumber, new double[]{electricity, water});
                }
            }
            if (!errors.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "status", "error",
                        "message", "Số liệu không hợp lệ, chưa tạo khoản thu nào: " + String.join("; ", errors),
                        "errors", errors));
            }

            YearMonth period = usagePeriod(today);
            List<Bill> existing = billService.getAllBills();
            List<Bill> newBills = new ArrayList<>();
            List<Map<String, Object>> skipped = new ArrayList<>();

            for (Map.Entry<String, double[]> entry : usage.entrySet()) {
                String apartmentNumber = entry.getKey();
                double electricity = entry.getValue()[0];
                double water = entry.getValue()[1];
                addUtilityBill(newBills, skipped, existing, apartmentNumber, BillType.ELECTRICITY, electricity,
                        electricityFeePerKWh, "Tiền điện", "kWh", period, dueDate);
                addUtilityBill(newBills, skipped, existing, apartmentNumber, BillType.WATER, water,
                        waterFeePerM3, "Tiền nước", "m³", period, dueDate);
            }

            // Không có khoản nào được tạo thì phải báo lỗi kèm lý do, không báo thành công
            if (newBills.isEmpty()) {
                Map<String, Object> body = new HashMap<>();
                body.put("status", "error");
                body.put("message", skipped.isEmpty()
                        ? "Chưa nhập lượng điện, nước cho căn hộ nào, chưa tạo khoản thu nào"
                        : "Không tạo được khoản thu nào: " + describe(skipped));
                body.put("skipped", skipped);
                body.put("usagePeriod", period.toString());
                body.put("billsCount", 0);
                return ResponseEntity.status(skipped.isEmpty() ? HttpStatus.BAD_REQUEST : HttpStatus.CONFLICT).body(body);
            }

            newBills = billService.saveAll(newBills);
            for (Bill bill : newBills) {
                // generateQrCodeUrl tự gán mã tham chiếu cho khoản thu và trả về đường dẫn ảnh QR
                bill.setQrCodeUrl(sepayQrService.generateQrCodeUrl(bill, true));
                billService.save(bill);
            }
            for (Bill bill : newBills) {
                Apartment apartment = apartmentService.findByApartmentNumber(bill.getApartmentNumber());
                if (apartment != null) {
                    apartment.getBillIds().add(bill.getId());
                    apartmentService.save(apartment);
                    if (apartment.getResidentIds() != null) {
                        for (Long residentId : apartment.getResidentIds()) {
                            notificationService.createNotification(
                                    residentId,
                                    String.format(com.example.demo.util.VnFormat.VN, "Khoản thu %s. Số tiền: %,.0f VNĐ.", noticeName(bill), bill.getAmount()),
                                    "Bill: " + bill.getDescription(),
                                    "/bills/" + bill.getId() + "/payment"
                            );
                        }
                    }
                }
            }
            
            Map<String, Object> response = new HashMap<>();
            String created = String.format("Đã tạo %d khoản thu điện nước tháng %d/%d và gửi thông báo cho cư dân",
                    newBills.size(), period.getMonthValue(), period.getYear());
            response.put("message", skipped.isEmpty() ? created
                    : created + ". Không tạo " + skipped.size() + " khoản: " + describe(skipped));
            response.put("skipped", skipped);
            response.put("usagePeriod", period.toString());
            response.put("status", "success");
            response.put("billsCount", newBills.size());
            response.put("bills", newBills);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("message", "Lỗi khi tạo khoản thu: " + e.getMessage());
            error.put("status", "error");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
        }
    }

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    /** "tháng 11/2026", "tháng 11 2026", "tháng 11" trong mô tả khoản thu. */
    private static final Pattern LABELLED_MONTH = Pattern.compile(
            "tháng\\s*(0?[1-9]|1[0-2])(?!\\d)(?:\\s*[/\\-. ]\\s*(\\d{4}))?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private static ResponseEntity<Map<String, Object>> rejected(String message) {
        return ResponseEntity.badRequest().body(Map.of("status", "error", "message", message));
    }

    /** Điện nước dùng xong mới thu: khoản lập trong tháng N+1 là tiền của tháng N. */
    static YearMonth usagePeriod(LocalDate billingDay) {
        return YearMonth.from(billingDay).minusMonths(1);
    }

    /** Lý do từng khoản không được tạo, dùng trong thông báo trả về. */
    static String describe(List<Map<String, Object>> skipped) {
        List<String> parts = new ArrayList<>();
        for (Map<String, Object> item : skipped) {
            String kind = item.get("billType") == BillType.ELECTRICITY ? "tiền điện" : "tiền nước";
            parts.add("NO_PRICE".equals(item.get("reason"))
                    ? "căn " + item.get("apartmentNumber") + " có " + kind + " bằng 0đ, kiểm tra lại đơn giá"
                    : "căn " + item.get("apartmentNumber") + " đã có " + kind + " của tháng này (" + item.get("existingBill") + ")");
        }
        return String.join("; ", parts);
    }

    /** Đọc lượng tiêu thụ: để trống = 0; số âm hoặc không phải số thì ghi lỗi. */
    static Double parseUsage(String raw, String apartmentNumber, String kind, List<String> errors) {
        if (raw == null || raw.isBlank()) return 0.0;
        try {
            double value = Double.parseDouble(raw.trim().replace(',', '.'));
            if (value < 0 || Double.isNaN(value) || Double.isInfinite(value)) {
                errors.add("Căn " + apartmentNumber + ": lượng " + kind + " không được âm (" + raw + ")");
                return null;
            }
            return value;
        } catch (NumberFormatException e) {
            errors.add("Căn " + apartmentNumber + ": lượng " + kind + " không phải số (" + raw + ")");
            return null;
        }
    }

    /** Mô tả trong thông báo: "Tiền điện tháng …" -> "tiền điện tháng …", đứng sau chữ "Khoản thu". */
    static String noticeName(Bill bill) {
        String d = bill.getDescription();
        return d.substring(0, 1).toLowerCase() + d.substring(1);
    }

    /**
     * Tháng sử dụng của một khoản điện/nước đã có. Lấy theo tháng ghi trong mô tả; không ghi thì là tháng
     * liền trước tháng lập. Khoản cũ ghi đúng tháng lập (cách ghi trước đây) cũng là tiền của tháng liền trước.
     */
    static YearMonth usagePeriodOf(Bill bill) {
        YearMonth created = bill.getCreatedAt() == null ? null : YearMonth.from(bill.getCreatedAt());
        Matcher m = LABELLED_MONTH.matcher(bill.getDescription() == null ? "" : bill.getDescription());
        if (m.find()) {
            int month = Integer.parseInt(m.group(1));
            YearMonth labelled = null;
            if (m.group(2) != null) {
                labelled = YearMonth.of(Integer.parseInt(m.group(2)), month);
            } else if (created != null) {
                labelled = YearMonth.of(month > created.getMonthValue() ? created.getYear() - 1 : created.getYear(), month);
            }
            if (labelled != null && !labelled.equals(created)) return labelled;
        }
        return created == null ? null : created.minusMonths(1);
    }

    /** Khoản điện/nước mà căn hộ đã có cho tháng sử dụng này (mỗi căn chỉ có 1 khoản mỗi loại), chưa có thì trả null. */
    static Bill findBilled(List<Bill> existing, String apartmentNumber, BillType type, YearMonth period) {
        for (Bill b : existing) {
            if (b.getBillType() == type && apartmentNumber.equals(b.getApartmentNumber())
                    && period.equals(usagePeriodOf(b))) {
                return b;
            }
        }
        return null;
    }

    /** Số tiền làm tròn tới đồng. */
    static double roundVnd(double usage, Long unitPrice) {
        return Math.round(usage * (unitPrice == null ? 0 : unitPrice));
    }

    private void addUtilityBill(List<Bill> newBills, List<Map<String, Object>> skipped, List<Bill> existing, String apartmentNumber,
                                BillType type, double usage, Long unitPrice, String label, String unit,
                                YearMonth period, LocalDate dueDate) {
        if (usage <= 0) return;
        Bill billed = findBilled(existing, apartmentNumber, type, period);
        boolean noPrice = roundVnd(usage, unitPrice) <= 0;
        if (billed != null || noPrice) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("apartmentNumber", apartmentNumber);
            item.put("billType", type);
            item.put("reason", billed != null ? "ALREADY_BILLED" : "NO_PRICE");
            if (billed != null) {
                item.put("existingBill", "khoản thu số " + billed.getId() + ": " + billed.getDescription());
                item.put("existingBillId", billed.getId());
                item.put("existingDescription", billed.getDescription());
            }
            skipped.add(item);
            return;
        }
        Bill bill = new Bill();
        bill.setApartmentNumber(apartmentNumber);
        bill.setBillType(type);
        bill.setAmount(roundVnd(usage, unitPrice));
        bill.setStatus(BillStatus.UNPAID);
        bill.setDueDate(dueDate);
        String amountText = usage == Math.rint(usage) ? String.valueOf((long) usage)
                : String.format(com.example.demo.util.VnFormat.VN, "%.2f", usage);
        bill.setDescription(String.format("%s tháng %d/%d căn %s (%s %s)", label,
                period.getMonthValue(), period.getYear(), apartmentNumber, amountText, unit));
        bill.setCreatedAt(LocalDateTime.now());
        newBills.add(bill);
    }
} 