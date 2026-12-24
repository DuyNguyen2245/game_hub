package com.gamehub.product.dto;

import com.gamehub.product.entity.ProductImage;

import java.util.*;

public record ProductImageDto(
        Long id,
        String imageUrl,
        boolean isPrimary,
        int sortOrder
) {
    public static ProductImageDto from(ProductImage image) {
        return new ProductImageDto(
                image.getImageId(),
                image.getImageUrl(),
                image.isPrimary(),
                image.getSortOrder()
        );
    }

    public static Map<Long, List<ProductImageDto>> groupByProductId(List<ProductImage> images) {
        if (images == null || images.isEmpty()) {
            return Collections.emptyMap();
        }
        Map<Long, List<ProductImageDto>> map = new HashMap<>();
        for (ProductImage img : images) {
            map.computeIfAbsent(img.getProduct().getProductId(), k -> new ArrayList<>())
                    .add(from(img));
        }
        return map;
    }
}
