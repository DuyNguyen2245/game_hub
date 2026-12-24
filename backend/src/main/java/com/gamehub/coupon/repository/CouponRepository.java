package com.gamehub.coupon.repository;

import com.gamehub.coupon.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CouponRepository extends JpaRepository<Coupon, Long> {
    Optional<Coupon> findByCouponCodeIgnoreCase(String couponCode);
    boolean existsByCouponCodeIgnoreCase(String couponCode);
    boolean existsByCouponCodeIgnoreCaseAndCouponIdNot(String couponCode, Long couponId);
    List<Coupon> findAllByOrderByCreatedAtDesc();
    List<Coupon> findByCouponStatusOrderByCreatedAtDesc(String couponStatus);
}
