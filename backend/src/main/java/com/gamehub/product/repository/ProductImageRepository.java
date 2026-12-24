package com.gamehub.product.repository;

import com.gamehub.product.entity.ProductImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

    @Query("""
            SELECT pi FROM ProductImage pi
            WHERE pi.product.productId = :productId
            ORDER BY pi.isPrimary DESC, pi.sortOrder ASC, pi.imageId ASC
            """)
    List<ProductImage> findByProductIdOrdered(@Param("productId") Long productId);

    @Query("""
            SELECT pi FROM ProductImage pi
            WHERE pi.product.productId IN :productIds
            ORDER BY pi.isPrimary DESC, pi.sortOrder ASC, pi.imageId ASC
            """)
    List<ProductImage> findByProductIdsOrdered(@Param("productIds") Collection<Long> productIds);
}
