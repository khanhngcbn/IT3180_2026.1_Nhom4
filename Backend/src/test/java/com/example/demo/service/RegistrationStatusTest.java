package com.example.demo.service;

import com.example.demo.dto.UserDTO;
import com.example.demo.enums.ResidentStatus;
import com.example.demo.repository.ResidentRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

/** Tài khoản cư dân tự đăng ký phải có trạng thái cư trú. */
@SpringBootTest
class RegistrationStatusTest {

    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserService userService;
    @Autowired private ResidentRepository residentRepository;

    private ResidentStatus register(String name, String extraJson) throws Exception {
        String email = name + "@example.com";
        UserDTO dto = objectMapper.readValue("{\"name\":\"" + name + "\",\"password\":\"Cutru@1357\","
                + "\"fullName\":\"Cư Dân Mới\",\"email\":\"" + email + "\",\"phone\":\"0912345678\",\"dateOfBirth\":\"1996-05-20\",\"gender\":\"female\","
                + "\"apartmentNumbers\":[]" + extraJson + "}", UserDTO.class);
        userService.registerResident(dto);
        return residentRepository.findFirstByEmailIgnoreCase(email).getStatus();
    }

    @Test
    void keepsTheStatusChosenOnTheSignUpForm() throws Exception {
        assertThat(register("cutru01", ",\"status\":\"TAMTRU\"")).isEqualTo(ResidentStatus.TAMTRU);
    }

    @Test
    void defaultsToPermanentResidentWhenMissing() throws Exception {
        assertThat(register("cutru02", "")).isEqualTo(ResidentStatus.THUONGTRU);
    }
}
