package com.gamehub.wallet.repository;

import com.gamehub.wallet.entity.WalletTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WalletTransactionRepository extends JpaRepository<WalletTransaction, Long> {
    Page<WalletTransaction> findByWallet_WalletIdOrderByCreatedAtDesc(Long walletId, Pageable pageable);
    boolean existsByIdempotencyKey(String idempotencyKey);
    Optional<WalletTransaction> findTopByTransactionStatusAndDescriptionContainingIgnoreCaseOrderByCreatedAtDesc(
            String transactionStatus, String keyword);
}
