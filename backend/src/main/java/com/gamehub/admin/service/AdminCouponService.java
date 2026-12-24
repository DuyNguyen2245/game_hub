package com.gamehub.admin.service;

import com.gamehub.admin.dto.CouponRequest;
import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.coupon.dto.CouponResponse;
import com.gamehub.coupon.entity.Coupon;
import com.gamehub.coupon.repository.CouponRedemptionRepository;
import com.gamehub.coupon.repository.CouponRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AdminCouponService {

    private final CouponRepository couponRepository;
    private final CouponRedemptionRepository redemptionRepository;

    public AdminCouponService(CouponRepository couponRepository,
                              CouponRedemptionRepository redemptionRepository) {
        this.couponRepository = couponRepository;
        this.redemptionRepository = redemptionRepository;
    }

    @Transactional(readOnly = true)
    public List<CouponResponse> getAllCoupons() {
        return couponRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(c -> CouponResponse.from(c, redemptionRepository.countByCoupon_CouponId(c.getCouponId())))
                .toList();
    }

    @Transactional
    public CouponResponse createCoupon(CouponRequest request) {
        String code = request.couponCode().trim().toUpperCase();
        if (couponRepository.existsByCouponCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Mã giảm giá '" + code + "' đã tồn tại!");
        }

        validateBusinessRules(request);

        Coupon coupon = new Coupon();
        applyRequest(coupon, request, code);
        Coupon saved = couponRepository.save(coupon);
        return CouponResponse.from(saved, 0);
    }

    @Transactional
    public CouponResponse updateCoupon(Long id, CouponRequest request) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá."));

        String code = request.couponCode().trim().toUpperCase();
        if (couponRepository.existsByCouponCodeIgnoreCaseAndCouponIdNot(code, id)) {
            throw new IllegalArgumentException("Mã giảm giá '" + code + "' đã được sử dụng!");
        }

        validateBusinessRules(request);

        applyRequest(coupon, request, code);
        Coupon saved = couponRepository.save(coupon);
        long used = redemptionRepository.countByCoupon_CouponId(saved.getCouponId());
        return CouponResponse.from(saved, used);
    }

    @Transactional
    public CouponResponse updateStatus(Long id, String status) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá."));

        String normalized = status.trim().toUpperCase();
        if (!List.of("ACTIVE", "INACTIVE", "EXPIRED").contains(normalized)) {
            throw new IllegalArgumentException("Trạng thái coupon không hợp lệ (ACTIVE, INACTIVE, EXPIRED).");
        }

        coupon.setCouponStatus(normalized);
        Coupon saved = couponRepository.save(coupon);
        long used = redemptionRepository.countByCoupon_CouponId(saved.getCouponId());
        return CouponResponse.from(saved, used);
    }

    @Transactional
    public void deleteOrDeactivateCoupon(Long id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá."));

        long used = redemptionRepository.countByCoupon_CouponId(id);
        if (used > 0) {
            coupon.setCouponStatus("INACTIVE");
            couponRepository.save(coupon);
        } else {
            couponRepository.delete(coupon);
        }
    }

    private void validateBusinessRules(CouponRequest request) {
        String type = request.discountType().trim().toUpperCase();
        if (!"PERCENT".equals(type) && !"FIXED".equals(type)) {
            throw new IllegalArgumentException("Loại giảm giá phải là PERCENT hoặc FIXED.");
        }
        if ("PERCENT".equals(type) && request.discountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("Giảm theo phần trăm (%) không được vượt quá 100%.");
        }
        if (request.startsAt() != null && request.expiresAt() != null
                && request.expiresAt().isBefore(request.startsAt())) {
            throw new IllegalArgumentException("Ngày hết hạn phải sau ngày bắt đầu.");
        }
    }

    private void applyRequest(Coupon coupon, CouponRequest request, String normalizedCode) {
        coupon.setCouponCode(normalizedCode);
        coupon.setDescription(request.description() != null ? request.description().trim() : null);
        coupon.setDiscountType(request.discountType().trim().toUpperCase());
        coupon.setDiscountValue(request.discountValue());
        coupon.setMinimumOrderValue(request.minimumOrderValue() != null ? request.minimumOrderValue() : BigDecimal.ZERO);
        coupon.setMaximumDiscount("PERCENT".equalsIgnoreCase(request.discountType()) ? request.maximumDiscount() : null);
        coupon.setUsageLimit(request.usageLimit());
        coupon.setPerUserLimit(request.perUserLimit() != null ? request.perUserLimit() : 1);
        coupon.setStartsAt(request.startsAt());
        coupon.setExpiresAt(request.expiresAt());
        coupon.setCouponStatus(request.couponStatus() != null && !request.couponStatus().isBlank()
                ? request.couponStatus().trim().toUpperCase()
                : "ACTIVE");
    }
}
