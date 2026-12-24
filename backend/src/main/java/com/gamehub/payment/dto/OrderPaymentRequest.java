package com.gamehub.payment.dto;

import jakarta.validation.constraints.NotNull;

public record OrderPaymentRequest(
        @NotNull(message = "ID đơn hàng không được để trống")
        Long orderId
) {}
