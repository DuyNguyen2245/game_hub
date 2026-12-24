package com.gamehub.product.dto;

import com.gamehub.product.entity.Product;
import org.springframework.boot.json.JsonParserFactory;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;

public record ProductResponse(
        Long id,
        String sku,
        String name,
        String slug,
        String type,
        String platform,
        String region,
        String serverName,
        String description,
        Map<String, Object> attributes,
        BigDecimal price,
        BigDecimal salePrice,
        String status,
        GameSummary game,
        CategorySummary category,
        List<ProductResourceDto> resources,
        List<ProductImageDto> images,
        Double averageRating,
        Long reviewCount,
        Long favoriteCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static ProductResponse from(Product product) {
        return from(product, List.of(), List.of(), null, 0L, 0L);
    }

    public static ProductResponse from(Product product, List<ProductResourceDto> resources) {
        return from(product, resources, List.of(), null, 0L, 0L);
    }

    public static ProductResponse from(
            Product product,
            List<ProductResourceDto> resources,
            List<ProductImageDto> images,
            Double averageRating,
            Long reviewCount,
            Long favoriteCount) {
        Double roundedRating = averageRating != null
                ? Math.round(averageRating * 10.0) / 10.0
                : null;
        return new ProductResponse(
                product.getProductId(),
                product.getSku(),
                product.getProductName(),
                product.getSlug(),
                product.getProductType(),
                product.getPlatform(),
                product.getRegion(),
                product.getServerName(),
                product.getDescription(),
                parseAttributes(product.getAttributes()),
                product.getPrice(),
                product.getSalePrice(),
                product.getProductStatus(),
                new GameSummary(
                        product.getGame().getGameId(),
                        product.getGame().getGameName(),
                        product.getGame().getSlug(),
                        product.getGame().getPublisher(),
                        product.getGame().getDescription(),
                        product.getGame().getCoverUrl()
                ),
                new CategorySummary(
                        product.getCategory().getCategoryId(),
                        product.getCategory().getCategoryName(),
                        product.getCategory().getSlug(),
                        product.getCategory().getDescription()
                ),
                resources != null ? resources : List.of(),
                images != null ? images : List.of(),
                roundedRating,
                reviewCount != null ? reviewCount : 0L,
                favoriteCount != null ? favoriteCount : 0L,
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }

    private static Map<String, Object> parseAttributes(String raw) {
        if (raw == null || raw.isBlank()) {
            return Collections.emptyMap();
        }
        try {
            Map<String, Object> parsed = JsonParserFactory.getJsonParser().parseMap(raw);
            return parsed != null ? parsed : Collections.emptyMap();
        } catch (Exception ignored) {
            return Collections.emptyMap();
        }
    }

    public record GameSummary(Long id, String name, String slug, String publisher, String description, String coverUrl) { }
    public record CategorySummary(Long id, String name, String slug, String description) { }
}
