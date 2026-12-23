package com.example.demo.config;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.enums.ApartmentStatus;
import com.example.demo.enums.ResidentStatus;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ResidentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.util.*;

/**
 * Tạo hồ sơ cư dân mẫu sao cho khoảng 1/3 số căn hộ có người ở.
 * Căn hộ đã có cư dân (từ tài khoản thật) được tính vào 1/3 đó; chỉ lấp thêm các căn còn trống.
 * Chỉ chạy một lần (bỏ qua nếu đã có hồ sơ mẫu). Tắt bằng biến môi trường SEED_SAMPLE_RESIDENTS=false.
 * Hồ sơ mẫu không có email và không có tài khoản đăng nhập, không lập thêm khoản thu.
 */
@Component
@Order(3)
public class ResidentSampleDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ResidentSampleDataInitializer.class);
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    private static final String[] SURNAMES = {"Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ",
            "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Đào", "Đinh", "Mai", "Trịnh"};
    private static final String[] MALE_MIDDLE = {"Văn", "Đức", "Minh", "Quang", "Hữu", "Thành", "Công", "Gia", "Anh", "Tuấn"};
    private static final String[] FEMALE_MIDDLE = {"Thị", "Thu", "Ngọc", "Thanh", "Hồng", "Minh", "Bảo", "Khánh", "Phương", "Mai"};
    private static final String[] MALE_GIVEN = {"An", "Bình", "Cường", "Dũng", "Hải", "Hùng", "Khoa", "Long", "Nam",
            "Phong", "Quân", "Sơn", "Tài", "Thắng", "Trung", "Tùng", "Việt", "Vinh", "Đạt", "Hiếu", "Khánh", "Lâm"};
    private static final String[] FEMALE_GIVEN = {"Anh", "Chi", "Dung", "Giang", "Hà", "Hạnh", "Hương", "Lan", "Linh",
            "Loan", "Mai", "Ngân", "Nhung", "Oanh", "Phương", "Quỳnh", "Thảo", "Trang", "Uyên", "Vy", "Yến", "Hoa"};

    @Value("${app.seed.sample-residents:true}")
    private boolean enabled;

    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        allowEmptyEmail();
        if (!enabled) return;
        try {
            seed();
        } catch (RuntimeException e) {
            log.warn("Không tạo được cư dân mẫu: {}", e.getMessage());
        }
    }

    /** Bảng cũ tạo email NOT NULL; ddl-auto=update không tự bỏ ràng buộc nên bỏ bằng tay (bỏ qua nếu đã bỏ). */
    private void allowEmptyEmail() {
        try {
            jdbcTemplate.execute("ALTER TABLE residents ALTER COLUMN email DROP NOT NULL");
        } catch (RuntimeException e) {
            log.debug("Bỏ qua sửa cột email: {}", e.getMessage());
        }
    }

    public void seed() {
        if (residentRepository.existsBySampleDataTrue()) return;

        List<Apartment> apartments = new ArrayList<>(apartmentRepository.findAll());
        if (apartments.isEmpty()) return;
        apartments.sort(Comparator.comparing(Apartment::getApartmentNumber));

        int target = (apartments.size() + 2) / 3; // làm tròn lên
        List<Apartment> vacant = new ArrayList<>();
        int occupied = 0;
        for (Apartment a : apartments) {
            if (a.getResidentIds() != null && !a.getResidentIds().isEmpty()) occupied++;
            else vacant.add(a);
        }
        int need = Math.min(target - occupied, vacant.size());
        if (need <= 0) return;

        Random random = new Random(2026L); // cố định để lần nào tạo cũng ra cùng dữ liệu
        LocalDate today = LocalDate.now(VN);
        int created = 0;
        // Chọn các căn trải đều theo tầng thay vì dồn vào vài tầng đầu
        for (int k = 0; k < need; k++) {
            Apartment apartment = vacant.get((int) ((long) k * vacant.size() / need));
            List<Resident> household = household(random, today, apartment.getApartmentNumber());
            household = residentRepository.saveAll(household);

            Set<Long> ids = apartment.getResidentIds() == null ? new HashSet<>() : new HashSet<>(apartment.getResidentIds());
            household.forEach(r -> ids.add(r.getId()));
            apartment.setResidentIds(ids);
            apartment.setStatus(household.get(0).getStatus() == ResidentStatus.TAMTRU ? ApartmentStatus.RENT : ApartmentStatus.OCCUPIED);
            apartmentRepository.save(apartment);
            created += household.size();
        }
        log.info("Đã tạo {} cư dân mẫu cho {} căn hộ (mục tiêu {}/{} căn có người ở)", created, need, target, apartments.size());
    }

    /** Một hộ 1–4 người: chủ hộ, có thể có vợ/chồng và con; cả hộ cùng trạng thái, thỉnh thoảng một người tạm vắng. */
    private List<Resident> household(Random random, LocalDate today, String apartmentNumber) {
        int roll = random.nextInt(100);
        int size = roll < 15 ? 1 : roll < 40 ? 2 : roll < 75 ? 3 : 4;
        ResidentStatus householdStatus = random.nextInt(100) < 88 ? ResidentStatus.THUONGTRU : ResidentStatus.TAMTRU;
        String familyName = SURNAMES[random.nextInt(SURNAMES.length)];

        List<Resident> people = new ArrayList<>();
        boolean headMale = random.nextBoolean();
        LocalDate headDob = randomDate(random, today.getYear() - 70, today.getYear() - 25);
        people.add(person(random, familyName, headMale, headDob, householdStatus, apartmentNumber, today));

        if (size >= 2) {
            String spouseFamily = SURNAMES[random.nextInt(SURNAMES.length)];
            LocalDate spouseDob = headDob.plusYears(random.nextInt(7) - 3).plusDays(random.nextInt(300));
            if (spouseDob.isAfter(today.minusYears(20))) spouseDob = today.minusYears(20);
            people.add(person(random, spouseFamily, !headMale, spouseDob, householdStatus, apartmentNumber, today));
        }
        for (int i = 2; i < size; i++) {
            int fromYear = Math.max(headDob.getYear() + 22, today.getYear() - 30);
            int toYear = Math.max(fromYear, today.getYear() - 1);
            LocalDate childDob = randomDate(random, fromYear, toYear);
            people.add(person(random, familyName, random.nextBoolean(), childDob, householdStatus, apartmentNumber, today));
        }
        // Khoảng 1/10 hộ có một người tạm vắng (đi học, đi làm xa)
        if (people.size() >= 2 && random.nextInt(10) == 0) {
            people.get(people.size() - 1).setStatus(ResidentStatus.TAMVANG);
        }
        return people;
    }

    private Resident person(Random random, String familyName, boolean male, LocalDate dob, ResidentStatus status,
                            String apartmentNumber, LocalDate today) {
        String middle = male ? MALE_MIDDLE[random.nextInt(MALE_MIDDLE.length)] : FEMALE_MIDDLE[random.nextInt(FEMALE_MIDDLE.length)];
        String given = male ? MALE_GIVEN[random.nextInt(MALE_GIVEN.length)] : FEMALE_GIVEN[random.nextInt(FEMALE_GIVEN.length)];
        Resident r = new Resident();
        r.setFullName(familyName + " " + middle + " " + given);
        r.setGender(male ? "Nam" : "Nữ");
        r.setDateOfBirth(dob);
        r.setAge((long) Period.between(dob, today).getYears());
        r.setStatus(status);
        r.setApartmentNumbers(new HashSet<>(Set.of(apartmentNumber)));
        r.setSampleData(true);
        return r;
    }

    private static LocalDate randomDate(Random random, int fromYear, int toYear) {
        int year = fromYear + random.nextInt(Math.max(1, toYear - fromYear + 1));
        return LocalDate.of(year, 1, 1).plusDays(random.nextInt(365));
    }
}
