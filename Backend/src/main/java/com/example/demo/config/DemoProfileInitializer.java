package com.example.demo.config;

import com.example.demo.entity.Resident;
import com.example.demo.entity.User;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.util.AppClock;
import com.example.demo.util.ResidentProfile;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.MonthDay;
import java.util.List;

/**
 * Bổ sung ngày sinh, giới tính còn thiếu cho các tài khoản MẪU ghi trong README.
 * Ngày sinh được chọn sao cho tuổi đang lưu không đổi. Chỉ điền ô đang trống và chỉ khi
 * họ tên vẫn là họ tên mẫu, nên không bao giờ đặt dữ liệu giả vào hồ sơ người thật.
 */
@Component
@Order(4)
public class DemoProfileInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoProfileInitializer.class);

    private record DemoProfile(String username, String fullName, String gender, MonthDay birthday) {
    }

    private static final List<DemoProfile> PROFILES = List.of(
            new DemoProfile("ketoan", "Lương Thị Hồng Nhung", "Nữ", MonthDay.of(3, 12)),
            new DemoProfile("cudan01", "Trần Quốc Bảo", "Nam", MonthDay.of(5, 20)),
            new DemoProfile("cudan02", "Lê Thị Thu Hằng", "Nữ", MonthDay.of(9, 8)),
            new DemoProfile("cudan03", "Phạm Minh Tuấn", "Nam", MonthDay.of(1, 25)),
            new DemoProfile("cudan04", "Đỗ Ngọc Ánh", "Nữ", MonthDay.of(7, 14)),
            new DemoProfile("cudan05", "Vũ Đức Thắng", "Nam", MonthDay.of(11, 3)),
            new DemoProfile("cudan06", "Hoàng Thị Mai Lan", "Nữ", MonthDay.of(4, 30)),
            new DemoProfile("cudan07", "Bùi Văn Hùng", "Nam", MonthDay.of(8, 19)),
            new DemoProfile("cudan08", "Ngô Thanh Hương", "Nữ", MonthDay.of(10, 6)),
            new DemoProfile("cudan09", "Đặng Quang Huy", "Nam", MonthDay.of(2, 17)),
            new DemoProfile("cudan10", "Phan Thị Kim Oanh", "Nữ", MonthDay.of(6, 22)),
            new DemoProfile("cudan11", "Trịnh Văn Long", "Nam", MonthDay.of(3, 28)),
            new DemoProfile("cudan12", "Lý Hoàng Nam", "Nam", MonthDay.of(12, 5)),
            new DemoProfile("cudan13", "Mai Thị Thanh Tâm", "Nữ", MonthDay.of(5, 11)),
            new DemoProfile("cudan14", "Cao Văn Phúc", "Nam", MonthDay.of(9, 27))
    );

    @Value("${app.seed.sample-residents:true}")
    private boolean enabled;

    @Autowired private UserRepository userRepository;
    @Autowired private ResidentRepository residentRepository;

    @Override
    public void run(String... args) {
        if (!enabled) return;
        try {
            int updated = fillMissing();
            if (updated > 0) log.info("Đã bổ sung ngày sinh, giới tính cho {} tài khoản mẫu", updated);
        } catch (RuntimeException e) {
            log.warn("Không bổ sung được hồ sơ tài khoản mẫu: {}", e.getMessage());
        }
    }

    public int fillMissing() {
        int updated = 0;
        for (DemoProfile profile : PROFILES) {
            User user = userRepository.findByName(profile.username());
            Resident resident = user == null || user.getResidentId() == null ? null
                    : residentRepository.findById(user.getResidentId()).orElse(null);
            if (resident == null || !profile.fullName().equals(resident.getFullName())) continue;

            boolean changed = false;
            if (resident.getDateOfBirth() == null && resident.getAge() != null) {
                ResidentProfile.applyBirthDate(resident, birthDateForAge(resident.getAge(), profile.birthday()));
                changed = true;
            }
            if (resident.getGender() == null || resident.getGender().isBlank()) {
                resident.setGender(profile.gender());
                changed = true;
            }
            if (changed) {
                residentRepository.save(resident);
                updated++;
            }
        }
        return updated;
    }

    /** Ngày sinh rơi vào `birthday` sao cho tính đến hôm nay vừa tròn `age` tuổi. */
    static LocalDate birthDateForAge(long age, MonthDay birthday) {
        LocalDate today = AppClock.today();
        LocalDate lastBirthday = birthday.atYear(today.getYear());
        if (lastBirthday.isAfter(today)) lastBirthday = lastBirthday.minusYears(1);
        return lastBirthday.minusYears(age);
    }
}
