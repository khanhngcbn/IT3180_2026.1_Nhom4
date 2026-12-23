package com.example.demo.controller;

import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ResidentRepository;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** File Excel danh sách căn hộ ghi họ tên cư dân, không ghi mã số dạng [17]. */
@SpringBootTest
@AutoConfigureMockMvc
class ApartmentExportTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ResidentRepository residentRepository;

    @Test
    void residentColumnShowsNamesNotIds() throws Exception {
        String token = "Bearer " + mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"admin\",\"password\":\"1234567890\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString().trim();

        Apartment a0012 = apartmentRepository.findByApartmentNumber("A0012");
        List<String> expectedNames = new ArrayList<>();
        for (Resident r : residentRepository.findAllById(a0012.getResidentIds())) {
            expectedNames.add(r.getFullName());
        }
        assertThat(expectedNames).isNotEmpty();

        byte[] xlsx = mockMvc.perform(get("/api/export/apartments").header("Authorization", token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();

        DataFormatter fmt = new DataFormatter();
        String a0012Residents = null;
        try (Workbook wb = new XSSFWorkbook(new ByteArrayInputStream(xlsx))) {
            Sheet sheet = wb.getSheetAt(0);
            for (Row row : sheet) {
                String number = fmt.formatCellValue(row.getCell(1));
                String residents = fmt.formatCellValue(row.getCell(7));
                assertThat(residents).doesNotMatch(".*\\[\\d+.*\\].*");
                if ("A0012".equals(number)) {
                    a0012Residents = residents;
                }
            }
        }
        assertThat(a0012Residents).isNotNull();
        for (String name : expectedNames) {
            assertThat(a0012Residents).contains(name);
        }
    }
}
