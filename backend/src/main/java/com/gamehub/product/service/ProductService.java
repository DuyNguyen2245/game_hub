package com.gamehub.product.service;

import com.gamehub.common.api.PageResponse;
import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.favorite.repository.FavoriteRepository;
import com.gamehub.product.dto.ProductImageDto;
import com.gamehub.product.dto.ProductResourceDto;
import com.gamehub.product.dto.ProductResourceFacetsResponse;
import com.gamehub.product.dto.ProductResponse;
import com.gamehub.product.entity.Product;
import com.gamehub.product.entity.ProductResource;
import com.gamehub.product.repository.ProductImageRepository;
import com.gamehub.product.repository.ProductRepository;
import com.gamehub.product.repository.ProductResourceRepository;
import com.gamehub.review.repository.ReviewRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductResourceRepository productResourceRepository;
    private final ProductResourceHelper productResourceHelper;
    private final ProductImageRepository productImageRepository;
    private final ReviewRepository reviewRepository;
    private final FavoriteRepository favoriteRepository;
    private final EntityManager entityManager;

    public ProductService(ProductRepository productRepository,
                          ProductResourceRepository productResourceRepository,
                          ProductResourceHelper productResourceHelper,
                          ProductImageRepository productImageRepository,
                          ReviewRepository reviewRepository,
                          FavoriteRepository favoriteRepository,
                          EntityManager entityManager) {
        this.productRepository = productRepository;
        this.productResourceRepository = productResourceRepository;
        this.productResourceHelper = productResourceHelper;
        this.productImageRepository = productImageRepository;
        this.reviewRepository = reviewRepository;
        this.favoriteRepository = favoriteRepository;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> getActiveProducts(
            Long gameId, Long categoryId, String keyword,
            String resourceTerms, BigDecimal minGems,
            int page, int size, String sortBy) {

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        StringBuilder where = new StringBuilder("""
                WHERE p.productStatus = 'ACTIVE'
                  AND g.gameStatus = 'ACTIVE'
                  AND c.categoryStatus = 'ACTIVE'
                """);

        Map<String, Object> params = new HashMap<>();

        if (gameId != null) {
            where.append(" AND g.gameId = :gameId ");
            params.put("gameId", gameId);
        }
        if (categoryId != null) {
            where.append(" AND c.categoryId = :categoryId ");
            params.put("categoryId", categoryId);
        }
        if (keyword != null && !keyword.isBlank()) {
            String kw = "%" + keyword.trim().toLowerCase() + "%";
            where.append("""
                     AND (
                         LOWER(p.productName) LIKE :kw
                         OR LOWER(COALESCE(p.description, '')) LIKE :kw
                         OR EXISTS (
                             SELECT 1 FROM ProductResource rk
                             WHERE rk.product = p
                               AND (LOWER(rk.resourceValue) LIKE :kw OR LOWER(rk.resourceLabel) LIKE :kw)
                         )
                     )
                    """);
            params.put("kw", kw);
        }

        // Lọc đa điều kiện theo tài nguyên/nhân vật/vũ khí (cách nhau bằng dấu phẩy: "Ayaka, Ánh Sáng Đêm Sương Mù")
        if (resourceTerms != null && !resourceTerms.isBlank()) {
            List<String> terms = Arrays.stream(resourceTerms.split("[,;|]"))
                    .map(String::trim)
                    .filter(s -> !s.isBlank())
                    .limit(10)
                    .toList();

            for (int i = 0; i < terms.size(); i++) {
                String paramName = "rterm" + i;
                where.append(" AND (LOWER(p.productName) LIKE :").append(paramName)
                     .append(" OR EXISTS (SELECT 1 FROM ProductResource rt").append(i)
                     .append(" WHERE rt").append(i).append(".product = p AND LOWER(rt").append(i)
                     .append(".resourceValue) LIKE :").append(paramName).append(")) ");
                params.put(paramName, "%" + terms.get(i).toLowerCase() + "%");
            }
        }

        if (minGems != null && minGems.compareTo(BigDecimal.ZERO) > 0) {
            where.append("""
                     AND EXISTS (
                         SELECT 1 FROM ProductResource rg
                         WHERE rg.product = p
                           AND rg.resourceKey = 'gems'
                           AND rg.numericValue >= :minGems
                     )
                    """);
            params.put("minGems", minGems);
        }

        String normalizedSort = (sortBy == null ? "latest" : sortBy.trim().toLowerCase());
        String orderBy = switch (normalizedSort) {
            case "price-asc" -> "ORDER BY COALESCE(p.salePrice, p.price) ASC, p.createdAt DESC";
            case "price-desc" -> "ORDER BY COALESCE(p.salePrice, p.price) DESC, p.createdAt DESC";
            case "name" -> "ORDER BY p.productName ASC";
            case "gems-desc" -> "ORDER BY (SELECT COALESCE(MAX(rs.numericValue), -1) FROM ProductResource rs WHERE rs.product = p AND rs.resourceKey = 'gems') DESC, p.createdAt DESC";
            case "pulls-desc" -> "ORDER BY (SELECT COALESCE(MAX(rs.numericValue), -1) FROM ProductResource rs WHERE rs.product = p AND rs.resourceKey = 'pulls') DESC, p.createdAt DESC";
            case "chars-desc" -> "ORDER BY (SELECT COALESCE(MAX(rs.numericValue), -1) FROM ProductResource rs WHERE rs.product = p AND rs.resourceKey = 'characters') DESC, p.createdAt DESC";
            case "weapons-desc" -> "ORDER BY (SELECT COALESCE(MAX(rs.numericValue), -1) FROM ProductResource rs WHERE rs.product = p AND rs.resourceKey = 'weapons') DESC, p.createdAt DESC";
            case "map-desc" -> "ORDER BY (SELECT COALESCE(MAX(rs.numericValue), -1) FROM ProductResource rs WHERE rs.product = p AND rs.resourceKey = 'map_progress') DESC, p.createdAt DESC";
            case "level-desc" -> "ORDER BY (SELECT COALESCE(MAX(rs.numericValue), -1) FROM ProductResource rs WHERE rs.product = p AND rs.resourceKey = 'level') DESC, p.createdAt DESC";
            default -> "ORDER BY p.createdAt DESC";
        };

        String dataJpql = "SELECT p FROM Product p JOIN FETCH p.game g JOIN FETCH p.category c " + where + " " + orderBy;
        String countJpql = "SELECT COUNT(p) FROM Product p JOIN p.game g JOIN p.category c " + where;

        TypedQuery<Product> dataQuery = entityManager.createQuery(dataJpql, Product.class);
        TypedQuery<Long> countQuery = entityManager.createQuery(countJpql, Long.class);

        for (Map.Entry<String, Object> entry : params.entrySet()) {
            dataQuery.setParameter(entry.getKey(), entry.getValue());
            countQuery.setParameter(entry.getKey(), entry.getValue());
        }

        long total = countQuery.getSingleResult();
        List<Product> content = dataQuery
                .setFirstResult(safePage * safeSize)
                .setMaxResults(safeSize)
                .getResultList();

        List<Long> ids = content.stream().map(Product::getProductId).toList();
        Map<Long, List<ProductResourceDto>> resourceMap = productResourceHelper.loadResourcesMap(ids);
        Map<Long, List<ProductImageDto>> imageMap = ids.isEmpty()
                ? Collections.emptyMap()
                : ProductImageDto.groupByProductId(
                        productImageRepository.findByProductIdsOrdered(ids));

        Map<Long, Double> avgRatingMap = new HashMap<>();
        Map<Long, Long> reviewCountMap = new HashMap<>();
        Map<Long, Long> favoriteCountMap = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Object[] row : reviewRepository.getRatingStatsForProducts(ids)) {
                Long pid = ((Number) row[0]).longValue();
                Double avg = row[1] != null ? ((Number) row[1]).doubleValue() : null;
                Long cnt = row[2] != null ? ((Number) row[2]).longValue() : 0L;
                avgRatingMap.put(pid, avg);
                reviewCountMap.put(pid, cnt);
            }
            for (Object[] row : favoriteRepository.countFavoritesForProducts(ids)) {
                Long pid = ((Number) row[0]).longValue();
                Long cnt = row[1] != null ? ((Number) row[1]).longValue() : 0L;
                favoriteCountMap.put(pid, cnt);
            }
        }

        List<ProductResponse> responses = content.stream()
                .map(p -> ProductResponse.from(
                        p,
                        resourceMap.get(p.getProductId()),
                        imageMap.get(p.getProductId()),
                        avgRatingMap.get(p.getProductId()),
                        reviewCountMap.getOrDefault(p.getProductId(), 0L),
                        favoriteCountMap.getOrDefault(p.getProductId(), 0L)))
                .toList();

        Pageable pageable = PageRequest.of(safePage, safeSize);
        return PageResponse.from(new PageImpl<>(responses, pageable, total));
    }

    @Transactional(readOnly = true)
    public ProductResponse getActiveProductById(Long id) {
        Product product = productRepository.findActiveProductById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));
        return toDetailedResponse(product);
    }

    @Transactional(readOnly = true)
    public ProductResponse getActiveProductBySlug(String slug) {
        Product product = productRepository.findActiveProductBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));
        return toDetailedResponse(product);
    }

    private ProductResponse toDetailedResponse(Product product) {
        Long pid = product.getProductId();
        List<ProductResourceDto> resources = productResourceHelper.loadResourcesForProduct(pid);
        List<ProductImageDto> images = productImageRepository
                .findByProductIdOrdered(pid)
                .stream()
                .map(ProductImageDto::from)
                .toList();
        Double averageRating = reviewRepository.getAverageRatingForProduct(pid);
        long reviewCount = reviewRepository.countByProduct_ProductIdAndReviewStatus(pid, "VISIBLE");
        long favoriteCount = favoriteRepository.countById_ProductId(pid);
        return ProductResponse.from(product, resources, images, averageRating, reviewCount, favoriteCount);
    }

    @Transactional(readOnly = true)
    public ProductResourceFacetsResponse getResourceFacets(Long gameId) {
        List<ProductResource> rows = productResourceRepository.findActiveFacetResources(gameId);

        Map<String, Integer> charCounts = new HashMap<>();
        Map<String, String> charLabels = new HashMap<>();
        Map<String, Integer> weaponCounts = new HashMap<>();
        Map<String, String> weaponLabels = new HashMap<>();

        for (ProductResource r : rows) {
            if (r.getResourceValue() == null || r.getResourceValue().isBlank()) continue;
            boolean isChar = "characters".equalsIgnoreCase(r.getResourceKey());
            Map<String, Integer> counts = isChar ? charCounts : weaponCounts;
            Map<String, String> labels = isChar ? charLabels : weaponLabels;

            for (String token : r.getResourceValue().split("[,;|]")) {
                String clean = token.trim();
                if (clean.isBlank() || clean.matches("^\\d+$")) continue;
                String lower = clean.toLowerCase();
                counts.merge(lower, 1, Integer::sum);
                labels.putIfAbsent(lower, clean);
            }
        }

        List<String> topChars = charCounts.entrySet().stream()
                .sorted((a, b) -> {
                    int cmp = Integer.compare(b.getValue(), a.getValue());
                    return cmp != 0 ? cmp : charLabels.get(a.getKey()).compareToIgnoreCase(charLabels.get(b.getKey()));
                })
                .limit(24)
                .map(e -> charLabels.get(e.getKey()))
                .toList();

        List<String> topWeapons = weaponCounts.entrySet().stream()
                .sorted((a, b) -> {
                    int cmp = Integer.compare(b.getValue(), a.getValue());
                    return cmp != 0 ? cmp : weaponLabels.get(a.getKey()).compareToIgnoreCase(weaponLabels.get(b.getKey()));
                })
                .limit(24)
                .map(e -> weaponLabels.get(e.getKey()))
                .toList();

        return new ProductResourceFacetsResponse(topChars, topWeapons);
    }
}
