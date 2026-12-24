-- ============================================================================
-- Migration: Bảng lưu tài nguyên chi tiết bên trong từng tài khoản game
-- Hỗ trợ tìm kiếm đa điều kiện (nhân vật, vũ khí, kiếm...) và sắp xếp (gems, cấp, map...)
-- ============================================================================

CREATE TABLE IF NOT EXISTS product_resources (
    resource_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT UNSIGNED NOT NULL,
    resource_key VARCHAR(60) NOT NULL COMMENT 'gems, pulls, characters, weapons, map_progress, level, pity, custom...',
    resource_label VARCHAR(100) NOT NULL COMMENT 'Tên hiển thị: Gems / Nguyên Thạch, Nhân vật 5 sao, Vũ khí...',
    resource_value VARCHAR(500) NOT NULL COMMENT 'Giá trị hiển thị: 45,000 | Ayaka, Raiden | Ánh Sáng Đêm Sương Mù...',
    numeric_value DECIMAL(14, 2) NULL COMMENT 'Giá trị số tự trích xuất để lọc khoảng & sắp xếp',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_product_resources_product
        FOREIGN KEY (product_id) REFERENCES products(product_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_pr_product ON product_resources(product_id);
CREATE INDEX idx_pr_key_numeric ON product_resources(resource_key, numeric_value);
CREATE INDEX idx_pr_key_value ON product_resources(resource_key, resource_value(191));
