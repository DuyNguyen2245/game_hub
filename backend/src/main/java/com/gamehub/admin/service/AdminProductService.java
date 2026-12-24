package com.gamehub.admin.service;

import com.gamehub.admin.dto.ProductRequest;
import com.gamehub.admin.dto.ProductResourceRequest;
import com.gamehub.category.entity.ProductCategory;
import com.gamehub.category.repository.CategoryRepository;
import com.gamehub.common.api.PageResponse;
import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.game.entity.Game;
import com.gamehub.game.repository.GameRepository;
import com.gamehub.product.dto.ProductImageDto;
import com.gamehub.product.dto.ProductResourceDto;
import com.gamehub.product.dto.ProductResponse;
import com.gamehub.product.entity.Product;
import com.gamehub.product.entity.ProductResource;
import com.gamehub.product.repository.ProductImageRepository;
import com.gamehub.product.repository.ProductRepository;
import com.gamehub.product.repository.ProductResourceRepository;
import com.gamehub.product.service.ProductResourceHelper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
public class AdminProductService {

    private final ProductRepository productRepository;
    private final GameRepository gameRepository;
    private final CategoryRepository categoryRepository;
    private final ProductResourceRepository productResourceRepository;
    private final ProductResourceHelper productResourceHelper;
    private final ProductImageRepository productImageRepository;

    public AdminProductService(ProductRepository productRepository,
                               GameRepository gameRepository,
                               CategoryRepository categoryRepository,
                               ProductResourceRepository productResourceRepository,
                               ProductResourceHelper productResourceHelper,
                               ProductImageRepository productImageRepository) {
        this.productRepository = productRepository;
        this.gameRepository = gameRepository;
        this.categoryRepository = categoryRepository;
        this.productResourceRepository = productResourceRepository;
        this.productResourceHelper = productResourceHelper;
        this.productImageRepository = productImageRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> getAllProducts(
            Long gameId, Long categoryId, String status, String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50), Sort.by("createdAt").descending());
        Page<Product> products = productRepository.findAllByAdminFilters(
                gameId, categoryId,
                status != null && !status.isBlank() ? status.trim().toUpperCase() : null,
                keyword != null && !keyword.isBlank() ? keyword.trim() : null,
                pageable);

        List<Long> ids = products.getContent().stream().map(Product::getProductId).toList();
        Map<Long, List<ProductResourceDto>> resourceMap = productResourceHelper.loadResourcesMap(ids);
        Map<Long, List<ProductImageDto>> imageMap = ids.isEmpty()
                ? Collections.emptyMap()
                : ProductImageDto.groupByProductId(
                        productImageRepository.findByProductIdsOrdered(ids));

        return PageResponse.from(products.map(p -> ProductResponse.from(
                p,
                resourceMap.get(p.getProductId()),
                imageMap.get(p.getProductId()),
                null, 0L, 0L)));
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        Game game = gameRepository.findById(request.gameId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy game ID: " + request.gameId()));

        ProductCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục ID: " + request.categoryId()));

        if (productRepository.existsBySku(request.sku().trim())) {
            throw new IllegalArgumentException("Mã SKU '" + request.sku() + "' đã tồn tại!");
        }

        if (productRepository.existsBySlug(request.slug().trim())) {
            throw new IllegalArgumentException("Slug '" + request.slug() + "' đã tồn tại!");
        }

        if (request.salePrice() != null && request.salePrice().compareTo(request.price()) >= 0) {
            throw new IllegalArgumentException("Giá khuyến mãi phải nhỏ hơn giá gốc.");
        }

        Product product = new Product();
        product.setGame(game);
        product.setCategory(category);
        product.setSku(request.sku().trim().toUpperCase());
        product.setProductName(request.productName().trim());
        product.setSlug(request.slug().trim().toLowerCase());
        product.setProductType(request.productType().trim().toUpperCase());
        product.setPlatform(request.platform());
        product.setRegion(request.region());
        product.setServerName(request.serverName());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setSalePrice(request.salePrice());
        product.setProductStatus(request.productStatus() != null ? request.productStatus().toUpperCase() : "DRAFT");

        Product saved = productRepository.save(product);
        List<ProductResourceDto> savedResources = replaceProductResources(saved, request.resources());
        return ProductResponse.from(saved, savedResources);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));

        Game game = gameRepository.findById(request.gameId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy game ID: " + request.gameId()));

        ProductCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục ID: " + request.categoryId()));

        if (productRepository.existsBySkuAndProductIdNot(request.sku().trim(), id)) {
            throw new IllegalArgumentException("Mã SKU '" + request.sku() + "' đã được sử dụng!");
        }

        if (productRepository.existsBySlugAndProductIdNot(request.slug().trim(), id)) {
            throw new IllegalArgumentException("Slug '" + request.slug() + "' đã được sử dụng!");
        }

        if (request.salePrice() != null && request.salePrice().compareTo(request.price()) >= 0) {
            throw new IllegalArgumentException("Giá khuyến mãi phải nhỏ hơn giá gốc.");
        }

        product.setGame(game);
        product.setCategory(category);
        product.setSku(request.sku().trim().toUpperCase());
        product.setProductName(request.productName().trim());
        product.setSlug(request.slug().trim().toLowerCase());
        product.setProductType(request.productType().trim().toUpperCase());
        product.setPlatform(request.platform());
        product.setRegion(request.region());
        product.setServerName(request.serverName());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setSalePrice(request.salePrice());
        if (request.productStatus() != null) {
            product.setProductStatus(request.productStatus().toUpperCase());
        }

        Product saved = productRepository.save(product);
        List<ProductResourceDto> savedResources = (request.resources() != null)
                ? replaceProductResources(saved, request.resources())
                : productResourceHelper.loadResourcesForProduct(saved.getProductId());
        return ProductResponse.from(saved, savedResources, loadImagesForProduct(saved.getProductId()), null, 0L, 0L);
    }

    @Transactional
    public ProductResponse updateStatus(Long id, String status) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));

        product.setProductStatus(status.trim().toUpperCase());
        Product saved = productRepository.save(product);
        return ProductResponse.from(
                saved,
                productResourceHelper.loadResourcesForProduct(saved.getProductId()),
                loadImagesForProduct(saved.getProductId()),
                null, 0L, 0L);
    }

    private List<ProductImageDto> loadImagesForProduct(Long productId) {
        return productImageRepository
                .findByProductIdOrdered(productId)
                .stream()
                .map(ProductImageDto::from)
                .toList();
    }

    private List<ProductResourceDto> replaceProductResources(Product product, List<ProductResourceRequest> requests) {
        productResourceRepository.deleteByProductId(product.getProductId());
        if (requests == null || requests.isEmpty()) {
            return List.of();
        }

        List<ProductResource> toSave = new ArrayList<>();
        int index = 0;
        for (ProductResourceRequest req : requests) {
            if (req == null || req.label() == null || req.label().isBlank()
                    || req.value() == null || req.value().isBlank()) {
                continue;
            }
            String normalizedKey = productResourceHelper.normalizeKey(req.key());
            ProductResource entity = new ProductResource();
            entity.setProduct(product);
            entity.setResourceKey(normalizedKey.isBlank() ? "custom" : normalizedKey);
            entity.setResourceLabel(req.label().trim());
            entity.setResourceValue(req.value().trim());
            entity.setNumericValue(productResourceHelper.parseNumericValue(normalizedKey, req.value()));
            entity.setSortOrder(req.sortOrder() != null ? req.sortOrder() : index);
            toSave.add(entity);
            index++;
        }

        if (toSave.isEmpty()) {
            return List.of();
        }
        return productResourceRepository.saveAll(toSave).stream()
                .map(ProductResourceDto::from)
                .toList();
    }
}
