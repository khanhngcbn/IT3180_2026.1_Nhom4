package com.example.demo.util;

import com.example.demo.entity.Resident;

import java.time.LocalDate;
import java.time.Period;

/** Quy tắc chung cho ngày sinh và giới tính trong hồ sơ cư dân. */
public final class ResidentProfile {

    private ResidentProfile() {
    }

    /** Ngày sinh hợp lệ: không ở tương lai và không quá 120 năm trước. */
    public static boolean isValidBirthDate(LocalDate dateOfBirth) {
        LocalDate today = AppClock.today();
        return dateOfBirth != null && !dateOfBirth.isAfter(today) && !dateOfBirth.isBefore(today.minusYears(120));
    }

    /** Lưu ngày sinh và tính lại tuổi theo ngày sinh; bỏ trống thì giữ nguyên hồ sơ. */
    public static void applyBirthDate(Resident resident, LocalDate dateOfBirth) {
        if (dateOfBirth == null) return;
        resident.setDateOfBirth(dateOfBirth);
        resident.setAge((long) Period.between(dateOfBirth, AppClock.today()).getYears());
    }

    /** Lưu giới tính; bỏ trống thì giữ nguyên hồ sơ. */
    public static void applyGender(Resident resident, String gender) {
        String value = normalizeGender(gender);
        if (value != null) resident.setGender(value);
    }

    /** Form cũ gửi male/female, hồ sơ lưu thống nhất là Nam/Nữ. */
    public static String normalizeGender(String gender) {
        if (gender == null || gender.isBlank()) return null;
        String value = gender.trim();
        if (value.equalsIgnoreCase("male")) return "Nam";
        if (value.equalsIgnoreCase("female")) return "Nữ";
        return value;
    }
}
