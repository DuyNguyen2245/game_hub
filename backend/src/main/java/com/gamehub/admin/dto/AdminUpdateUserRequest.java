package com.gamehub.admin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AdminUpdateUserRequest(
        @NotBlank(message = "Họ và tên không được để trống.")
        @Size(max = 120, message = "Họ và tên tối đa 120 ký tự.")
        String fullName,

        @NotBlank(message = "Email không được để trống.")
        @Email(message = "Email không đúng định dạng.")
        @Size(max = 190, message = "Email tối đa 190 ký tự.")
        String email,

        @Size(max = 25, message = "Số điện thoại tối đa 25 ký tự.")
        String phone,

        @Size(max = 500, message = "URL ảnh đại diện tối đa 500 ký tự.")
        String avatarUrl,

        @Size(max = 64, message = "Mật khẩu mới tối đa 64 ký tự.")
        String newPassword,

        String userStatus,

        List<String> roles
) {}
