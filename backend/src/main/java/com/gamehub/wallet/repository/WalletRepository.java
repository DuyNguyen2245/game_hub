package com.gamehub.wallet.repository;

import com.gamehub.wallet.entity.Wallet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface WalletRepository extends JpaRepository<Wallet, Long> {
    Optional<Wallet> findByUser_UserId(Long userId);
    Optional<Wallet> findByUser_EmailIgnoreCase(String email);
    List<Wallet> findByUser_UserIdIn(Collection<Long> userIds);
}
