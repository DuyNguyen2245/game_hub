package com.gamehub.inventory.service;

import com.gamehub.common.api.PageResponse;
import com.gamehub.common.exception.ResourceNotFoundException;
import com.gamehub.inventory.dto.AddInventoryRequest;
import com.gamehub.inventory.dto.BulkAddInventoryRequest;
import com.gamehub.inventory.dto.InventoryResponse;
import com.gamehub.inventory.dto.StockResponse;
import com.gamehub.inventory.dto.UpdateInventoryRequest;
import com.gamehub.inventory.entity.ProductInventory;
import com.gamehub.inventory.repository.InventoryRepository;
import com.gamehub.product.entity.Product;
import com.gamehub.product.repository.ProductRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;

    public InventoryService(InventoryRepository inventoryRepository,
                            ProductRepository productRepository) {
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public InventoryResponse addInventoryItem(AddInventoryRequest request) {
        Product product = productRepository.findById(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));

        String code = (request.inventoryCode() != null && !request.inventoryCode().isBlank())
                ? request.inventoryCode().trim()
                : generateCode(product.getSku());

        ProductInventory item = new ProductInventory();
        item.setProduct(product);
        item.setInventoryCode(code);
        item.setDisplayNote(request.displayNote() != null ? request.displayNote().trim() : null);
        item.setInventoryStatus("AVAILABLE");

        applyCredentialsOrPayload(
                item,
                request.accountUsername(),
                request.accountPassword(),
                request.accountEmail(),
                request.accountEmailPassword(),
                request.secretPayload()
        );

        ProductInventory saved = inventoryRepository.save(item);
        return toAdminResponse(saved);
    }

    @Transactional
    public List<InventoryResponse> bulkAddInventoryItems(BulkAddInventoryRequest request) {
        Product product = productRepository.findById(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));

        List<InventoryResponse> created = new ArrayList<>();
        for (String rawLine : request.secretPayloads()) {
            if (rawLine == null || rawLine.isBlank()) continue;
            String clean = rawLine.trim();
            ProductInventory item = new ProductInventory(
                    product,
                    generateCode(product.getSku()),
                    encodeBase64(clean),
                    request.displayNote()
            );
            ProductInventory saved = inventoryRepository.save(item);
            created.add(toAdminResponse(saved));
        }
        if (created.isEmpty()) {
            throw new IllegalArgumentException("Không có dòng tài khoản / key hợp lệ nào để thêm.");
        }
        return created;
    }

    @Transactional
    public InventoryResponse updateInventoryItem(Long inventoryId, UpdateInventoryRequest request) {
        ProductInventory item = inventoryRepository.findById(inventoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn vị tài khoản trong kho."));

        if ("RESERVED".equals(item.getInventoryStatus())) {
            throw new IllegalArgumentException("Tài khoản đang được giữ chỗ trong đơn chờ thanh toán, không thể chỉnh sửa lúc này.");
        }

        applyCredentialsOrPayload(
                item,
                request.accountUsername(),
                request.accountPassword(),
                request.accountEmail(),
                request.accountEmailPassword(),
                request.secretPayload()
        );

        if (request.inventoryCode() != null && !request.inventoryCode().isBlank()) {
            item.setInventoryCode(request.inventoryCode().trim());
        }
        if (request.displayNote() != null) {
            item.setDisplayNote(request.displayNote().trim());
        }

        if (request.inventoryStatus() != null && !request.inventoryStatus().isBlank()) {
            String nextStatus = request.inventoryStatus().trim().toUpperCase();
            if ("SOLD".equals(item.getInventoryStatus())) {
                // Giữ nguyên trạng thái SOLD, chỉ cho phép sửa lại TK/MK đính chính cho khách
            } else if ("AVAILABLE".equals(nextStatus) || "DISABLED".equals(nextStatus)) {
                item.setInventoryStatus(nextStatus);
            } else {
                throw new IllegalArgumentException("Chỉ có thể chuyển trạng thái thủ công giữa AVAILABLE và DISABLED.");
            }
        }

        ProductInventory saved = inventoryRepository.save(item);
        return toAdminResponse(saved);
    }

    @Transactional
    public void deleteInventoryItem(Long inventoryId) {
        ProductInventory item = inventoryRepository.findById(inventoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn vị tài khoản trong kho."));

        if ("RESERVED".equals(item.getInventoryStatus()) || "SOLD".equals(item.getInventoryStatus())) {
            throw new IllegalArgumentException("Không thể xóa tài khoản đang giữ chỗ (RESERVED) hoặc đã bán (SOLD).");
        }

        inventoryRepository.delete(item);
    }

    private String generateCode(String sku) {
        return "INV-" + sku + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }

    @Transactional(readOnly = true)
    public StockResponse getProductStock(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Không tìm thấy sản phẩm.");
        }
        long available = inventoryRepository.countAvailableStock(productId);
        long reserved = inventoryRepository.countReservedStock(productId);
        long sold = inventoryRepository.countSoldStock(productId);
        return new StockResponse(productId, available, reserved, sold);
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryResponse> getInventoryByProduct(Long productId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("createdAt").descending());
        var result = inventoryRepository.findByProduct_ProductId(productId, pageable);
        return PageResponse.from(result.map(this::toAdminResponse));
    }

    // Các hàm nội bộ phục vụ OrderService
    @Transactional
    public void reserveItems(Long productId, int quantity, Long orderItemId, LocalDateTime deadline) {
        Pageable limit = PageRequest.of(0, quantity);
        List<ProductInventory> available = inventoryRepository
                .findByProduct_ProductIdAndInventoryStatusOrderByCreatedAtAsc(productId, "AVAILABLE", limit);

        if (available.size() < quantity) {
            throw new IllegalArgumentException("Không đủ hàng trong kho cho sản phẩm ID " + productId);
        }

        for (ProductInventory item : available) {
            item.setInventoryStatus("RESERVED");
            item.setOrderItemId(orderItemId);
            item.setReservedUntil(deadline);
            inventoryRepository.save(item);
        }
    }

    @Transactional
    public void releaseReservation(Long orderItemId) {
        List<ProductInventory> reserved = inventoryRepository.findByOrderItemId(orderItemId);
        for (ProductInventory item : reserved) {
            if ("RESERVED".equals(item.getInventoryStatus())) {
                item.setInventoryStatus("AVAILABLE");
                item.setOrderItemId(null);
                item.setReservedUntil(null);
                inventoryRepository.save(item);
            }
        }
    }

    @Transactional
    public void markAsSold(Long orderItemId) {
        List<ProductInventory> reserved = inventoryRepository.findByOrderItemId(orderItemId);
        for (ProductInventory item : reserved) {
            item.setInventoryStatus("SOLD");
            item.setSoldAt(LocalDateTime.now());
            inventoryRepository.save(item);
        }
    }

    @Transactional(readOnly = true)
    public List<String> getDeliveredSecrets(Long orderItemId) {
        List<ProductInventory> items = inventoryRepository.findByOrderItemId(orderItemId);
        return items.stream()
                .filter(i -> "SOLD".equals(i.getInventoryStatus()))
                .map(this::formatDeliveryPayload)
                .toList();
    }

    private void applyCredentialsOrPayload(
            ProductInventory item,
            String username,
            String password,
            String email,
            String emailPassword,
            String secretPayload) {

        boolean hasAccountFields = (username != null && !username.isBlank()) || (password != null && !password.isBlank());
        if (hasAccountFields) {
            if (username == null || username.isBlank() || password == null || password.isBlank()) {
                throw new IllegalArgumentException("Vui lòng nhập đầy đủ cả Tài khoản và Mật khẩu.");
            }
            String cleanUser = username.trim();
            String cleanPass = password.trim();
            String cleanEmail = (email != null && !email.isBlank()) ? email.trim() : null;
            String cleanEmailPass = (emailPassword != null && !emailPassword.isBlank()) ? emailPassword.trim() : null;

            item.setAccountUsername(cleanUser);
            item.setAccountPassword(encodeBase64(cleanPass));
            item.setAccountEmail(cleanEmail);
            item.setAccountEmailPassword(cleanEmailPass != null ? encodeBase64(cleanEmailPass) : null);

            String combined = buildCombinedPayload(cleanUser, cleanPass, cleanEmail, cleanEmailPass);
            item.setSecretPayloadEncrypted(encodeBase64(combined));
        } else if (secretPayload != null && !secretPayload.isBlank()) {
            item.setAccountUsername(null);
            item.setAccountPassword(null);
            item.setAccountEmail(null);
            item.setAccountEmailPassword(null);
            item.setSecretPayloadEncrypted(encodeBase64(secretPayload.trim()));
        } else {
            throw new IllegalArgumentException("Vui lòng nhập Tài khoản & Mật khẩu hoặc Mã kích hoạt / Key.");
        }
    }

    private InventoryResponse toAdminResponse(ProductInventory pi) {
        String decodedPass = pi.getAccountPassword() != null ? decodeSecretSafely(pi.getAccountPassword()) : null;
        String decodedMailPass = pi.getAccountEmailPassword() != null ? decodeSecretSafely(pi.getAccountEmailPassword()) : null;
        String combined = formatDeliveryPayload(pi);
        return InventoryResponse.from(pi, combined, decodedPass, decodedMailPass);
    }

    private String formatDeliveryPayload(ProductInventory pi) {
        if (pi.getAccountUsername() != null && !pi.getAccountUsername().isBlank()) {
            String pass = pi.getAccountPassword() != null ? decodeSecretSafely(pi.getAccountPassword()) : "";
            String mailPass = pi.getAccountEmailPassword() != null ? decodeSecretSafely(pi.getAccountEmailPassword()) : null;
            return buildCombinedPayload(pi.getAccountUsername(), pass, pi.getAccountEmail(), mailPass);
        }
        return decodeSecretSafely(pi.getSecretPayloadEncrypted());
    }

    private String buildCombinedPayload(String user, String pass, String email, String emailPass) {
        StringBuilder sb = new StringBuilder();
        sb.append("TK: ").append(user).append(" | MK: ").append(pass);
        if (email != null && !email.isBlank()) {
            sb.append(" | Mail: ").append(email);
        }
        if (emailPass != null && !emailPass.isBlank()) {
            sb.append(" | MK Mail: ").append(emailPass);
        }
        return sb.toString();
    }

    private String encodeBase64(String raw) {
        return Base64.getEncoder().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private String decodeSecretSafely(String payload) {
        if (payload == null) {
            return "";
        }
        try {
            return new String(Base64.getDecoder().decode(payload), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            // Dữ liệu seed mẫu có thể lưu dạng plaintext (ví dụ: user:pass chứa ':')
            return payload;
        }
    }
}
