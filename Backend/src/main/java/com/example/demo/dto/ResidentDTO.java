package com.example.demo.dto;

import com.example.demo.util.ResidentProfile;
import java.time.LocalDate;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import com.example.demo.enums.ResidentStatus;
import com.example.demo.validation.ApartmentsExists;
import jakarta.validation.constraints.*;
import lombok.*;

import java.util.Set;


@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
public class ResidentDTO {
    private String fullName;
    private LocalDate dateOfBirth;
    private String gender;
    private String phone;

    @Pattern(regexp = "^(ADMIN|USER)$", message = "Role must be ADMIN or USER")
    private String role;

    @ApartmentsExists(message = "Apartment không tồn tại trong hệ thống")
    private Set<String> apartmentNumbers;

    private ResidentStatus status;

    @JsonIgnore
    @AssertTrue(message = "Ngày sinh không hợp lệ")
    public boolean isBirthDateInRange() {
        return dateOfBirth == null || ResidentProfile.isValidBirthDate(dateOfBirth);
    }
}
