package com.example.demo;

import com.example.demo.util.AppClock;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
@EnableAsync
public class DemoApplication {
	// Máy chủ (Render, Docker) chạy giờ UTC, chậm 7 tiếng so với Việt Nam. Đặt múi giờ mặc định ở đây
	// để mọi LocalDateTime.now(), LocalDate.now(), giờ chạy tác vụ định kỳ và log đều theo giờ Việt Nam.
	static {
		TimeZone.setDefault(TimeZone.getTimeZone(AppClock.ZONE));
	}

	public static void main(String[] args) {
		// Hikari mặc định gửi thêm một lệnh kiểm tra kết nối nếu kết nối nghỉ quá 0,5 giây (thêm một vòng mạng
		// tới database mỗi request). Kết nối đã được ping định kỳ (keepalive-time), nên chỉ kiểm tra khi nghỉ quá 30 giây.
		if (System.getProperty("com.zaxxer.hikari.aliveBypassWindowMs") == null) {
			System.setProperty("com.zaxxer.hikari.aliveBypassWindowMs", "30000");
		}
		SpringApplication.run(DemoApplication.class, args);
	}
}
