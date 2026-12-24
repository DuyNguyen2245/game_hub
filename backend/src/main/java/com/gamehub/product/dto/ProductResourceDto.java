package com.gamehub.product.dto;

import com.gamehub.product.entity.ProductResource;
import java.math.BigDecimal;

public record ProductResourceDto(
        Long id,
        String key,
        String label,
        String value,
        BigDecimal numericValue,
        int sortOrder
) {
    public static ProductResourceDto from(ProductResource r) {
        return new ProductResourceDto(
                r.getResourceId(),
                r.getResourceKey(),
                r.getResourceLabel(),
                r.getResourceValue(),
                r.getNumericValue(),
                r.getSortOrder()
        );
    }
}
