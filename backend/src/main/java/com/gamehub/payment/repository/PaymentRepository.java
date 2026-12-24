package com.gamehub.payment.repository;

import com.gamehub.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByProviderTransactionCode(String providerTransactionCode);
    Optional<Payment> findTopByOrderIdOrderByCreatedAtDesc(Long orderId);
}
