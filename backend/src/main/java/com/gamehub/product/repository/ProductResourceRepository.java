package com.gamehub.product.repository;

import com.gamehub.product.entity.ProductResource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ProductResourceRepository extends JpaRepository<ProductResource, Long> {

    List<ProductResource> findByProduct_ProductIdOrderBySortOrderAscResourceIdAsc(Long productId);

    List<ProductResource> findByProduct_ProductIdInOrderBySortOrderAscResourceIdAsc(Collection<Long> productIds);

    @Modifying
    @Query("DELETE FROM ProductResource r WHERE r.product.productId = :productId")
    void deleteByProductId(@Param("productId") Long productId);

    @Query("""
            SELECT r FROM ProductResource r
            JOIN r.product p
            JOIN p.game g
            JOIN p.category c
            WHERE p.productStatus = 'ACTIVE'
              AND g.gameStatus = 'ACTIVE'
              AND c.categoryStatus = 'ACTIVE'
              AND (:gameId IS NULL OR g.gameId = :gameId)
              AND r.resourceKey IN ('characters', 'weapons')
            """)
    List<ProductResource> findActiveFacetResources(@Param("gameId") Long gameId);
}
