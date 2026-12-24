package com.gamehub.payment.dto;

import java.math.BigDecimal;

/**
 * Payload chuẩn do SePay Webhook gửi về khi có biến động số dư tài khoản BIDV.
 */
public record SePayWebhookRequest(
        Long id,
        String gateway,
        String transactionDate,
        String accountNumber,
        String code,
        String content,
        String transferType,
        BigDecimal transferAmount,
        BigDecimal accumulated,
        String subAccount,
        String referenceCode,
        String description
) {}
