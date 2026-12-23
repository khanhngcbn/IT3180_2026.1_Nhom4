package com.example.demo.dto;

import com.example.demo.util.ResidentProfile;
import java.time.LocalDate;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.AssertTrue;
import com.example.demo.enums.ResidentStatus;
import com.example.demo.validation.ApartmentsExists;
import com.example.demo.validation.UniqueEmail;
import com.example.demo.validation.UniqueName;
import com.example.demo.validation.ValidPassword;
import jakarta.validation.constraints.*;
import lombok.*;

import java.util.Set;


@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
public class UserDTO {
    @NotBlank(message = "Name is required")
    @UniqueName(message = "Name already exists")
    private String name;

    @Size(min = 8, message = "Password must be at least 8 characters")
    @ValidPassword
    private String password;

    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotNull(message = "Vui lòng nhập ngày sinh")
    private LocalDate dateOfBirth;

    @NotBlank(message = "Vui lòng chọn giới tính")
    private String gender;

    @NotBlank(message = "Phone is required")
    @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits")
    private String phone;

    @NotBlank(message = "Email is required")
    @Email(message = "Email should be valid")
    @UniqueEmail(message = "Email already exists")
    private String email;

    @NotEmpty(message = "Vui lòng chọn căn hộ bạn đang ở")
    @ApartmentsExists(message = "Apartment không tồn tại trong hệ thống")
    private Set<String> apartmentNumbers;

    /** Trạng thái cư trú cư dân tự khai khi đăng ký; bỏ trống thì tính là thường trú. */
    private ResidentStatus status;

    /** Bỏ trống đã có @NotNull báo riêng, ở đây chỉ kiểm tra khoảng hợp lệ. */
    @JsonIgnore
    @AssertTrue(message = "Ngày sinh không hợp lệ")
    public boolean isBirthDateInRange() {
        return dateOfBirth == null || ResidentProfile.isValidBirthDate(dateOfBirth);
    }
}