package com.gamehub.admin.dto;

import com.gamehub.user.entity.Role;
import com.gamehub.user.entity.User;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record UserResponse(
        Long userId,
        String fullName,
        String email,
        String phone,
        String avatarUrl,
        String userStatus,
        List<String> roles,
        BigDecimal walletBalance,
        LocalDateTime createdAt
) {
    public static UserResponse from(User user) {
        return from(user, BigDecimal.ZERO);
    }

    public static UserResponse from(User user, BigDecimal walletBalance) {
        return new UserResponse(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAvatarUrl(),
                user.getUserStatus().name(),
                user.getRoles().stream().map(Role::getRoleCode).sorted().toList(),
                walletBalance != null ? walletBalance : BigDecimal.ZERO,
                user.getCreatedAt()
        );
    }
}
