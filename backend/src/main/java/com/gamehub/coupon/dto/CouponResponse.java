package com.gamehub.coupon.dto;

import com.gamehub.coupon.entity.Coupon;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponResponse(
        Long couponId,
        String couponCode,
        String description,
        String discountType,
        BigDecimal discountValue,
        BigDecimal minimumOrderValue,
        BigDecimal maximumDiscount,
        Integer usageLimit,
        long usedCount,
        int perUserLimit,
        LocalDateTime startsAt,
        LocalDateTime expiresAt,
        String couponStatus,
        LocalDateTime createdAt
) {
    public static CouponResponse from(Coupon c, long usedCount) {
        return new CouponResponse(
                c.getCouponId(),
                c.getCouponCode(),
                c.getDescription(),
                c.getDiscountType(),
                c.getDiscountValue(),
                c.getMinimumOrderValue(),
                c.getMaximumDiscount(),
                c.getUsageLimit(),
                usedCount,
                c.getPerUserLimit(),
                c.getStartsAt(),
                c.getExpiresAt(),
                c.getCouponStatus(),
                c.getCreatedAt()
        );
    }
}
