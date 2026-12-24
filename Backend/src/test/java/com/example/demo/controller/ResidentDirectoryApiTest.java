package com.example.demo.controller;

import com.example.demo.config.ResidentSampleDataInitializer;
import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ResidentRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Quản lý cư dân (hồ sơ người ở), cư dân mẫu cho 1/3 số căn hộ và số liệu dashboard. */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:residentdirectory;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class ResidentDirectoryApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper json;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ResidentSampleDataInitializer sampleData;

    private String token;

    private MockHttpServletResponse call(MockHttpServletRequestBuilder request, Object body) throws Exception {
        if (token == null) {
            token = "Bearer " + mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"name\":\"admin\",\"password\":\"1234567890\"}"))
                    .andReturn().getResponse().getContentAsString().trim();
        }
        request.header("Authorization", token);
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mockMvc.perform(request).andReturn().getResponse();
    }

    private JsonNode body(MockHttpServletResponse response) throws Exception {
        return json.readTree(response.getContentAsString(StandardCharsets.UTF_8));
    }

    @Test
    void addEditAndDeleteAResident() throws Exception {
        MockHttpServletResponse created = call(post("/api/admin/residents"), Map.of(
                "fullName", "  Phạm   Thị Lan ", "dateOfBirth", "1990-05-20", "gender", "Nữ",
                "apartmentNumber", "A0040", "status", "TAMTRU"));
        assertThat(created.getStatus()).isEqualTo(201);
        JsonNode view = body(created);
        long id = view.get("id").asLong();
        assertThat(view.get("fullName").asText()).isEqualTo("Phạm Thị Lan");
        assertThat(view.get("apartmentNumber").asText()).isEqualTo("A0040");
        assertThat(apartmentRepository.findByApartmentNumber("A0040").getResidentIds()).contains(id);

        JsonNode list = body(call(get("/api/admin/residents"), null));
        assertThat(list.findValuesAsText("fullName")).contains("Phạm Thị Lan");

        MockHttpServletResponse moved = call(put("/api/admin/residents/" + id), Map.of(
                "fullName", "Phạm Thị Lan", "dateOfBirth", "1990-05-20", "gender", "Nữ",
                "apartmentNumber", "A0041", "status", "THUONGTRU"));
        assertThat(moved.getStatus()).isEqualTo(200);
        assertThat(apartmentRepository.findByApartmentNumber("A0040").getResidentIds()).doesNotContain(id);
        assertThat(apartmentRepository.findByApartmentNumber("A0041").getResidentIds()).contains(id);
        assertThat(residentRepository.findById(id).orElseThrow().getStatus().name()).isEqualTo("THUONGTRU");

        assertThat(call(delete("/api/admin/residents/" + id), null).getStatus()).isEqualTo(200);
        assertThat(residentRepository.findById(id)).isEmpty();
        assertThat(apartmentRepository.findByApartmentNumber("A0041").getResidentIds()).doesNotContain(id);
    }

    @Test
    void editingAResidentWithTwoApartmentsKeepsTheOther() throws Exception {
        Resident two = residentRepository.findAll().stream()
                .filter(r -> r.getApartmentNumbers().equals(java.util.Set.of("A0023", "A0024"))).findFirst().orElseThrow();
        Map<String, String> form = new java.util.HashMap<>(Map.of("fullName", two.getFullName(), "dateOfBirth", "1997-09-08",
                "gender", "Nữ", "apartmentNumber", "A0023", "status", "TAMTRU"));
        assertThat(call(put("/api/admin/residents/" + two.getId()), form).getStatus()).isEqualTo(200);
        assertThat(residentRepository.findById(two.getId()).orElseThrow().getApartmentNumbers())
                .containsExactlyInAnyOrder("A0023", "A0024");

        form.put("apartmentNumber", "A0025");
        assertThat(call(put("/api/admin/residents/" + two.getId()), form).getStatus()).isEqualTo(200);
        assertThat(residentRepository.findById(two.getId()).orElseThrow().getApartmentNumbers())
                .containsExactlyInAnyOrder("A0024", "A0025");
    }

    @Test
    void invalidInputIsRejected() throws Exception {
        String tomorrow = LocalDate.now().plusDays(1).toString();
        MockHttpServletResponse future = call(post("/api/admin/residents"), Map.of(
                "fullName", "Ngô Văn Tú", "dateOfBirth", tomorrow, "apartmentNumber", "A0042", "status", "THUONGTRU"));
        assertThat(future.getStatus()).isEqualTo(400);
        assertThat(body(future).get("message").asText()).contains("Ngày sinh");

        MockHttpServletResponse noApartment = call(post("/api/admin/residents"), Map.of(
                "fullName", "Ngô Văn Tú", "dateOfBirth", "1980-01-01", "apartmentNumber", "Z9999", "status", "THUONGTRU"));
        assertThat(noApartment.getStatus()).isEqualTo(400);
        assertThat(body(noApartment).get("message").asText()).contains("không tồn tại");
    }

    @Test
    void sampleResidentsFillAThirdOfTheApartmentsOnce() throws Exception {
        sampleData.seed();
        List<Apartment> apartments = apartmentRepository.findAll();
        long withResidents = apartments.stream()
                .filter(a -> a.getResidentIds() != null && !a.getResidentIds().isEmpty()).count();
        assertThat(withResidents).isGreaterThanOrEqualTo((apartments.size() + 2) / 3);

        List<Resident> samples = residentRepository.findAll().stream()
                .filter(r -> Boolean.TRUE.equals(r.getSampleData())).toList();
        assertThat(samples).isNotEmpty().allSatisfy(r -> {
            assertThat(r.getFullName()).isNotBlank();
            assertThat(r.getDateOfBirth()).isBeforeOrEqualTo(LocalDate.now());
            assertThat(r.getApartmentNumbers()).hasSize(1);
            assertThat(r.getStatus()).isNotNull();
            assertThat(r.getEmail()).isNull();
        });

        long before = residentRepository.count();
        sampleData.seed();
        assertThat(residentRepository.count()).isEqualTo(before);

        JsonNode dashboard = body(call(get("/api/admin/dashboard"), null));
        assertThat(dashboard.at("/apartments/total").asInt()).isEqualTo(apartments.size());
        assertThat(dashboard.at("/residents/total").asInt()).isGreaterThanOrEqualTo(samples.size());
        assertThat(dashboard.at("/fees/monthly").size()).isEqualTo(AdminDashboardController.MONTHS);
    }

    private MockHttpServletResponse upload(String path, byte[] content) throws Exception {
        return call(multipart(path).file(new MockMultipartFile("file", "du-lieu.xlsx", null, content)), null);
    }

    private byte[] excel(Object[]... rows) throws Exception {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            for (int i = 0; i < rows.length; i++) {
                Row row = sheet.createRow(i);
                for (int j = 0; j < rows[i].length; j++) {
                    if (rows[i][j] instanceof Number n) row.createCell(j).setCellValue(n.doubleValue());
                    else row.createCell(j).setCellValue((String) rows[i][j]);
                }
            }
            workbook.write(out);
            return out.toByteArray();
        }
    }

    /** Hai file mẫu tải từ giao diện phải nhập được: căn hộ trước, cư dân sau. */
    @Test
    void importsTheTwoTemplates() throws Exception {
        Path templates = Path.of("../Frontend/public/templates");
        byte[] apartments = Files.readAllBytes(templates.resolve("mau-nhap-can-ho.xlsx"));
        byte[] residents = Files.readAllBytes(templates.resolve("mau-nhap-cu-dan.xlsx"));

        MockHttpServletResponse tooEarly = upload("/api/admin/residents/import", residents);
        assertThat(tooEarly.getStatus()).isEqualTo(400);
        assertThat(body(tooEarly).get("errors").get(0).get("message").asText()).contains("A0051 không tồn tại");

        assertThat(body(upload("/api/admin/apartment-list/import", apartments)).get("imported").asInt()).isEqualTo(5);
        Apartment penthouse = apartmentRepository.findByApartmentNumber("A0055");
        assertThat(penthouse.getType().name()).isEqualTo("PENHOUSE");
        assertThat(penthouse.getArea()).isEqualTo(120);
        assertThat(penthouse.getRoomNumber()).isEqualTo("4");

        assertThat(body(upload("/api/admin/residents/import", residents)).get("imported").asInt()).isEqualTo(7);
        assertThat(apartmentRepository.findByApartmentNumber("A0051").getResidentIds()).hasSize(3);
        Resident first = residentRepository.findByApartmentNumber("A0051").stream()
                .filter(r -> r.getFullName().equals("Nguyễn Văn Hải")).findFirst().orElseThrow();
        assertThat(first.getDateOfBirth()).isEqualTo(LocalDate.of(1982, 3, 14));

        // Nhập lại cùng file thì báo trùng từng dòng, không tạo thêm
        assertThat(body(upload("/api/admin/apartment-list/import", apartments)).get("errors")).hasSize(5);
        assertThat(body(upload("/api/admin/residents/import", residents)).get("errors")).hasSize(7);
    }

    @Test
    void importSavesNothingWhenAnyRowIsWrong() throws Exception {
        long apartmentsBefore = apartmentRepository.count();
        JsonNode apartments = body(upload("/api/admin/apartment-list/import", excel(
                new Object[]{"DANH SÁCH CĂN HỘ"},
                new Object[]{"Số căn hộ", "Số phòng", "Tầng", "Diện tích (m²)", "Trạng thái"},
                new Object[]{"C0001", 2, 3, 60, "Trống"},
                new Object[]{"C0001", 2.5, 0, -1, "Bỏ hoang"})));
        assertThat(apartments.get("errors")).hasSize(1);
        assertThat(apartments.get("errors").get(0).get("row").asInt()).isEqualTo(4);
        assertThat(apartments.get("errors").get(0).get("message").asText())
                .contains("bị lặp", "số phòng", "tầng", "diện tích", "trạng thái");
        assertThat(apartmentRepository.count()).isEqualTo(apartmentsBefore);

        long residentsBefore = residentRepository.count();
        JsonNode residents = body(upload("/api/admin/residents/import", excel(
                new Object[]{"Họ và tên", "Ngày sinh", "Giới tính", "Căn hộ"},
                new Object[]{"Người Đúng", "20/05/1990", "nữ", "a0045"},
                new Object[]{"Người Sai", "31/02/1990", "?", "Z9999"})));
        assertThat(residents.get("errors")).hasSize(1);
        assertThat(residents.get("errors").get(0).get("message").asText())
                .contains("ngày sinh", "giới tính", "Z9999 không tồn tại");
        assertThat(residentRepository.count()).isEqualTo(residentsBefore);

        MockHttpServletResponse noColumns = upload("/api/admin/residents/import", excel(new Object[]{"Cột lạ"}, new Object[]{"x"}));
        assertThat(noColumns.getStatus()).isEqualTo(400);
        assertThat(body(noColumns).get("message").asText()).contains("thiếu cột");
        assertThat(upload("/api/admin/residents/import", new byte[]{1, 2, 3}).getStatus()).isEqualTo(400);
    }
}
