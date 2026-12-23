package com.example.demo.service;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.ApartmentFeeUnit;
import com.example.demo.entity.Bill;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.BillStatus;
import com.example.demo.enums.BillType;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.BillRepository;
import com.example.demo.util.VnFormat;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tạo khoản thu một lần cho tất cả căn hộ (US06): phí dịch vụ và phí quản lý tính theo diện tích × đơn giá,
 * phí khác thu cùng một số tiền ở mọi căn.
 */
@Service
public class BulkBillService {

    public enum Fee {
        SERVICE(BillType.SERVICE_COST, "Phí dịch vụ"),
        MANAGEMENT(BillType.FIXED_COST, "Phí quản lý"),
        OTHER(BillType.OTHER, null);

        final BillType billType;
        final String label;

        Fee(BillType billType, String label) {
            this.billType = billType;
            this.label = label;
        }
    }

    /**
     * @param period        tháng thu của phí dịch vụ và phí quản lý; để trống là tháng hiện tại
     * @param includeVacant true: tính cả căn hộ đang trống
     */
    public record Request(Set<Fee> fees, YearMonth period, LocalDate dueDate,
                          String otherName, Double otherAmount, boolean includeVacant) {
    }

    public record PlannedBill(String apartmentNumber, Double area, Fee fee, long amount, String description) {
    }

    /** reason: ALREADY_BILLED (đã có khoản này) hoặc NO_AREA (căn hộ chưa có diện tích). */
    public record SkippedBill(String apartmentNumber, Fee fee, String reason,
                              Long existingBillId, String existingDescription) {
    }

    public record Plan(YearMonth period, int apartmentCount, long totalAmount,
                       Long serviceFeePerM2, Long managementFeePerM2,
                       List<PlannedBill> bills, List<SkippedBill> skipped) {
    }

    private static final int MAX_NAME_LENGTH = 100;
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Pattern MONTH = Pattern.compile(
            "tháng\\s*(0?[1-9]|1[0-2])(?!\\d)(?:\\s*[/\\-. ]\\s*(\\d{4}))?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private final ApartmentRepository apartmentRepository;
    private final BillRepository billRepository;
    private final ApartmentFeeUnitService feeUnitService;
    private final SepayQrService sepayQrService;
    private final NotificationService notificationService;

    public BulkBillService(ApartmentRepository apartmentRepository, BillRepository billRepository,
                           ApartmentFeeUnitService feeUnitService, SepayQrService sepayQrService,
                           NotificationService notificationService) {
        this.apartmentRepository = apartmentRepository;
        this.billRepository = billRepository;
        this.feeUnitService = feeUnitService;
        this.sepayQrService = sepayQrService;
        this.notificationService = notificationService;
    }

    /** Tính trước các khoản sẽ tạo và các khoản bị bỏ qua, chưa lưu gì. */
    public Plan preview(Request request) {
        return plan(request, targetApartments(request));
    }

    /** Lưu toàn bộ khoản thu trong một giao dịch: có lỗi giữa chừng thì không khoản nào được lưu. */
    @Transactional
    public Plan create(Request request) {
        validateDueDate(request.dueDate());
        List<Apartment> apartments = targetApartments(request);
        Plan plan = plan(request, apartments);
        Map<String, Apartment> byNumber = new HashMap<>();
        apartments.forEach(a -> byNumber.put(a.getApartmentNumber(), a));

        List<Bill> bills = new ArrayList<>();
        for (PlannedBill planned : plan.bills()) {
            Bill bill = new Bill();
            bill.setApartmentNumber(planned.apartmentNumber());
            bill.setBillType(planned.fee().billType);
            bill.setAmount((double) planned.amount());
            bill.setStatus(BillStatus.UNPAID);
            bill.setDueDate(request.dueDate());
            bill.setDescription(planned.description());
            bill.setCreatedAt(LocalDateTime.now());
            bills.add(bill);
        }
        // Lưu trước để có mã khoản thu, mã này nằm trong mã tham chiếu chuyển khoản
        bills = billRepository.saveAll(bills);
        for (Bill bill : bills) {
            bill.setQrCodeUrl(sepayQrService.generateQrCodeUrl(bill, true));
            Apartment apartment = byNumber.get(bill.getApartmentNumber());
            if (apartment.getBillIds() == null) {
                apartment.setBillIds(new HashSet<>());
            }
            apartment.getBillIds().add(bill.getId());
        }
        billRepository.saveAll(bills);
        apartmentRepository.saveAll(byNumber.values());
        bills.forEach(bill -> notifyResidents(bill, byNumber.get(bill.getApartmentNumber())));
        return plan;
    }

    private List<Apartment> targetApartments(Request request) {
        return apartmentRepository.findAll().stream()
                .filter(a -> request.includeVacant() || isOccupied(a))
                .sorted(Comparator.comparing(Apartment::getApartmentNumber))
                .toList();
    }

    private static boolean isOccupied(Apartment apartment) {
        boolean hasResidents = apartment.getResidentIds() != null && !apartment.getResidentIds().isEmpty();
        return hasResidents || (apartment.getStatus() != null && apartment.getStatus() != ApartmentStatus.VACANT);
    }

    private Plan plan(Request request, List<Apartment> apartments) {
        validateFees(request);
        YearMonth period = periodOf(request);
        ApartmentFeeUnit unit = feeUnitService.getFeeUnit();
        requirePrice(request, Fee.SERVICE, unit.getServiceFeePerM2());
        requirePrice(request, Fee.MANAGEMENT, unit.getManagementFeePerM2());

        Map<String, List<Bill>> existing = new HashMap<>();
        for (Bill bill : billRepository.findByBillTypeIn(
                List.of(BillType.SERVICE_COST, BillType.FIXED_COST, BillType.OTHER))) {
            existing.computeIfAbsent(bill.getApartmentNumber(), k -> new ArrayList<>()).add(bill);
        }

        List<PlannedBill> bills = new ArrayList<>();
        List<SkippedBill> skipped = new ArrayList<>();
        long total = 0;
        for (Apartment apartment : apartments) {
            String number = apartment.getApartmentNumber();
            for (Fee fee : Fee.values()) {
                if (!request.fees().contains(fee)) continue;
                boolean byArea = fee != Fee.OTHER;
                Double area = apartment.getArea();
                if (byArea && (area == null || area <= 0)) {
                    skipped.add(new SkippedBill(number, fee, "NO_AREA", null, null));
                    continue;
                }
                long price = fee == Fee.SERVICE ? unit.getServiceFeePerM2()
                        : fee == Fee.MANAGEMENT ? unit.getManagementFeePerM2() : 0;
                String description = byArea
                        ? String.format(VnFormat.VN, "%s tháng %d/%d căn hộ %s (%s m² × %,dđ)", fee.label,
                        period.getMonthValue(), period.getYear(), number, areaText(area), price)
                        : request.otherName().trim() + " căn hộ " + number;
                Bill billed = findBilled(existing.getOrDefault(number, List.of()), fee, period, description);
                if (billed != null) {
                    skipped.add(new SkippedBill(number, fee, "ALREADY_BILLED", billed.getId(), billed.getDescription()));
                    continue;
                }
                long amount = byArea ? Math.round(area * price) : Math.round(request.otherAmount());
                bills.add(new PlannedBill(number, area, fee, amount, description));
                total += amount;
            }
        }
        return new Plan(period, apartments.size(), total, unit.getServiceFeePerM2(), unit.getManagementFeePerM2(),
                bills, skipped);
    }

    /**
     * Phí theo diện tích: mỗi căn một khoản mỗi tháng, kể cả khoản tự sinh khi cư dân đầu tiên vào ở.
     * Phí khác: không tạo lại khoản cùng tên đã lập trong tháng này.
     */
    static Bill findBilled(List<Bill> existing, Fee fee, YearMonth period, String description) {
        for (Bill bill : existing) {
            String text = bill.getDescription() == null ? "" : bill.getDescription();
            if (fee == Fee.OTHER) {
                if (bill.getBillType() == BillType.OTHER && text.equalsIgnoreCase(description)
                        && bill.getCreatedAt() != null
                        && YearMonth.from(bill.getCreatedAt()).equals(YearMonth.now())) {
                    return bill;
                }
            } else if (text.toLowerCase(Locale.ROOT).startsWith(fee.label.toLowerCase(Locale.ROOT))
                    && period.equals(periodOf(bill))) {
                return bill;
            }
        }
        return null;
    }

    /** Tháng ghi trong mô tả khoản thu; không ghi thì là tháng lập. */
    static YearMonth periodOf(Bill bill) {
        YearMonth created = bill.getCreatedAt() == null ? null : YearMonth.from(bill.getCreatedAt());
        Matcher m = MONTH.matcher(bill.getDescription() == null ? "" : bill.getDescription());
        if (!m.find()) return created;
        int month = Integer.parseInt(m.group(1));
        if (m.group(2) != null) return YearMonth.of(Integer.parseInt(m.group(2)), month);
        return created == null ? null : YearMonth.of(created.getYear(), month);
    }

    private static YearMonth periodOf(Request request) {
        return request.period() == null ? YearMonth.now() : request.period();
    }

    private static void validateFees(Request request) {
        if (request.fees() == null || request.fees().isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn ít nhất một loại phí");
        }
        if (periodOf(request).isAfter(YearMonth.now().plusMonths(1))) {
            throw new IllegalArgumentException("Tháng thu không được sau tháng tới");
        }
        if (request.fees().contains(Fee.OTHER)) {
            if (request.otherName() == null || request.otherName().isBlank()) {
                throw new IllegalArgumentException("Vui lòng nhập tên phí khác");
            }
            if (request.otherName().trim().length() > MAX_NAME_LENGTH) {
                throw new IllegalArgumentException("Tên phí khác không được dài quá " + MAX_NAME_LENGTH + " ký tự");
            }
            if (request.otherAmount() == null || request.otherAmount() < 1) {
                throw new IllegalArgumentException("Số tiền của phí khác phải lớn hơn 0");
            }
        }
    }

    private static void validateDueDate(LocalDate dueDate) {
        if (dueDate == null) {
            throw new IllegalArgumentException("Vui lòng chọn hạn thanh toán");
        }
        LocalDate today = LocalDate.now();
        if (!dueDate.isAfter(today)) {
            throw new IllegalArgumentException(
                    "Hạn thanh toán phải sau ngày lập khoản thu (" + today.format(DAY) + ") ít nhất 1 ngày");
        }
    }

    private static void requirePrice(Request request, Fee fee, Long price) {
        if (request.fees().contains(fee) && (price == null || price <= 0)) {
            throw new IllegalArgumentException("Đơn giá " + fee.label.toLowerCase(Locale.ROOT)
                    + " đang là 0đ, vui lòng nhập đơn giá ở trang Quản lý đơn giá phí");
        }
    }

    private static String areaText(double area) {
        return area == Math.rint(area) ? String.valueOf((long) area) : String.format(VnFormat.VN, "%.2f", area);
    }

    private void notifyResidents(Bill bill, Apartment apartment) {
        if (apartment.getResidentIds() == null) return;
        String message = String.format(VnFormat.VN, "Khoản thu mới: %s. Số tiền: %,.0f VNĐ. Hạn thanh toán: %s",
                bill.getDescription(), bill.getAmount(), bill.getDueDate().format(DAY));
        for (Long residentId : apartment.getResidentIds()) {
            try {
                notificationService.createNotification(residentId, message,
                        "Bill: " + bill.getDescription(), "/bills/" + bill.getId() + "/payment");
            } catch (RuntimeException ignored) {
                // hồ sơ cư dân đã bị xóa: bỏ qua, các căn khác vẫn nhận thông báo
            }
        }
    }
}
