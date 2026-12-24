package com.gamehub.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record VietQrWebhookRequest(
        @NotBlank(message = "Mã giao dịch ngân hàng không được để trống")
        String transactionCode,

        @NotNull(message = "Số tiền giao dịch không được để trống")
        @DecimalMin(value = "1.0", message = "Số tiền phải lớn hơn 0")
        BigDecimal amount,

        @NotBlank(message = "Nội dung chuyển khoản không được để trống")
        String content,

        Long userId // Tùy chọn khi test nạp ví trực tiếp qua webhook
) {}
