package com.gamehub.product.service;

import com.gamehub.product.dto.ProductResourceDto;
import com.gamehub.product.entity.ProductResource;
import com.gamehub.product.repository.ProductResourceRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class ProductResourceHelper {

    private static final Pattern NUMBER_WITH_UNIT = Pattern.compile("(\\d+(?:[.,]\\d+)*)\\s*([kKmM])?");

    private final ProductResourceRepository productResourceRepository;

    public ProductResourceHelper(ProductResourceRepository productResourceRepository) {
        this.productResourceRepository = productResourceRepository;
    }

    public Map<Long, List<ProductResourceDto>> loadResourcesMap(Collection<Long> productIds) {
        if (productIds == null || productIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<ProductResource> all = productResourceRepository
                .findByProduct_ProductIdInOrderBySortOrderAscResourceIdAsc(productIds);
        Map<Long, List<ProductResourceDto>> result = new HashMap<>();
        for (ProductResource r : all) {
            result.computeIfAbsent(r.getProduct().getProductId(), k -> new ArrayList<>())
                    .add(ProductResourceDto.from(r));
        }
        return result;
    }

    public List<ProductResourceDto> loadResourcesForProduct(Long productId) {
        return productResourceRepository
                .findByProduct_ProductIdOrderBySortOrderAscResourceIdAsc(productId)
                .stream()
                .map(ProductResourceDto::from)
                .toList();
    }

    /**
     * Tự động trích xuất giá trị số để phục vụ sort & lọc khoảng:
     * - Với characters / weapons: nếu là danh sách tên ngăn cách bằng dấu phẩy -> đếm số lượng (vd: "Ayaka, Raiden" -> 2).
     * - Với gems / pulls / level / map_progress / pity: tách số (hỗ trợ 45,000 | 45.000 | 45k | 85% | AR 58).
     */
    public BigDecimal parseNumericValue(String rawKey, String rawValue) {
        if (rawValue == null || rawValue.isBlank()) {
            return null;
        }
        String key = rawKey != null ? rawKey.trim().toLowerCase() : "";
        String val = rawValue.trim();

        if ("characters".equals(key) || "weapons".equals(key)) {
            if (val.matches("^\\d+$")) {
                return new BigDecimal(val);
            }
            long count = Arrays.stream(val.split("[,;|]"))
                    .map(String::trim)
                    .filter(s -> !s.isBlank())
                    .count();
            return count > 0 ? BigDecimal.valueOf(count) : null;
        }

        Matcher m = NUMBER_WITH_UNIT.matcher(val);
        if (!m.find()) {
            return null;
        }

        String numPart = m.group(1);
        String unit = m.group(2);

        try {
            BigDecimal number;
            if (unit != null && !unit.isBlank()) {
                String normalized = numPart.replace(',', '.');
                number = new BigDecimal(normalized);
                if ("k".equalsIgnoreCase(unit)) {
                    number = number.multiply(BigDecimal.valueOf(1_000));
                } else if ("m".equalsIgnoreCase(unit)) {
                    number = number.multiply(BigDecimal.valueOf(1_000_000));
                }
            } else if (numPart.matches("^\\d{1,3}([.,]\\d{3})+$")) {
                // Dạng phân tách hàng nghìn kiểu 45,000 hoặc 45.000
                number = new BigDecimal(numPart.replace(".", "").replace(",", ""));
            } else {
                // Dạng số nguyên hoặc thập phân đơn giản (85, 99.5)
                number = new BigDecimal(numPart.replace(',', '.'));
            }
            return number;
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    public String normalizeKey(String rawKey) {
        if (rawKey == null || rawKey.isBlank()) {
            return "custom";
        }
        return rawKey.trim().toLowerCase()
                .replaceAll("\\s+", "_")
                .replaceAll("[^a-z0-9_]", "");
    }
}
