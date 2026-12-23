package com.example.demo.controller;

import com.example.demo.config.ResidentSampleDataInitializer;
import com.example.demo.entity.Apartment;
import com.example.demo.entity.Resident;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ResidentRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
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
}
