package com.gamehub.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponRequest(
        @NotBlank(message = "Mã giảm giá không được để trống")
        @Size(max = 40, message = "Mã giảm giá tối đa 40 ký tự")
        String couponCode,

        @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
        String description,

        @NotBlank(message = "Loại giảm giá không được để trống (PERCENT hoặc FIXED)")
        String discountType,

        @NotNull(message = "Giá trị giảm không được để trống")
        @DecimalMin(value = "0.0", inclusive = false, message = "Giá trị giảm phải lớn hơn 0")
        BigDecimal discountValue,

        @DecimalMin(value = "0.0", message = "Đơn tối thiểu không được âm")
        BigDecimal minimumOrderValue,

        @DecimalMin(value = "0.0", inclusive = false, message = "Giảm tối đa phải lớn hơn 0")
        BigDecimal maximumDiscount,

        @Min(value = 1, message = "Tổng lượt dùng tối thiểu là 1")
        Integer usageLimit,

        @Min(value = 1, message = "Giới hạn mỗi người dùng tối thiểu là 1")
        Integer perUserLimit,

        LocalDateTime startsAt,

        LocalDateTime expiresAt,

        String couponStatus // 'ACTIVE', 'INACTIVE', 'EXPIRED'
) {}
