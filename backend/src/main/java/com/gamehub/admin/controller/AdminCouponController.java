package com.gamehub.admin.controller;

import com.gamehub.admin.dto.CouponRequest;
import com.gamehub.admin.service.AdminCouponService;
import com.gamehub.common.api.ApiResponse;
import com.gamehub.coupon.dto.CouponResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/coupons")
@PreAuthorize("hasAnyRole('ADMIN','STAFF')")
public class AdminCouponController {

    private final AdminCouponService adminCouponService;

    public AdminCouponController(AdminCouponService adminCouponService) {
        this.adminCouponService = adminCouponService;
    }

    @GetMapping
    public ApiResponse<List<CouponResponse>> getAllCoupons() {
        return ApiResponse.success("Lấy danh sách mã giảm giá thành công.",
                adminCouponService.getAllCoupons());
    }

    @PostMapping
    public ApiResponse<CouponResponse> createCoupon(@Valid @RequestBody CouponRequest request) {
        return ApiResponse.success("Tạo mã giảm giá thành công.",
                adminCouponService.createCoupon(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<CouponResponse> updateCoupon(
            @PathVariable Long id,
            @Valid @RequestBody CouponRequest request) {
        return ApiResponse.success("Cập nhật mã giảm giá thành công.",
                adminCouponService.updateCoupon(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<CouponResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        String status = body.get("status");
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Trạng thái mới không được để trống.");
        }
        return ApiResponse.success("Cập nhật trạng thái mã giảm giá thành công.",
                adminCouponService.updateStatus(id, status));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteCoupon(@PathVariable Long id) {
        adminCouponService.deleteOrDeactivateCoupon(id);
        return ApiResponse.success("Đã xóa / ngừng kích hoạt mã giảm giá.");
    }
}
