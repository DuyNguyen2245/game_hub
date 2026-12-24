package com.gamehub.inventory.controller;

import com.gamehub.common.api.ApiResponse;
import com.gamehub.common.api.PageResponse;
import com.gamehub.inventory.dto.AddInventoryRequest;
import com.gamehub.inventory.dto.BulkAddInventoryRequest;
import com.gamehub.inventory.dto.InventoryResponse;
import com.gamehub.inventory.dto.StockResponse;
import com.gamehub.inventory.dto.UpdateInventoryRequest;
import com.gamehub.inventory.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    // Public: xem số lượng tồn kho
    @GetMapping("/products/{productId}/stock")
    public ApiResponse<StockResponse> getProductStock(@PathVariable Long productId) {
        return ApiResponse.success("Lấy thông tin tồn kho thành công.",
                inventoryService.getProductStock(productId));
    }

    // Staff/Admin: Thêm 1 hàng vào kho
    @PostMapping("/admin/inventory")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ApiResponse<InventoryResponse> addInventory(
            @Valid @RequestBody AddInventoryRequest request) {
        return ApiResponse.success("Nhập kho thành công.",
                inventoryService.addInventoryItem(request));
    }

    // Staff/Admin: Thêm nhiều tài khoản / key cùng lúc
    @PostMapping("/admin/inventory/bulk")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ApiResponse<List<InventoryResponse>> bulkAddInventory(
            @Valid @RequestBody BulkAddInventoryRequest request) {
        List<InventoryResponse> added = inventoryService.bulkAddInventoryItems(request);
        return ApiResponse.success("Đã thêm " + added.size() + " tài khoản / key vào kho.", added);
    }

    // Staff/Admin: Xem danh sách đơn vị kho (kèm TK/MK đã giải mã cho Admin)
    @GetMapping("/admin/inventory/{productId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ApiResponse<PageResponse<InventoryResponse>> getInventoryByProduct(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.success("Lấy danh sách kho thành công.",
                inventoryService.getInventoryByProduct(productId, page, size));
    }

    // Staff/Admin: Sửa TK / MK / ghi chú / trạng thái (AVAILABLE <-> DISABLED)
    @PutMapping("/admin/inventory/{inventoryId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ApiResponse<InventoryResponse> updateInventory(
            @PathVariable Long inventoryId,
            @Valid @RequestBody UpdateInventoryRequest request) {
        return ApiResponse.success("Cập nhật thông tin tài khoản thành công.",
                inventoryService.updateInventoryItem(inventoryId, request));
    }

    // Staff/Admin: Xóa tài khoản chưa bán (AVAILABLE / DISABLED)
    @DeleteMapping("/admin/inventory/{inventoryId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ApiResponse<Void> deleteInventory(@PathVariable Long inventoryId) {
        inventoryService.deleteInventoryItem(inventoryId);
        return ApiResponse.success("Đã xóa tài khoản khỏi kho.");
    }
}
