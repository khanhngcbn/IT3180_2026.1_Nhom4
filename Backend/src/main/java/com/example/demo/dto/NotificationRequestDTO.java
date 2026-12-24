package com.example.demo.dto;

import java.util.List;

public class NotificationRequestDTO {
    /** Mã tài khoản (users.id) của người nhận, không phải mã hồ sơ cư dân. */
    private List<Long> userIds;
    private String message;

    public List<Long> getUserIds() {
        return userIds;
    }

    public void setUserIds(List<Long> userIds) {
        this.userIds = userIds;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
