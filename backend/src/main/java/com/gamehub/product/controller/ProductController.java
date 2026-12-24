package com.gamehub.product.controller;

import com.gamehub.common.api.ApiResponse;
import com.gamehub.common.api.PageResponse;
import com.gamehub.product.dto.ProductResourceFacetsResponse;
import com.gamehub.product.dto.ProductResponse;
import com.gamehub.product.service.ProductService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ApiResponse<PageResponse<ProductResponse>> getProducts(
            @RequestParam(required = false) Long gameId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String resourceTerms,
            @RequestParam(required = false) BigDecimal minGems,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "latest") String sortBy) {
        return ApiResponse.success("Lấy danh sách sản phẩm thành công.",
                productService.getActiveProducts(gameId, categoryId, keyword,
                        resourceTerms, minGems, page, size, sortBy));
    }

    @GetMapping("/resource-facets")
    public ApiResponse<ProductResourceFacetsResponse> getResourceFacets(
            @RequestParam(required = false) Long gameId) {
        return ApiResponse.success("Lấy gợi ý tài nguyên thành công.",
                productService.getResourceFacets(gameId));
    }

    @GetMapping("/{id}")
    public ApiResponse<ProductResponse> getProductById(@PathVariable Long id) {
        return ApiResponse.success("Lấy thông tin sản phẩm thành công.",
                productService.getActiveProductById(id));
    }

    @GetMapping("/slug/{slug}")
    public ApiResponse<ProductResponse> getProductBySlug(@PathVariable String slug) {
        return ApiResponse.success("Lấy thông tin sản phẩm thành công.",
                productService.getActiveProductBySlug(slug));
    }
}
