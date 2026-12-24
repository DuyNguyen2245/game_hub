package com.gamehub.wallet.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WalletResponse(
        Long walletId,
        Long userId,
        BigDecimal balance,
        LocalDateTime updatedAt
) {}
