package com.example.demo.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Bật các tác vụ định kỳ (@Scheduled). Đặt APP_SCHEDULING_ENABLED=false khi chạy trên máy cá nhân
 * nhưng dùng chung database với bản chạy thật, để thông báo nhắc hạn không bị gửi hai lần.
 */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "app.scheduling.enabled", havingValue = "true", matchIfMissing = true)
public class SchedulingConfig {
}
