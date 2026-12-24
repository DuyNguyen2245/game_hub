package com.gamehub.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long paymentId,
        Long orderId,
        String paymentPurpose,
        String paymentMethod,
        String paymentStatus,
        BigDecimal amount,
        BigDecimal balance,
        LocalDateTime paidAt
) {}
