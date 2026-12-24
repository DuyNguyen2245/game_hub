package com.gamehub.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record AdminCreateUserRequest(
        @NotBlank(message = "Họ và tên không được để trống.")
        @Size(max = 120, message = "Họ và tên tối đa 120 ký tự.")
        String fullName,

        @NotBlank(message = "Email không được để trống.")
        @Email(message = "Email không đúng định dạng.")
        @Size(max = 190, message = "Email tối đa 190 ký tự.")
        String email,

        @NotBlank(message = "Mật khẩu không được để trống.")
        @Size(min = 6, max = 64, message = "Mật khẩu phải từ 6 đến 64 ký tự.")
        String password,

        @Size(max = 25, message = "Số điện thoại tối đa 25 ký tự.")
        String phone,

        String userStatus,

        List<String> roles,

        @DecimalMin(value = "0.0", inclusive = true, message = "Số dư ban đầu không được âm.")
        BigDecimal initialBalance
) {}
