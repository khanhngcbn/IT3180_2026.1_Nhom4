package com.example.demo.controller;

import com.example.demo.config.DemoProfileInitializer;
import com.example.demo.dto.UserDTO;
import com.example.demo.entity.Complaint;
import com.example.demo.entity.Resident;
import com.example.demo.enums.ComplaintStatus;
import com.example.demo.repository.ComplaintRepository;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.UserService;
import com.example.demo.util.AppClock;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Ngày sinh, giới tính khi đăng ký; bổ sung hồ sơ tài khoản mẫu; quyền xóa phản ánh. */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:residentprofile;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class ResidentProfileApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserService userService;
    @Autowired private UserRepository userRepository;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private ComplaintRepository complaintRepository;
    @Autowired private DemoProfileInitializer demoProfiles;

    private MockHttpServletResponse register(String name, String extra) throws Exception {
        return mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\",\"password\":\"Cutru@1357\",\"fullName\":\"Cư Dân Mới\","
                        + "\"email\":\"" + name + "@example.com\",\"phone\":\"0912345678\","
                        + "\"apartmentNumbers\":[\"A0030\"]" + extra + "}")).andReturn().getResponse();
    }

    private String token(String name, String password) throws Exception {
        return "Bearer " + mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\",\"password\":\"" + password + "\"}"))
                .andReturn().getResponse().getContentAsString().trim();
    }

    private Resident residentOf(String username) {
        return residentRepository.findById(userRepository.findByName(username).getResidentId()).orElseThrow();
    }

    @Test
    void signUpNeedsAValidBirthDateAndGender() throws Exception {
        assertThat(register("ngaysinh1", ",\"dateOfBirth\":\"1996-05-20\",\"gender\":\"Nam\"").getStatus()).isEqualTo(200);

        MockHttpServletResponse missing = register("ngaysinh2", ",\"age\":30");
        assertThat(missing.getStatus()).isEqualTo(400);
        assertThat(missing.getContentAsString(StandardCharsets.UTF_8)).contains("Vui lòng nhập ngày sinh", "Vui lòng chọn giới tính");

        MockHttpServletResponse future = register("ngaysinh3",
                ",\"dateOfBirth\":\"" + AppClock.today().plusDays(1) + "\",\"gender\":\"Nam\"");
        assertThat(future.getStatus()).isEqualTo(400);
        assertThat(future.getContentAsString(StandardCharsets.UTF_8)).contains("Ngày sinh không hợp lệ");
    }

    @Test
    void registrationStoresBirthDateGenderAndMatchingAge() {
        LocalDate dob = LocalDate.of(1996, 5, 20);
        UserDTO dto = new UserDTO();
        dto.setName("luungaysinh");
        dto.setPassword("Cutru@1357");
        dto.setFullName("Cư Dân Mới");
        dto.setEmail("luungaysinh@example.com");
        dto.setPhone("0912345678");
        dto.setDateOfBirth(dob);
        dto.setGender("female");
        dto.setApartmentNumbers(Set.of());
        userService.registerResident(dto);

        Resident saved = residentOf("luungaysinh");
        assertThat(saved.getDateOfBirth()).isEqualTo(dob);
        assertThat(saved.getGender()).isEqualTo("Nữ");
        assertThat(saved.getAge()).isEqualTo(Period.between(dob, AppClock.today()).getYears());
    }

    @Test
    void demoProfilesAreFilledWithoutChangingAgeOrTouchingRealPeople() {
        Resident demo = residentOf("cudan01");
        demo.setDateOfBirth(null);
        demo.setGender(null);
        demo.setAge(52L);
        residentRepository.save(demo);
        // Cùng tên đăng nhập mẫu nhưng đã đổi thành người khác: không được điền
        Resident renamed = residentOf("cudan02");
        renamed.setFullName("Người Thật");
        renamed.setDateOfBirth(null);
        renamed.setGender(null);
        residentRepository.save(renamed);

        assertThat(demoProfiles.fillMissing()).isEqualTo(1);

        Resident filled = residentOf("cudan01");
        assertThat(Period.between(filled.getDateOfBirth(), AppClock.today()).getYears()).isEqualTo(52);
        assertThat(filled.getAge()).isEqualTo(52L);
        assertThat(filled.getGender()).isEqualTo("Nam");
        assertThat(residentOf("cudan02").getDateOfBirth()).isNull();
        assertThat(demoProfiles.fillMissing()).isZero();
    }

    @Test
    void adminDeletesFinishedComplaintsButResidentsOnlyPendingOnes() throws Exception {
        String admin = token("admin", "1234567890");
        String owner = token("cudan01", "Cudan@123");

        long resolved = complaint(ComplaintStatus.RESOLVED);
        assertThat(delete(resolved, owner)).isEqualTo(409);
        assertThat(delete(resolved, admin)).isEqualTo(200);
        assertThat(complaintRepository.existsById(resolved)).isFalse();

        long inProgress = complaint(ComplaintStatus.IN_PROGRESS);
        assertThat(delete(inProgress, admin)).isEqualTo(409);
        assertThat(delete(complaint(ComplaintStatus.PENDING), owner)).isEqualTo(200);
    }

    private int delete(long id, String token) throws Exception {
        return mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .delete("/api/complaints/delete/" + id).header("Authorization", token)).andReturn().getResponse().getStatus();
    }

    private long complaint(ComplaintStatus status) {
        Complaint c = new Complaint();
        c.setTitle("test");
        c.setContent("testing content");
        c.setType("Technical");
        c.setCreatedAt(LocalDateTime.now());
        c.setResident(residentOf("cudan01"));
        c.setStatus(status);
        return complaintRepository.save(c).getId();
    }
}
