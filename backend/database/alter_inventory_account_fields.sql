-- ============================================================================
-- Migration (an toàn khi chạy lại): Thêm 4 cột lưu riêng TK/MK/Email vào product_inventory
-- ============================================================================

USE gamehub;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_inventory' AND COLUMN_NAME = 'account_username');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE product_inventory ADD COLUMN account_username VARCHAR(200) NULL AFTER inventory_code', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_inventory' AND COLUMN_NAME = 'account_password');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE product_inventory ADD COLUMN account_password VARCHAR(255) NULL AFTER account_username', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_inventory' AND COLUMN_NAME = 'account_email');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE product_inventory ADD COLUMN account_email VARCHAR(200) NULL AFTER account_password', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'product_inventory' AND COLUMN_NAME = 'account_email_password');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE product_inventory ADD COLUMN account_email_password VARCHAR(255) NULL AFTER account_email', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
