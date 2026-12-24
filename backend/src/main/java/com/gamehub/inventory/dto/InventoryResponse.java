package com.gamehub.inventory.dto;

import com.gamehub.inventory.entity.ProductInventory;
import java.time.LocalDateTime;

public record InventoryResponse(
        Long inventoryId,
        Long productId,
        String productName,
        String inventoryCode,
        String accountUsername,
        String accountPassword,
        String accountEmail,
        String accountEmailPassword,
        String secretPayload,
        String displayNote,
        String inventoryStatus,
        Long orderItemId,
        LocalDateTime soldAt,
        LocalDateTime createdAt
) {
    public static InventoryResponse from(ProductInventory pi) {
        return from(pi, null, null, null);
    }

    public static InventoryResponse from(
            ProductInventory pi,
            String decodedSecret,
            String decodedPassword,
            String decodedEmailPassword) {
        return new InventoryResponse(
                pi.getInventoryId(),
                pi.getProduct().getProductId(),
                pi.getProduct().getProductName(),
                pi.getInventoryCode(),
                pi.getAccountUsername(),
                decodedPassword,
                pi.getAccountEmail(),
                decodedEmailPassword,
                decodedSecret,
                pi.getDisplayNote(),
                pi.getInventoryStatus(),
                pi.getOrderItemId(),
                pi.getSoldAt(),
                pi.getCreatedAt()
        );
    }
}
