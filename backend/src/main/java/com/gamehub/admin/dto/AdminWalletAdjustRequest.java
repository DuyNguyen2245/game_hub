package com.gamehub.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record AdminWalletAdjustRequest(
        @NotBlank(message = "Loại thao tác không được để trống (ADD, SUBTRACT, SET).")
        String mode,

        @NotNull(message = "Số tiền không được để trống.")
        @DecimalMin(value = "0.0", inclusive = true, message = "Số tiền không được âm.")
        BigDecimal amount,

        @Size(max = 400, message = "Ghi chú tối đa 400 ký tự.")
        String note
) {}
