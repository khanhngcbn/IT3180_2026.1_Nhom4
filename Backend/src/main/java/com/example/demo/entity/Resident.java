package com.example.demo.entity;

import com.example.demo.enums.ResidentStatus;
import jakarta.persistence.*;
import com.example.demo.enums.Role;
import lombok.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "residents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
public class Resident {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    // Có thể để trống: người trong hộ (trẻ em, người cao tuổi) không nhất thiết có email hay tài khoản
    @Column(unique = true)
    private String email;
    private String phone;
    private Long age;

    /** Ngày sinh; với hồ sơ cũ chỉ có tuổi thì để trống. */
    private LocalDate dateOfBirth;
    private String gender;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "resident_apartment_numbers", joinColumns = @JoinColumn(name = "resident_id"))
    @Column(name = "apartment_number")
    private Set<String> apartmentNumbers = Set.of();

    @Enumerated(EnumType.STRING)
    private Role role = Role.RESIDENT;

    @Enumerated(EnumType.STRING)
    private ResidentStatus status;

    /** Đánh dấu hồ sơ do hệ thống tạo làm dữ liệu mẫu (ResidentSampleDataInitializer). */
    private Boolean sampleData = false;

    /*
    @ManyToOne
    @JoinColumn(name = "apartment_id")
    private Apartment apartment;
    */
}

