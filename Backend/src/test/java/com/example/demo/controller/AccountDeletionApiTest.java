package com.example.demo.controller;

import com.example.demo.entity.Complaint;
import com.example.demo.entity.ManualNotification;
import com.example.demo.entity.Notification;
import com.example.demo.entity.Resident;
import com.example.demo.entity.User;
import com.example.demo.enums.ComplaintStatus;
import com.example.demo.repository.ApartmentRepository;
import com.example.demo.repository.ComplaintRepository;
import com.example.demo.repository.ManualNotificationRepository;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.repository.ResidentRepository;
import com.example.demo.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Xóa tài khoản: xóa trọn cả hồ sơ và thông báo, hoặc không xóa gì. */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:accountdeletion;MODE=PostgreSQL")
class AccountDeletionApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private ManualNotificationRepository manualNotificationRepository;
    @Autowired private ComplaintRepository complaintRepository;

    private String admin;

    @BeforeEach
    void signIn() throws Exception {
        admin = "Bearer " + mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"admin\",\"password\":\"1234567890\"}"))
                .andReturn().getResponse().getContentAsString().trim();
    }

    private MockHttpServletResponse call(String path, String body) throws Exception {
        return mockMvc.perform(post("/api/admin/users/" + path).header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse();
    }

    private Resident residentOf(User user) {
        return residentRepository.findById(user.getResidentId()).orElseThrow();
    }

    private void notify(Resident resident) {
        Notification n = new Notification();
        n.setResident(resident);
        n.setMessage("Khoản thu mới");
        n.setCreatedAt(LocalDateTime.now());
        notificationRepository.save(n);
        ManualNotification manual = new ManualNotification();
        manual.setResidents(new ArrayList<>(List.of(resident)));
        manual.setMessage("Thông báo chung");
        manual.setCreatedAt(LocalDateTime.now());
        manualNotificationRepository.save(manual);
    }

    private void complain(Resident resident) {
        Complaint c = new Complaint();
        c.setTitle("Hỏng đèn");
        c.setContent("Đèn hành lang không sáng");
        c.setType("Technical");
        c.setCreatedAt(LocalDateTime.now());
        c.setResident(resident);
        c.setStatus(ComplaintStatus.PENDING);
        complaintRepository.save(c);
    }

    private void assertGone(User user) {
        assertThat(userRepository.existsById(user.getId())).isFalse();
        assertThat(residentRepository.existsById(user.getResidentId())).isFalse();
        assertThat(apartmentRepository.findAll())
                .noneMatch(a -> a.getResidentIds() != null && a.getResidentIds().contains(user.getResidentId()));
    }

    @Test
    void accountWithNotificationsIsDeletedCompletely() throws Exception {
        User user = userRepository.findByName("cudan02");
        notify(residentOf(user));

        assertThat(call("delete/" + user.getId(), "").getStatus()).isEqualTo(200);
        assertGone(user);
        assertThat(manualNotificationRepository.findAll())
                .noneMatch(n -> n.getResidents().stream().anyMatch(r -> r.getId().equals(user.getResidentId())));
    }

    @Test
    void accountWithComplaintsIsKeptWithAReason() throws Exception {
        User user = userRepository.findByName("cudan01");
        complain(residentOf(user));

        MockHttpServletResponse response = call("delete/" + user.getId(), "");
        assertThat(response.getStatus()).isEqualTo(409);
        assertThat(response.getContentAsString(StandardCharsets.UTF_8)).contains("đã gửi phản ánh");
        assertThat(userRepository.existsById(user.getId())).isTrue();
        assertThat(residentOf(user).getApartmentNumbers()).isNotEmpty();
    }

    @Test
    void batchDeletesWhatItCanAndReportsTheRest() throws Exception {
        User deletable = userRepository.findByName("cudan02");
        User complained = userRepository.findByName("cudan01");
        User superAdmin = userRepository.findByName("admin");
        notify(residentOf(deletable));
        complain(residentOf(complained));

        MockHttpServletResponse response = call("batch/delete", "{\"ids\":[" + deletable.getId() + ","
                + complained.getId() + "," + superAdmin.getId() + "]}");
        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(response.getContentAsString()).contains("\"deletedCount\":1",
                "\"failedIds\":[" + complained.getId() + "," + superAdmin.getId() + "]");
        assertGone(deletable);
        assertThat(userRepository.existsById(complained.getId())).isTrue();
    }

    /** Mã tài khoản và mã cư dân lệch nhau thì thông báo vẫn phải tới đúng người được chọn. */
    @Test
    void notificationReachesTheChosenAccountWhenIdsDiffer() throws Exception {
        User user = userRepository.findByName("cudan01");
        Resident profile = new Resident();
        profile.setFullName("Trần Quốc Bảo");
        profile = residentRepository.save(profile);
        user.setResidentId(profile.getId());
        userRepository.save(user);
        assertThat(user.getId()).isNotEqualTo(profile.getId());

        MockHttpServletResponse sent = mockMvc.perform(post("/api/admin/send-noti").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"userIds\":[" + user.getId() + "],\"message\":\"Họp tổ dân phố\"}")).andReturn().getResponse();
        assertThat(sent.getStatus()).isEqualTo(200);
        assertThat(notificationRepository.findByResidentAndReadFalse(profile))
                .extracting(Notification::getMessage).containsExactly("Họp tổ dân phố");
        assertThat(notificationRepository.findAll()).filteredOn(n -> "Họp tổ dân phố".equals(n.getMessage())).hasSize(1);

        MockHttpServletResponse tooLong = mockMvc.perform(post("/api/admin/send-noti").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"userIds\":[" + user.getId() + "],\"message\":\"" + "a".repeat(256) + "\"}")).andReturn().getResponse();
        assertThat(tooLong.getStatus()).isEqualTo(400);
    }
}
