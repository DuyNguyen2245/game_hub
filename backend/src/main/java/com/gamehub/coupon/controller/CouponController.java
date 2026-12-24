package com.gamehub.coupon.controller;

import com.gamehub.common.api.ApiResponse;
import com.gamehub.coupon.dto.CouponResponse;
import com.gamehub.coupon.dto.CouponValidateRequest;
import com.gamehub.coupon.dto.CouponValidateResponse;
import com.gamehub.coupon.service.CouponService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponService couponService;

    public CouponController(CouponService couponService) {
        this.couponService = couponService;
    }

    @GetMapping("/active")
    public ApiResponse<List<CouponResponse>> getActiveCoupons() {
        return ApiResponse.success("Lấy danh sách mã giảm giá đang hoạt động thành công.",
                couponService.getActiveCoupons());
    }

    @PostMapping("/validate")
    public ApiResponse<CouponValidateResponse> validateCoupon(
            Authentication authentication,
            @Valid @RequestBody CouponValidateRequest request) {
        return ApiResponse.success("Kiểm tra mã giảm giá thành công.",
                couponService.validateCoupon(authentication.getName(), request));
    }
}
