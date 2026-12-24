package com.gamehub.wallet.dto;

import com.gamehub.wallet.entity.WalletTransaction;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WalletTransactionResponse(
        Long walletTransactionId,
        String transactionType,
        String direction,
        BigDecimal amount,
        BigDecimal balanceAfter,
        String transactionStatus,
        String description,
        LocalDateTime createdAt
) {
    public static WalletTransactionResponse from(WalletTransaction tx) {
        return new WalletTransactionResponse(
                tx.getWalletTransactionId(),
                tx.getTransactionType(),
                tx.getDirection(),
                tx.getAmount(),
                tx.getBalanceAfter(),
                tx.getTransactionStatus(),
                tx.getDescription(),
                tx.getCreatedAt()
        );
    }
}
