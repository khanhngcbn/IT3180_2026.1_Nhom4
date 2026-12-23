package com.example.demo;

import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableAsync
public class DemoApplication {
	public static void main(String[] args) {
		// Hikari mặc định gửi thêm một lệnh kiểm tra kết nối nếu kết nối nghỉ quá 0,5 giây (thêm một vòng mạng
		// tới database mỗi request). Kết nối đã được ping định kỳ (keepalive-time), nên chỉ kiểm tra khi nghỉ quá 30 giây.
		if (System.getProperty("com.zaxxer.hikari.aliveBypassWindowMs") == null) {
			System.setProperty("com.zaxxer.hikari.aliveBypassWindowMs", "30000");
		}
		SpringApplication.run(DemoApplication.class, args);
	}
}
