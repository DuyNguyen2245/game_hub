-- ============================================================
-- GAMEHUB - FULL MYSQL DATABASE (SCHEMA + MIGRATIONS + SEED DATA)
-- Gộp từ: gamehub_mysql.sql + add_product_resources.sql + sample-data.sql
-- Yêu cầu: MySQL 8.0.16+ | Charset: utf8mb4
-- Chạy 1 lần duy nhất trong phpMyAdmin / MySQL Workbench / DBeaver
-- ============================================================

CREATE DATABASE IF NOT EXISTS gamehub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE gamehub;

-- ============================================================
-- PHẦN 1: CẤU TRÚC BẢNG (22 BẢNG + 1 VIEW)
-- ============================================================

-- 1. Roles and users
CREATE TABLE IF NOT EXISTS roles (
  role_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_code     VARCHAR(30) NOT NULL UNIQUE,
  role_name     VARCHAR(80) NOT NULL,
  description   VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  user_id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL COMMENT 'Store BCrypt/Argon2 hash; never store plaintext passwords',
  phone         VARCHAR(25) NULL UNIQUE,
  avatar_url    VARCHAR(500) NULL,
  user_status   ENUM('ACTIVE','LOCKED','PENDING_VERIFICATION') NOT NULL DEFAULT 'ACTIVE',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_status (user_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id     BIGINT UNSIGNED NOT NULL,
  role_id     INT UNSIGNED NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB;

-- 2. Games, product categories, products, images & resources
CREATE TABLE IF NOT EXISTS games (
  game_id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_name     VARCHAR(160) NOT NULL,
  slug          VARCHAR(180) NOT NULL UNIQUE,
  publisher     VARCHAR(160) NULL,
  description   TEXT NULL,
  cover_url     VARCHAR(500) NULL,
  game_status   ENUM('ACTIVE','HIDDEN') NOT NULL DEFAULT 'ACTIVE',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_games_status_name (game_status, game_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_categories (
  category_id     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_name   VARCHAR(100) NOT NULL,
  slug            VARCHAR(120) NOT NULL UNIQUE,
  description     VARCHAR(500) NULL,
  category_status ENUM('ACTIVE','HIDDEN') NOT NULL DEFAULT 'ACTIVE',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  product_id     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id        BIGINT UNSIGNED NOT NULL,
  category_id    BIGINT UNSIGNED NOT NULL,
  sku            VARCHAR(50) NOT NULL UNIQUE,
  product_name   VARCHAR(200) NOT NULL,
  slug           VARCHAR(220) NOT NULL UNIQUE,
  product_type   ENUM('ACCOUNT','GAME_KEY','ITEM_CODE') NOT NULL,
  platform       VARCHAR(80) NULL,
  region         VARCHAR(80) NULL,
  server_name    VARCHAR(100) NULL,
  description    TEXT NULL,
  attributes     JSON NULL COMMENT 'Flexible non-secret attributes',
  price          DECIMAL(12,2) NOT NULL,
  sale_price     DECIMAL(12,2) NULL,
  product_status ENUM('DRAFT','ACTIVE','HIDDEN') NOT NULL DEFAULT 'DRAFT',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_game FOREIGN KEY (game_id) REFERENCES games(game_id),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES product_categories(category_id),
  CONSTRAINT chk_products_price CHECK (price > 0),
  CONSTRAINT chk_products_sale_price CHECK (sale_price IS NULL OR (sale_price > 0 AND sale_price < price)),
  INDEX idx_products_game_status (game_id, product_status),
  INDEX idx_products_category_status (category_id, product_status),
  INDEX idx_products_type_status (product_type, product_status),
  INDEX idx_products_name (product_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_images (
  image_id      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id    BIGINT UNSIGNED NOT NULL,
  image_url     VARCHAR(500) NOT NULL,
  is_primary    BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  INDEX idx_product_images_product_order (product_id, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_resources (
  resource_id    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id     BIGINT UNSIGNED NOT NULL,
  resource_key   VARCHAR(60) NOT NULL COMMENT 'gems, pulls, characters, weapons, map_progress, level, pity, custom',
  resource_label VARCHAR(100) NOT NULL COMMENT 'Tên hiển thị: Gems / Nguyên Thạch, Nhân vật 5 sao, Vũ khí...',
  resource_value VARCHAR(500) NOT NULL COMMENT 'Giá trị hiển thị: 45,000 | Ayaka, Raiden | Ánh Sáng Đêm Sương Mù...',
  numeric_value  DECIMAL(14,2) NULL COMMENT 'Giá trị số tự trích xuất để lọc khoảng & sắp xếp',
  sort_order     INT NOT NULL DEFAULT 0,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_resources_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
  INDEX idx_pr_product (product_id),
  INDEX idx_pr_key_numeric (resource_key, numeric_value),
  INDEX idx_pr_key_value (resource_key, resource_value(191))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS visual_catalog_assets (
  asset_id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_slug      VARCHAR(120) NOT NULL,
  asset_kind     ENUM('CHARACTER','WEAPON') NOT NULL,
  item_name      VARCHAR(160) NOT NULL,
  normalized_key VARCHAR(160) NOT NULL,
  image_url      VARCHAR(600) NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_visual_asset (game_slug, asset_kind, normalized_key),
  INDEX idx_visual_asset_game (game_slug, asset_kind)
) ENGINE=InnoDB;

-- 3. Shopping cart
CREATE TABLE IF NOT EXISTS carts (
  cart_id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT UNSIGNED NOT NULL UNIQUE,
  cart_status   ENUM('ACTIVE','CONVERTED','ABANDONED') NOT NULL DEFAULT 'ACTIVE',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart_items (
  cart_item_id  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id       BIGINT UNSIGNED NOT NULL,
  product_id    BIGINT UNSIGNED NOT NULL,
  quantity      INT UNSIGNED NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(cart_id),
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT uq_cart_product UNIQUE (cart_id, product_id),
  CONSTRAINT chk_cart_item_quantity CHECK (quantity > 0),
  INDEX idx_cart_items_product (product_id)
) ENGINE=InnoDB;

-- 4. Orders, order items & digital inventory
CREATE TABLE IF NOT EXISTS orders (
  order_id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code       VARCHAR(40) NOT NULL UNIQUE,
  user_id          BIGINT UNSIGNED NOT NULL,
  order_status     ENUM('PENDING_PAYMENT','PAID','PROCESSING','COMPLETED','CANCELLED','REFUND_PENDING','REFUNDED') NOT NULL DEFAULT 'PENDING_PAYMENT',
  subtotal         DECIMAL(12,2) NOT NULL,
  discount_total   DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_amount     DECIMAL(12,2) NOT NULL,
  customer_note    VARCHAR(500) NULL,
  payment_deadline DATETIME NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT chk_orders_amounts CHECK (subtotal >= 0 AND discount_total >= 0 AND total_amount >= 0),
  INDEX idx_orders_user_date (user_id, created_at),
  INDEX idx_orders_status_date (order_status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  order_item_id   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id        BIGINT UNSIGNED NOT NULL,
  product_id      BIGINT UNSIGNED NOT NULL,
  sku_snapshot    VARCHAR(50) NOT NULL,
  name_snapshot   VARCHAR(200) NOT NULL,
  unit_price      DECIMAL(12,2) NOT NULL,
  quantity        INT UNSIGNED NOT NULL,
  line_total      DECIMAL(12,2) NOT NULL,
  delivery_status ENUM('WAITING','READY','DELIVERED','FAILED') NOT NULL DEFAULT 'WAITING',
  delivered_at    DATETIME NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT chk_order_items_values CHECK (unit_price >= 0 AND quantity > 0 AND line_total >= 0),
  INDEX idx_order_items_order (order_id),
  INDEX idx_order_items_product (product_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_inventory (
  inventory_id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id               BIGINT UNSIGNED NOT NULL,
  inventory_code           VARCHAR(80) NULL UNIQUE,
  account_username         VARCHAR(200) NULL COMMENT 'Tài khoản đăng nhập / Riot ID',
  account_password         VARCHAR(255) NULL COMMENT 'Mật khẩu tài khoản (Base64)',
  account_email            VARCHAR(200) NULL COMMENT 'Email liên kết (nếu có)',
  account_email_password   VARCHAR(255) NULL COMMENT 'Mật khẩu email (Base64, nếu có)',
  secret_payload_encrypted LONGTEXT NOT NULL,
  display_note             VARCHAR(500) NULL,
  inventory_status         ENUM('AVAILABLE','RESERVED','SOLD','DISABLED') NOT NULL DEFAULT 'AVAILABLE',
  order_item_id            BIGINT UNSIGNED NULL,
  reserved_until           DATETIME NULL,
  sold_at                  DATETIME NULL,
  created_at               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inventory_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT fk_inventory_order_item FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id),
  INDEX idx_inventory_product_status (product_id, inventory_status),
  INDEX idx_inventory_reservation (inventory_status, reserved_until),
  INDEX idx_inventory_order_item (order_item_id)
) ENGINE=InnoDB;

-- Tự động bổ sung 4 cột TK/MK/Email nếu bảng product_inventory đã tồn tại từ bản cũ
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

-- 5. Payments
CREATE TABLE IF NOT EXISTS payments (
  payment_id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id                   BIGINT UNSIGNED NOT NULL,
  order_id                  BIGINT UNSIGNED NULL COMMENT 'NULL for wallet top-up transactions',
  payment_purpose           ENUM('ORDER','WALLET_TOPUP') NOT NULL,
  payment_method            ENUM('BANK_TRANSFER','VNPAY','MOMO','CARD','OTHER') NOT NULL,
  provider_name             VARCHAR(80) NULL,
  provider_transaction_code VARCHAR(150) NULL UNIQUE,
  amount                    DECIMAL(12,2) NOT NULL,
  payment_status            ENUM('PENDING','PAID','FAILED','CANCELLED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  raw_response              JSON NULL,
  paid_at                   DATETIME NULL,
  created_at                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT chk_payments_amount CHECK (amount > 0),
  CONSTRAINT chk_payments_purpose_order CHECK (
    (payment_purpose = 'ORDER' AND order_id IS NOT NULL) OR
    (payment_purpose = 'WALLET_TOPUP' AND order_id IS NULL)
  ),
  INDEX idx_payments_user_date (user_id, created_at),
  INDEX idx_payments_status_date (payment_status, created_at),
  INDEX idx_payments_order (order_id)
) ENGINE=InnoDB;

-- 6. Wallets and wallet transactions
CREATE TABLE IF NOT EXISTS wallets (
  wallet_id     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT UNSIGNED NOT NULL UNIQUE,
  balance       DECIMAL(12,2) NOT NULL DEFAULT 0,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT chk_wallet_balance CHECK (balance >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wallet_transactions (
  wallet_transaction_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  wallet_id             BIGINT UNSIGNED NOT NULL,
  payment_id            BIGINT UNSIGNED NULL,
  order_id              BIGINT UNSIGNED NULL,
  transaction_type      ENUM('TOPUP','ORDER_PAYMENT','REFUND','ADJUSTMENT') NOT NULL,
  direction             ENUM('CREDIT','DEBIT') NOT NULL,
  amount                DECIMAL(12,2) NOT NULL,
  balance_after         DECIMAL(12,2) NOT NULL,
  transaction_status    ENUM('PENDING','SUCCESS','FAILED') NOT NULL DEFAULT 'SUCCESS',
  idempotency_key       VARCHAR(100) NOT NULL UNIQUE,
  description           VARCHAR(500) NULL,
  created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallet_tx_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(wallet_id),
  CONSTRAINT fk_wallet_tx_payment FOREIGN KEY (payment_id) REFERENCES payments(payment_id),
  CONSTRAINT fk_wallet_tx_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT chk_wallet_tx_amount CHECK (amount > 0 AND balance_after >= 0),
  INDEX idx_wallet_tx_wallet_date (wallet_id, created_at),
  INDEX idx_wallet_tx_order (order_id)
) ENGINE=InnoDB;

-- 7. Coupons and redemptions
CREATE TABLE IF NOT EXISTS coupons (
  coupon_id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  coupon_code         VARCHAR(40) NOT NULL UNIQUE,
  description         VARCHAR(255) NULL,
  discount_type       ENUM('PERCENT','FIXED') NOT NULL,
  discount_value      DECIMAL(12,2) NOT NULL,
  minimum_order_value DECIMAL(12,2) NOT NULL DEFAULT 0,
  maximum_discount    DECIMAL(12,2) NULL,
  usage_limit         INT UNSIGNED NULL,
  per_user_limit      INT UNSIGNED NOT NULL DEFAULT 1,
  starts_at           DATETIME NULL,
  expires_at          DATETIME NULL,
  coupon_status       ENUM('ACTIVE','INACTIVE','EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_coupon_discount CHECK (discount_value > 0),
  CONSTRAINT chk_coupon_minimum CHECK (minimum_order_value >= 0),
  INDEX idx_coupons_status_expiry (coupon_status, expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  redemption_id   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  coupon_id       BIGINT UNSIGNED NOT NULL,
  user_id         BIGINT UNSIGNED NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL UNIQUE,
  discount_amount DECIMAL(12,2) NOT NULL,
  redeemed_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_redemptions_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(coupon_id),
  CONSTRAINT fk_redemptions_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_redemptions_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT chk_redemption_discount CHECK (discount_amount >= 0),
  INDEX idx_redemptions_coupon_user (coupon_id, user_id)
) ENGINE=InnoDB;

-- 8. Reviews and favorites
CREATE TABLE IF NOT EXISTS reviews (
  review_id     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id    BIGINT UNSIGNED NOT NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  order_item_id BIGINT UNSIGNED NOT NULL UNIQUE,
  rating        TINYINT UNSIGNED NOT NULL,
  comment       TEXT NULL,
  review_status ENUM('VISIBLE','HIDDEN') NOT NULL DEFAULT 'VISIBLE',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(product_id),
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_reviews_order_item FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id),
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5),
  INDEX idx_reviews_product_status (product_id, review_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS favorites (
  user_id       BIGINT UNSIGNED NOT NULL,
  product_id    BIGINT UNSIGNED NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, product_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_favorites_product FOREIGN KEY (product_id) REFERENCES products(product_id)
) ENGINE=InnoDB;

-- 9. Support tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  ticket_id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_code       VARCHAR(40) NOT NULL UNIQUE,
  user_id           BIGINT UNSIGNED NOT NULL,
  order_id          BIGINT UNSIGNED NULL,
  assigned_staff_id BIGINT UNSIGNED NULL,
  subject           VARCHAR(200) NOT NULL,
  priority          ENUM('LOW','NORMAL','HIGH') NOT NULL DEFAULT 'NORMAL',
  ticket_status     ENUM('OPEN','IN_PROGRESS','RESOLVED','CLOSED') NOT NULL DEFAULT 'OPEN',
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tickets_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_tickets_order FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT fk_tickets_staff FOREIGN KEY (assigned_staff_id) REFERENCES users(user_id),
  INDEX idx_tickets_status_date (ticket_status, created_at),
  INDEX idx_tickets_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ticket_messages (
  message_id      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_id       BIGINT UNSIGNED NOT NULL,
  sender_user_id  BIGINT UNSIGNED NOT NULL,
  message_content TEXT NOT NULL,
  is_internal     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ticket_messages_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets(ticket_id),
  CONSTRAINT fk_ticket_messages_sender FOREIGN KEY (sender_user_id) REFERENCES users(user_id),
  INDEX idx_ticket_messages_ticket_date (ticket_id, created_at)
) ENGINE=InnoDB;

-- 10. Stock summary view
CREATE OR REPLACE VIEW vw_product_stock AS
SELECT
  p.product_id,
  p.sku,
  p.product_name,
  p.product_status,
  COALESCE(SUM(CASE WHEN pi.inventory_status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) AS available_stock,
  COALESCE(SUM(CASE WHEN pi.inventory_status = 'RESERVED' THEN 1 ELSE 0 END), 0) AS reserved_stock,
  COALESCE(SUM(CASE WHEN pi.inventory_status = 'SOLD' THEN 1 ELSE 0 END), 0) AS sold_stock
FROM products p
LEFT JOIN product_inventory pi ON pi.product_id = p.product_id
GROUP BY p.product_id, p.sku, p.product_name, p.product_status;


-- ============================================================
-- PHẦN 2: DỮ LIỆU MẪU (SEED DATA)
-- Mật khẩu chung cho tất cả tài khoản mẫu: matkhau123
-- ============================================================

-- 1. ROLES
INSERT INTO roles (role_code, role_name, description) VALUES
('ADMIN', 'Quản trị viên', 'Quản lý toàn bộ hệ thống'),
('STAFF', 'Nhân viên', 'Xử lý đơn hàng, kho và hỗ trợ khách hàng'),
('CUSTOMER', 'Khách hàng', 'Mua và sử dụng sản phẩm trên website')
ON DUPLICATE KEY UPDATE
  role_name = VALUES(role_name),
  description = VALUES(description);

-- 2. USERS (5 ADMIN + 5 STAFF + 5 CUSTOMER)
INSERT INTO users (full_name, email, password_hash, phone, avatar_url, user_status) VALUES
('Administrator', 'admin@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000001', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin1', 'ACTIVE'),
('Admin Bảo Ngọc', 'admin2@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000002', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin2', 'ACTIVE'),
('Admin Minh Khôi', 'admin3@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000003', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin3', 'ACTIVE'),
('Admin Gia Huy', 'admin4@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000004', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin4', 'ACTIVE'),
('Admin Thanh Tùng', 'admin5@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000005', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin5', 'ACTIVE'),

('Nhân viên Hỗ trợ', 'staff@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000001', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff1', 'ACTIVE'),
('Staff Lan Anh', 'staff2@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000002', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff2', 'ACTIVE'),
('Staff Đức Mạnh', 'staff3@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000003', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff3', 'ACTIVE'),
('Staff Thu Hà', 'staff4@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000004', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff4', 'ACTIVE'),
('Staff Quang Vinh', 'staff5@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000005', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff5', 'ACTIVE'),

('Nguyễn Văn A', 'nguyenvana@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345678', 'https://api.dicebear.com/9.x/avataaars/svg?seed=NguyenVanA', 'ACTIVE'),
('Trần Thị B', 'tranthib@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345679', 'https://api.dicebear.com/9.x/avataaars/svg?seed=TranThiB', 'ACTIVE'),
('Lê Minh C', 'leminhc@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345680', 'https://api.dicebear.com/9.x/avataaars/svg?seed=LeMinhC', 'ACTIVE'),
('Phạm Hoàng D', 'phamhoangd@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345681', 'https://api.dicebear.com/9.x/avataaars/svg?seed=PhamHoangD', 'LOCKED'),
('Đỗ Thảo E', 'dothaoe@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345682', 'https://api.dicebear.com/9.x/avataaars/svg?seed=DoThaoE', 'PENDING_VERIFICATION')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  avatar_url = VALUES(avatar_url),
  user_status = VALUES(user_status);

DELETE ur FROM user_roles ur
JOIN users u ON u.user_id = ur.user_id
WHERE u.email IN ('nguyenvana@example.com','tranthib@example.com','leminhc@example.com','phamhoangd@example.com','dothaoe@example.com');

INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u JOIN roles r ON r.role_code = 'ADMIN'
WHERE u.email IN ('admin@gamehub.com','admin2@gamehub.com','admin3@gamehub.com','admin4@gamehub.com','admin5@gamehub.com');

INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u JOIN roles r ON r.role_code = 'STAFF'
WHERE u.email IN ('staff@gamehub.com','staff2@gamehub.com','staff3@gamehub.com','staff4@gamehub.com','staff5@gamehub.com');

INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id FROM users u JOIN roles r ON r.role_code = 'CUSTOMER'
WHERE u.email IN ('nguyenvana@example.com','tranthib@example.com','leminhc@example.com','phamhoangd@example.com','dothaoe@example.com');

-- 3. GAMES (16 games)
INSERT INTO games (game_name, slug, publisher, description, cover_url, game_status) VALUES
('Genshin Impact', 'genshin-impact', 'HoYoverse', 'Game hành động phiêu lưu thế giới mở.', '/images/games/genshin-impact.png', 'ACTIVE'),
('Zenless Zone Zero', 'zenless-zone-zero', 'HoYoverse', 'Game hành động nhập vai đô thị.', '/images/games/zenless-zone-zero.png', 'ACTIVE'),
('Honkai: Star Rail', 'honkai-star-rail', 'HoYoverse', 'Game nhập vai chiến thuật theo lượt bối cảnh vũ trụ.', '/images/games/honkai-star-rail.png', 'ACTIVE'),
('Wuthering Waves', 'wuthering-waves', 'Kuro Games', 'Game hành động thế giới mở nhịp độ nhanh.', '/images/games/wuthering-waves.png', 'ACTIVE'),
('Arknights: Endfield', 'arknights-endfield', 'Gryphline', 'Game nhập vai hành động thời gian thực 3D kết hợp xây dựng căn cứ thế giới Talos-II.', '/images/games/endfield.png', 'ACTIVE'),
('Blue Archive', 'blue-archive', 'Nexon Games', 'Game nhập vai chiến thuật gacha học đường nổi tiếng tại thành phố Kivotos.', 'https://schaledb.com/images/student/icon/10010.webp', 'ACTIVE'),
('Honkai Impact 3rd', 'honkai-impact-3rd', 'HoYoverse', 'Game hành động chặt chém 3D tốc độ cao với dàn Valkyrie huyền thoại.', 'https://static.wikia.nocookie.net/honkaiimpact3_gamepedia_en/images/f/f3/Herrscher_of_Finality_%28Thumbnail%29.png', 'ACTIVE'),
('Punishing: Gray Raven', 'punishing-gray-raven', 'Kuro Games', 'Game hành động sci-fi chặt chém cực mượt với hệ thống Construct.', 'https://static.wikitide.net/pgrwiki/8/8e/Character-CrimsonWeave-Portrait.png', 'ACTIVE'),
('VALORANT', 'valorant', 'Riot Games', 'Game bắn súng chiến thuật 5v5.', '/images/games/valorant.png', 'ACTIVE'),
('League of Legends', 'league-of-legends', 'Riot Games', 'Game MOBA 5v5 huyền thoại.', '/images/games/league-of-legends.png', 'ACTIVE'),
('Elden Ring', 'elden-ring', 'FromSoftware', 'Game hành động nhập vai thế giới mở đạt GOTY.', '/images/games/elden-ring.png', 'ACTIVE'),
('Cyberpunk 2077', 'cyberpunk-2077', 'CD Projekt Red', 'Game nhập vai hành động bối cảnh tương lai Night City.', '/images/games/cyberpunk-2077.png', 'ACTIVE'),
('Minecraft', 'minecraft', 'Mojang Studios', 'Game sinh tồn sáng tạo thế giới khối vuông.', '/images/games/minecraft.png', 'ACTIVE'),
('Fate/Grand Order', 'fate-grand-order', 'Aniplex', 'Game nhập vai gacha theo lượt nổi tiếng thuộc vũ trụ Fate.', '/images/games/fate-grand-order.png', 'ACTIVE'),
('Arknights', 'arknights', 'Hypergryph', 'Game thủ thành chiến thuật gacha kết hợp cốt truyện hậu tận thế.', '/images/games/arknights.png', 'ACTIVE'),
('Azur Lane', 'azur-lane', 'Yostar', 'Game bắn súng cuộn ngang kết hợp sưu tầm nhân vật gacha.', '/images/games/azur-lane.png', 'ACTIVE')
ON DUPLICATE KEY UPDATE
  game_name = VALUES(game_name),
  publisher = VALUES(publisher),
  description = VALUES(description),
  cover_url = VALUES(cover_url),
  game_status = VALUES(game_status);

-- 4. PRODUCT CATEGORIES
INSERT INTO product_categories (category_name, slug, description, category_status) VALUES
('Tài khoản game', 'tai-khoan-game', 'Tài khoản game kỹ thuật số.', 'ACTIVE'),
('Tài khoản reroll', 'tai-khoan-reroll', 'Tài khoản khởi đầu / reroll.', 'ACTIVE'),
('Tài khoản VIP / Endgame', 'tai-khoan-vip-endgame', 'Tài khoản cấp cao, nhiều nhân vật và skin hiếm.', 'ACTIVE'),
('Mã kích hoạt', 'ma-kich-hoat', 'Key bản quyền kích hoạt game.', 'ACTIVE'),
('Vật phẩm in-game', 'vat-pham-in-game', 'Thẻ tháng, gói nạp, mã quà tặng trong game.', 'ACTIVE')
ON DUPLICATE KEY UPDATE
  category_name = VALUES(category_name),
  category_status = VALUES(category_status);

-- 5. PRODUCTS (17 products)
INSERT INTO products (
  game_id, category_id, sku, product_name, slug, product_type,
  platform, region, server_name, description, attributes,
  price, sale_price, product_status
) VALUES
-- ACCOUNT (6)
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-001', 'Tài khoản Genshin Impact AR58 - C2 Raiden, Furina', 'genshin-ar58-c2-raiden', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Endgame sạch, chưa liên kết SĐT, khám phá 90%.',
 JSON_OBJECT('ar', 58, 'five_star_chars', 15, 'primogems', 3400), 750000.00, 680000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'HSR-ACC-001', 'Tài khoản Honkai: Star Rail TB65 - Full Meta', 'hsr-tb65-full-meta', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Full đội hình meta, clear MoC 12.',
 JSON_OBJECT('trailblaze_level', 65, 'five_star_chars', 14, 'stellar_jade', 4800), 1650000.00, 1490000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'WW-ACC-001', 'Tài khoản Wuthering Waves UL50 - Jiyan + Yinlin', 'wuthering-waves-ul50', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Union Level 50, build sẵn Echo chuẩn.',
 JSON_OBJECT('union_level', 50, 'five_star_chars', 6, 'astrite', 2100), 680000.00, 599000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'valorant'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'VAL-ACC-001', 'Tài khoản VALORANT Ascendant 2 - 18 Skin VIP', 'valorant-ascendant-18-skins', 'ACCOUNT',
 'PC', 'VN', 'AP', 'Đổi mail ngay, có Prime Vandal, Reaver, Oni Phantom.',
 JSON_OBJECT('rank', 'Ascendant 2', 'skins', 18), 1900000.00, 1750000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'league-of-legends'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'LOL-ACC-001', 'Tài khoản LMHT Level 240 - 165 Skin', 'lmht-lv240-165-skins', 'ACCOUNT',
 'PC', 'VN', 'VN', 'Full tướng, nhiều skin Tối Thượng và Huyền Thoại.',
 JSON_OBJECT('level', 240, 'skins', 165, 'rank', 'Diamond IV'), 550000.00, 480000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'arknights'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'AK-ACC-001', 'Tài khoản Arknights Khởi Đầu - 4 Operator 6 Sao', 'arknights-starter-4-six-star', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'EN', 'Tài khoản reroll sạch, sẵn tài nguyên quay banner.',
 JSON_OBJECT('six_star_ops', 4, 'orundum', 18000), 180000.00, 149000.00, 'ACTIVE'),

-- GAME_KEY (5)
((SELECT game_id FROM games WHERE slug = 'elden-ring'), (SELECT category_id FROM product_categories WHERE slug = 'ma-kich-hoat'),
 'ER-KEY-001', 'Key Steam Elden Ring Standard Edition (Global)', 'elden-ring-steam-key', 'GAME_KEY',
 'PC (Steam)', 'GLOBAL', NULL, 'Key bản quyền chính hãng kích hoạt trên Steam.',
 JSON_OBJECT('drm', 'Steam', 'edition', 'Standard'), 990000.00, 789000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'cyberpunk-2077'), (SELECT category_id FROM product_categories WHERE slug = 'ma-kich-hoat'),
 'CP-KEY-001', 'Key Steam Cyberpunk 2077 Standard (Global)', 'cyberpunk-2077-steam-key', 'GAME_KEY',
 'PC (Steam)', 'GLOBAL', NULL, 'Kích hoạt trực tiếp trên Steam, chơi vĩnh viễn.',
 JSON_OBJECT('drm', 'Steam', 'edition', 'Standard'), 990000.00, 690000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'minecraft'), (SELECT category_id FROM product_categories WHERE slug = 'ma-kich-hoat'),
 'MC-KEY-001', 'Key Minecraft Java & Bedrock Edition (PC)', 'minecraft-java-bedrock-key', 'GAME_KEY',
 'PC (Microsoft)', 'GLOBAL', NULL, 'Mã kích hoạt trực tiếp vào tài khoản Microsoft.',
 JSON_OBJECT('drm', 'Microsoft Store', 'edition', 'Java & Bedrock'), 750000.00, 649000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'elden-ring'), (SELECT category_id FROM product_categories WHERE slug = 'ma-kich-hoat'),
 'ER-KEY-002', 'Key Steam Elden Ring: Shadow of the Erdtree DLC', 'elden-ring-dlc-key', 'GAME_KEY',
 'PC (Steam)', 'GLOBAL', NULL, 'Mã kích hoạt bản mở rộng Shadow of the Erdtree.',
 JSON_OBJECT('drm', 'Steam', 'edition', 'DLC'), 690000.00, 599000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'cyberpunk-2077'), (SELECT category_id FROM product_categories WHERE slug = 'ma-kich-hoat'),
 'CP-KEY-002', 'Key Steam Cyberpunk 2077: Phantom Liberty DLC', 'cyberpunk-phantom-liberty-key', 'GAME_KEY',
 'PC (Steam)', 'GLOBAL', NULL, 'Mã kích hoạt DLC Phantom Liberty trên Steam.',
 JSON_OBJECT('drm', 'Steam', 'edition', 'DLC'), 490000.00, 429000.00, 'ACTIVE'),

-- ITEM_CODE (6)
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'HSR-CODE-001', 'Code Thẻ Tiếp Tế Tàu Hòa (30 ngày)', 'hsr-express-supply-pass', 'ITEM_CODE',
 'PC/Mobile', 'GLOBAL', 'All', 'Nhận tổng 3000 Ngọc Ánh Sao trong 30 ngày.',
 JSON_OBJECT('duration_days', 30, 'reward', '3000 Stellar Jade'), 120000.00, 115000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'GEN-CODE-001', 'Code Không Nguyệt Chúc Phúc (30 ngày)', 'genshin-welkin-moon', 'ITEM_CODE',
 'PC/Mobile', 'GLOBAL', 'All', 'Nhận 300 Đá Sáng Thế + 2700 Nguyên Thạch.',
 JSON_OBJECT('duration_days', 30, 'reward', '3000 Primogems'), 120000.00, 112000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'ZZZ-CODE-001', 'Code Hội Viên Inter-Knot (30 ngày)', 'zzz-inter-knot-membership', 'ITEM_CODE',
 'PC/Mobile', 'GLOBAL', 'All', 'Nhận 300 Film Đen + 90 Film Màu mỗi ngày.',
 JSON_OBJECT('duration_days', 30, 'reward', '3000 Polychrome'), 120000.00, 115000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'valorant'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'VAL-CODE-001', 'Code Nạp 1000 VP VALORANT (VN)', 'valorant-1000-vp-code', 'ITEM_CODE',
 'PC', 'VN', 'VN', 'Mã nạp Riot Pin quy đổi 1000 VP tại server VN.',
 JSON_OBJECT('currency', 'VP', 'amount', 1000), 210000.00, 199000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'fate-grand-order'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'FGO-CODE-001', 'Code Gói Nạp 86 Saint Quartz FGO (JP)', 'fgo-86-saint-quartz-jp', 'ITEM_CODE',
 'Mobile', 'JP', 'JP', 'Mã nạp thẻ quà tặng đổi 86 Saint Quartz trên server JP.',
 JSON_OBJECT('currency', 'Saint Quartz', 'amount', 86, 'server', 'JP'), 1250000.00, 1180000.00, 'ACTIVE'),

((SELECT game_id FROM games WHERE slug = 'azur-lane'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'AL-CODE-001', 'Code Thẻ Tháng Trade License Azur Lane', 'azur-lane-trade-license', 'ITEM_CODE',
 'Mobile', 'GLOBAL', 'EN', 'Nhận ngay 500 Gems + Coins, Oil và Wisdom Cube mỗi ngày trong 30 ngày.',
 JSON_OBJECT('duration_days', 30, 'reward', '500 Gems + Daily Cubes'), 195000.00, 179000.00, 'ACTIVE'),

-- ============================================================
-- 50 SẢN PHẨM MẪU MỞ RỘNG (REROLL + ENDGAME + VIP + KEY/CODE)
-- ============================================================
-- Genshin Impact (10)
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'GEN-RR-001', 'Acc Reroll Genshin AR10 - 35,000 Nguyên Thạch + 45 Vé', 'genshin-reroll-35k-gems', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Tài khoản reroll sạch 100%, chưa làm nhiệm vụ cốt truyện, trắng thông tin.',
 JSON_OBJECT('ar', 10, 'primogems', 35000, 'pulls', 45), 95000.00, 79000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'GEN-RR-002', 'Acc Reroll Genshin AR10 - 65,000 Nguyên Thạch + 80 Vé', 'genshin-reroll-65k-gems', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Tài khoản siêu tích nguyên thạch, quay thoải mái 2-3 banner giới hạn.',
 JSON_OBJECT('ar', 10, 'primogems', 65000, 'pulls', 80), 220000.00, 189000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-002', 'Acc Genshin AR55 - Ayaka + Ánh Sáng Đêm Sương Mù + Shenhe', 'genshin-ar55-ayaka-mistsplitter', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Băng chuẩn meta, Ayaka full trấn Ánh Sáng Đêm Sương Mù, map Fontaine còn nhiều rương.',
 JSON_OBJECT('ar', 55, 'primogems', 6200), 690000.00, 599000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-003', 'Acc Genshin AR57 - Hu Tao C1 + Trượng Hộ Ma + Yelan', 'genshin-ar57-hutao-c1-homa', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Hu Tao C1 kèm trấn Trượng Hộ Ma, đi kèm Yelan + Zhongli clear La Hoàn 36 sao nhẹ nhàng.',
 JSON_OBJECT('ar', 57, 'primogems', 4100), 850000.00, 749000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'GEN-ACC-004', 'Acc Genshin AR59 - Neuvillette C1 + Furina + Kazuha', 'genshin-ar59-neuvillette-c1', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Đội hình mạnh nhất hiện tại, Neuvillette C1 có trấn Nghi Thức Dòng Chảy Vĩnh Hằng.',
 JSON_OBJECT('ar', 59, 'primogems', 9500), 1350000.00, 1190000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-005', 'Acc Genshin AR56 - Arlecchino + Trấn Xích Nguyệt + Zhongli', 'genshin-ar56-arlecchino-sig', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Arlecchino có trấn Hình Thái Xích Nguyệt, build thánh di vật chuẩn 85/210 crit.',
 JSON_OBJECT('ar', 56, 'primogems', 5200), 790000.00, 689000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'GEN-ACC-006', 'Acc Genshin AR60 VIP - Full 5 Thần + 8 Vũ Khí Trấn', 'genshin-ar60-vip-full-archon', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Sưu tầm đủ Raiden, Nahida, Furina, Zhongli, Venti cùng 8 vũ khí 5 sao trấn phái.',
 JSON_OBJECT('ar', 60, 'primogems', 14200), 2450000.00, 2190000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-007', 'Acc Genshin AR50 - Xiao + Hòa Phác Diên + Xianyun', 'genshin-ar50-xiao-xianyun', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team FFXX cực mượt, map Sumeru & Fontaine còn hơn 60% để cày nguyên thạch.',
 JSON_OBJECT('ar', 50, 'primogems', 7800), 420000.00, 369000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-008', 'Acc Genshin AR54 - Navia + Chiori + Bàn Nham Kết Lục', 'genshin-ar54-navia-chiori', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Nham công phá cực đã, sở hữu kiếm 5 sao Bàn Nham Kết Lục & Phán Quyết.',
 JSON_OBJECT('ar', 54, 'primogems', 3900), 590000.00, 519000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'GEN-ACC-009', 'Acc Genshin AR52 - Alhaitham + Ánh Lá Phán Quyết + Nahida', 'genshin-ar52-alhaitham-nahida', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Thảo Nở Rộ top meta, Alhaitham cầm kiếm trấn Ánh Lá Phán Quyết.',
 JSON_OBJECT('ar', 52, 'primogems', 8400), 620000.00, 549000.00, 'ACTIVE'),

-- Wuthering Waves (10)
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'WW-RR-001', 'Acc Reroll WuWa UL5 - 25,000 Astrite + 30 Vé Vàng', 'wuwa-reroll-25k-astrite', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Acc khởi đầu trắng thông tin, sẵn lượng lớn Astrite quay nhân vật yêu thích.',
 JSON_OBJECT('union_level', 5, 'astrite', 25000), 65000.00, 49000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'WW-RR-002', 'Acc Reroll WuWa UL8 - 52,000 Astrite + 65 Vé Vàng', 'wuwa-reroll-52k-astrite', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Acc reroll siêu tích Astrite, chưa cày map Rinascita, đổi mail gốc 100%.',
 JSON_OBJECT('union_level', 8, 'astrite', 52000), 145000.00, 119000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'WW-RR-003', 'Acc Reroll WuWa UL10 - 110,000 Astrite + 100 Vé (Siêu Tích)', 'wuwa-reroll-110k-astrite', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Acc tích tài nguyên khủng nhất shop, đủ quay full S6 nhân vật giới hạn.',
 JSON_OBJECT('union_level', 10, 'astrite', 110000), 350000.00, 299000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'WW-ACC-002', 'Acc WuWa UL55 - Jinhsi + Trấn Ages of Harvest + Zhezhi', 'wuwa-ul55-jinhsi-zhezhi', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Jinhsi kèm đại kiếm trấn Ages of Harvest + Zhezhi support chuẩn bài, clear Tháp 30/30.',
 JSON_OBJECT('union_level', 55, 'astrite', 6400), 720000.00, 629000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'WW-ACC-003', 'Acc WuWa UL58 - Changli + Blazing Brilliance + Shorekeeper', 'wuwa-ul58-changli-shorekeeper', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Changli có kiếm trấn Blazing Brilliance, đi kèm healer quốc dân Shorekeeper.',
 JSON_OBJECT('union_level', 58, 'astrite', 8900), 840000.00, 739000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'WW-ACC-004', 'Acc WuWa UL62 VIP - Camellya S2 + Red Spring + Shorekeeper', 'wuwa-ul62-camellya-s2', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Camellya Sequence 2 cầm kiếm trấn Red Spring, Echo full double crit cực đẹp.',
 JSON_OBJECT('union_level', 62, 'astrite', 11500), 1290000.00, 1149000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'WW-ACC-005', 'Acc WuWa UL52 - Xiangli Yao + Verity Handle + Yinlin', 'wuwa-ul52-xiangliyao-yinlin', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Team Lôi hoàn hảo Xiangli Yao + Yinlin cùng 2 vũ khí trấn.',
 JSON_OBJECT('union_level', 52, 'astrite', 4500), 590000.00, 499000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'WW-ACC-006', 'Acc WuWa UL65 Endgame - Full Team Jinhsi, Changli, Camellya, Jiyan', 'wuwa-ul65-endgame-full', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Acc VIP full nhân vật giới hạn và vũ khí trấn, clear mọi content endgame.',
 JSON_OBJECT('union_level', 65, 'astrite', 16800), 2150000.00, 1890000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'WW-ACC-007', 'Acc WuWa UL48 - Carlotta + The Last Dance + Zhezhi', 'wuwa-ul48-carlotta-zhezhi', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Carlotta DPS Băng thế hệ mới kèm trấn The Last Dance + Zhezhi.',
 JSON_OBJECT('union_level', 48, 'astrite', 7200), 760000.00, 669000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'WW-ACC-008', 'Acc WuWa UL60 - Jinhsi + Changli + Stringmaster (Map 100%)', 'wuwa-ul60-jinhsi-changli-map100', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Khám phá map 100%, full dữ liệu Echo Lv25, sẵn sàng trải nghiệm bản mới.',
 JSON_OBJECT('union_level', 60, 'astrite', 9800), 1050000.00, 929000.00, 'ACTIVE'),

-- Honkai: Star Rail (8)
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'HSR-RR-001', 'Acc Reroll HSR TB10 - 40,000 Ngọc Ánh Sao + 50 Vé Vàng', 'hsr-reroll-40k-jade', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Acc reroll sạch, chưa đánh Vũ Trụ Mô Phỏng, đổi mật khẩu & email thoải mái.',
 JSON_OBJECT('trailblaze_level', 10, 'stellar_jade', 40000), 110000.00, 89000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'HSR-RR-002', 'Acc Reroll HSR TB12 - 85,000 Ngọc Ánh Sao + 90 Vé Vàng', 'hsr-reroll-85k-jade', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Siêu tài khoản tích Ngọc Ánh Sao, bảo đảm quay được cả nhân vật lẫn nón trấn.',
 JSON_OBJECT('trailblaze_level', 12, 'stellar_jade', 85000), 260000.00, 219000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'HSR-ACC-002', 'Acc HSR TB60 - Acheron E2 + Nón Trấn + Jiaoqiu', 'hsr-tb60-acheron-e2', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Acheron Tinh Hồn 2 quét sạch Sảnh Đường Lãng Quên & Kể Chuyện Hư Cấu.',
 JSON_OBJECT('trailblaze_level', 60, 'stellar_jade', 7500), 1150000.00, 999000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'HSR-ACC-003', 'Acc HSR TB62 - Firefly E2 + Ruan Mei + Lingsha', 'hsr-tb62-firefly-e2', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Siêu Phá Vỡ hoàn chỉnh, Firefly E2 kèm nón trấn Giấc Mộng Nên Dừng Ở Đâu.',
 JSON_OBJECT('trailblaze_level', 62, 'stellar_jade', 6200), 1250000.00, 1090000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'HSR-ACC-004', 'Acc HSR TB68 - Feixiao + Robin + Aventurine + Topaz', 'hsr-tb68-feixiao-fua', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Đội hình Đánh Theo Sau (FUA) VIP full 4 nhân vật 5 sao và nón ánh sáng trấn.',
 JSON_OBJECT('trailblaze_level', 68, 'stellar_jade', 10400), 1590000.00, 1390000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'HSR-ACC-005', 'Acc HSR TB55 - Kafka + Black Swan + Huohuo (Team DoT)', 'hsr-tb55-kafka-dot', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team sát thương duy trì (DoT) build sẵn di vật chuẩn tốc độ.',
 JSON_OBJECT('trailblaze_level', 55, 'stellar_jade', 5100), 640000.00, 559000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'HSR-ACC-006', 'Acc HSR TB70 VIP - 18 Tướng 5★ + 10 Nón Ánh Sáng Trấn', 'hsr-tb70-vip-18-chars', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Acc cá voi cấp tối đa TB70, đủ mọi đội hình meta, full sao mọi chế độ.',
 JSON_OBJECT('trailblaze_level', 70, 'stellar_jade', 19200), 2890000.00, 2590000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-star-rail'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'HSR-ACC-007', 'Acc HSR TB58 - Sunday + Jing Yuan + Aventurine', 'hsr-tb58-sunday-jingyuan', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team triệu hồi cùng Sunday trấn, dễ chơi và sẵn tài nguyên đón bản 3.x.',
 JSON_OBJECT('trailblaze_level', 58, 'stellar_jade', 8300), 750000.00, 649000.00, 'ACTIVE'),

-- Zenless Zone Zero (6)
((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'ZZZ-RR-001', 'Acc Reroll ZZZ IK10 - 28,000 Polychrome + 40 Băng Mã Hóa', 'zzz-reroll-28k-poly', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Tài khoản ZZZ reroll trắng thông tin, sẵn 28k Film Màu quay nhân vật S.',
 JSON_OBJECT('ik', 10, 'polychrome', 28000), 85000.00, 69000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'ZZZ-RR-002', 'Acc Reroll ZZZ IK15 - 60,000 Polychrome + 70 Băng Mã Hóa', 'zzz-reroll-60k-poly', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Tài khoản siêu tích Polychrome, thoải mái lấy nhân vật S + W-Engine trấn.',
 JSON_OBJECT('ik', 15, 'polychrome', 60000), 195000.00, 169000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'ZZZ-ACC-001', 'Acc ZZZ IK50 - Ellen Joe + W-Engine Trấn + Lycaon', 'zzz-ik50-ellen-lycaon', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Băng hoàn chỉnh Ellen Joe + Lycaon + Soukaku M6, clear Shiyu Defense S.',
 JSON_OBJECT('ik', 50, 'polychrome', 4600), 650000.00, 569000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'ZZZ-ACC-002', 'Acc ZZZ IK54 - Jane Doe + Burnice + Caesar King', 'zzz-ik54-jane-burnice-caesar', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Dị Thường mạnh nhất ZZZ: Jane Doe + Burnice kèm khiên bất tử Caesar.',
 JSON_OBJECT('ik', 54, 'polychrome', 7100), 980000.00, 869000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'ZZZ-ACC-003', 'Acc ZZZ IK58 VIP - Miyabi M2 + Hailstorm Shrine + Yanagi', 'zzz-ik58-miyabi-m2-vip', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Miyabi Mindscape 2 cầm W-Engine trấn Hailstorm Shrine + Yanagi, sát thương cực khủng.',
 JSON_OBJECT('ik', 58, 'polychrome', 12400), 1590000.00, 1399000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'zenless-zone-zero'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'ZZZ-ACC-004', 'Acc ZZZ IK48 - Zhu Yuan + Qingyi + Nicole M6', 'zzz-ik48-zhuyuan-qingyi', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Team Ether cực gọn, build sẵn Đĩa Nhạc chuẩn cho Zhu Yuan.',
 JSON_OBJECT('ik', 48, 'polychrome', 5300), 540000.00, 469000.00, 'ACTIVE'),

-- VALORANT (4)
((SELECT game_id FROM games WHERE slug = 'valorant'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'VAL-ACC-002', 'Acc VALORANT Gold 3 - Kuronami Vandal + Prelude to Chaos', 'valorant-gold3-kuronami', 'ACCOUNT',
 'PC', 'VN', 'AP', 'Acc sạch đổi mail gốc, sở hữu Kuronami Vandal & Prelude to Chaos Vandal.',
 JSON_OBJECT('rank', 'Gold 3', 'skins', 7), 890000.00, 769000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'valorant'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'VAL-ACC-003', 'Acc VALORANT Platinum 2 - 10 Skin VIP + Dao Xenohunter', 'valorant-plat2-xenohunter', 'ACCOUNT',
 'PC', 'VN', 'AP', 'Sở hữu Dao Xenohunter quốc dân cùng Prime Vandal, Recon Phantom, Kuronami.',
 JSON_OBJECT('rank', 'Platinum 2', 'skins', 10), 1250000.00, 1090000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'valorant'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'VAL-ACC-004', 'Acc VALORANT Diamond 3 - 25 Skin + Champions 2023 Bundle', 'valorant-dia3-champions2023', 'ACCOUNT',
 'PC', 'VN', 'AP', 'Gói giới hạn Champions 2023 Vandal + Kunai, kèm 25 skin súng nâng cấp full hiệu ứng.',
 JSON_OBJECT('rank', 'Diamond 3', 'skins', 25), 2650000.00, 2390000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'valorant'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'VAL-ACC-005', 'Acc VALORANT Immortal 1 - 35 Skin VIP + 8 Dao Xịn', 'valorant-immortal-35-skins', 'ACCOUNT',
 'PC', 'VN', 'AP', 'Acc rank cao Immortal 1, bộ sưu tập 8 dao VIP (RGX Katana, Kuronami, Reaver Karambit).',
 JSON_OBJECT('rank', 'Immortal 1', 'skins', 35), 3490000.00, 3190000.00, 'ACTIVE'),

-- League of Legends (3)
((SELECT game_id FROM games WHERE slug = 'league-of-legends'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'LOL-ACC-002', 'Acc LMHT Rank Emerald II - 95 Skin + Yasuo Ma Kiếm', 'lmht-emerald2-95-skins', 'ACCOUNT',
 'PC', 'VN', 'VN', 'Tài khoản trắng thông tin, khung Lục Bảo, có Yasuo Ma Kiếm & Lee Sin Quyền Thái.',
 JSON_OBJECT('level', 165, 'skins', 95), 350000.00, 299000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'league-of-legends'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'LOL-ACC-003', 'Acc LMHT Rank Master - 220 Skin + 4 Skin Tối Thượng', 'lmht-master-220-skins', 'ACCOUNT',
 'PC', 'VN', 'VN', 'Full tướng, 4 trang phục Tối Thượng (Lux, Ezreal, Udyr, MF), rank Cao Thủ.',
 JSON_OBJECT('level', 380, 'skins', 220), 1150000.00, 990000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'league-of-legends'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'LOL-ACC-004', 'Acc LMHT Rank Gold I - 60 Skin + Full Tướng Giá Rẻ', 'lmht-gold1-60-skins', 'ACCOUNT',
 'PC', 'VN', 'VN', 'Thích hợp leo rank cùng bạn bè, đủ toàn bộ tướng và 60 skin đẹp.',
 JSON_OBJECT('level', 120, 'skins', 60), 220000.00, 179000.00, 'ACTIVE'),

-- Arknights (3)
((SELECT game_id FROM games WHERE slug = 'arknights'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'AK-RR-001', 'Acc Reroll Arknights - 60,000 Orundum + 50 Vé Headhunting', 'arknights-reroll-60k-orundum', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'EN', 'Acc starter siêu nhiều Orundum, map mới qua 0-1, đổi mail Yostar dễ dàng.',
 JSON_OBJECT('orundum', 60000, 'pulls', 50), 160000.00, 129000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'arknights'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'AK-ACC-002', 'Acc Arknights Lv95 - Wišadel + Texas Alter + Mlynar + Surtr', 'arknights-lv95-wisadel-meta', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'EN', 'Đủ bộ tứ siêu đẳng phá đảo mọi màn chơi khó, nhiều skin Live2D.',
 JSON_OBJECT('level', 95, 'orundum', 12000), 750000.00, 649000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'arknights'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'AK-ACC-003', 'Acc Arknights Lv115 VIP - 42 Operator 6★ Full Limited', 'arknights-lv115-vip-42-6star', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'EN', 'Tài khoản kỳ cựu 42 tướng 6 sao, full Limited, sẵn tài nguyên nâng cấp M3.',
 JSON_OBJECT('level', 115, 'orundum', 24000), 1690000.00, 1490000.00, 'ACTIVE'),

-- Fate/Grand Order (2)
((SELECT game_id FROM games WHERE slug = 'fate-grand-order'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'FGO-RR-001', 'Acc Reroll FGO JP - 2,400 Saint Quartz + 80 Summon Tickets', 'fgo-jp-reroll-2400sq', 'ACCOUNT',
 'Mobile', 'JP', 'JP', 'Tài khoản JP khởi đầu Fuyuki, sẵn 2400 SQ + 80 vé quay kèm nhiều táo vàng.',
 JSON_OBJECT('sq', 2400, 'tickets', 80), 180000.00, 149000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'fate-grand-order'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'FGO-ACC-001', 'Acc FGO JP Endgame - Castoria + Oberon + Morgan + Koyanskaya', 'fgo-jp-endgame-full-support', 'ACCOUNT',
 'Mobile', 'JP', 'JP', 'Full bộ 3 Support mạnh nhất FGO (Castoria, Oberon, Koyanskaya) + Morgan NP2.',
 JSON_OBJECT('sq', 350, 'ssr', 22), 950000.00, 829000.00, 'ACTIVE'),

-- Azur Lane (2)
((SELECT game_id FROM games WHERE slug = 'azur-lane'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'AL-RR-001', 'Acc Reroll Azur Lane EN - 600 Wisdom Cubes + 2,500 Gems', 'azur-lane-reroll-600-cubes', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'EN', 'Sẵn 600 Cube + 2500 Gems mua nhẫn cưới & mở dock thoải mái.',
 JSON_OBJECT('cubes', 600, 'gems', 2500), 140000.00, 115000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'azur-lane'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'AL-ACC-001', 'Acc Azur Lane Lv110 VIP - Full 8 Tàu UR (New Jersey, Shinano, Musashi)', 'azur-lane-lv110-vip-8ur', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'EN', 'Bộ sưu tập 8 tàu UR max Limit Break, 450 slot dock, nhiều skin L2D.',
 JSON_OBJECT('level', 110, 'gems', 4200), 1250000.00, 1090000.00, 'ACTIVE'),

-- Game Key & Item Code bổ sung (2)
((SELECT game_id FROM games WHERE slug = 'elden-ring'), (SELECT category_id FROM product_categories WHERE slug = 'ma-kich-hoat'),
 'ER-KEY-003', 'Key Steam Elden Ring: Shadow of the Erdtree Edition (Game + DLC)', 'elden-ring-sote-edition-key', 'GAME_KEY',
 'PC (Steam)', 'GLOBAL', NULL, 'Combo bao gồm game gốc Elden Ring + DLC Shadow of the Erdtree kích hoạt Steam.',
 JSON_OBJECT('drm', 'Steam', 'edition', 'Complete'), 1490000.00, 1249000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'vat-pham-in-game'),
 'GEN-CODE-002', 'Code Gói Nạp 6480 Đá Sáng Thế Genshin Impact (Global)', 'genshin-6480-genesis-code', 'ITEM_CODE',
 'PC/Mobile', 'GLOBAL', 'All', 'Mã nạp trực tiếp 6480 Đá Sáng Thế (nhân đôi lần đầu thành 12,960 đá).',
 JSON_OBJECT('currency', 'Genesis Crystals', 'amount', 6480), 2190000.00, 1890000.00, 'ACTIVE'),

-- ============================================================
-- TÀI KHOẢN MỞ RỘNG CHO 4 GAME MỚI + BỔ SUNG FGO / WUWA / GENSHIN / HSR
-- ============================================================
-- Arknights: Endfield (3)
((SELECT game_id FROM games WHERE slug = 'arknights-endfield'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'EF-RR-001', 'Acc Reroll Arknights: Endfield - 32,000 Oroberyl + 45 Vé Quay', 'endfield-reroll-32k-oroberyl', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Tài khoản khởi đầu Talos-II trắng thông tin, sẵn 32k Oroberyl roll banner ra mắt.',
 JSON_OBJECT('level', 8, 'oroberyl', 32000, 'pulls', 45), 115000.00, 89000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'arknights-endfield'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'EF-ACC-001', 'Acc Endfield Lv45 - Laevatain + Perlica + Chen Qianyu + Vũ Khí Trấn', 'endfield-lv45-laevatain-perlica', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Đội hình 6 sao mở đầu siêu mạnh, căn cứ sản xuất AIC tự động hóa gần tối đa.',
 JSON_OBJECT('level', 45, 'oroberyl', 9600), 690000.00, 589000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'arknights-endfield'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'EF-ACC-002', 'Acc Endfield Lv60 VIP - Full Đội Hình 6★ (Laevatain, Yvonne, Gilberta, Ember)', 'endfield-lv60-vip-full6star', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Acc endgame VIP sở hữu đủ 6 Operator 6 sao kèm vũ khí trấn và 18,500 Oroberyl.',
 JSON_OBJECT('level', 60, 'oroberyl', 18500), 1650000.00, 1450000.00, 'ACTIVE'),

-- Blue Archive (3)
((SELECT game_id FROM games WHERE slug = 'blue-archive'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'BA-RR-001', 'Acc Reroll Blue Archive Global - 72,000 Pyroxene + 60 Vé Quay', 'blue-archive-reroll-72k-pyro', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'Asia', 'Acc reroll siêu tích Pyroxene (đủ 3 spark), chưa cày Story & MomoTalk.',
 JSON_OBJECT('level', 10, 'pyroxene', 72000, 'pulls', 60), 140000.00, 109000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'blue-archive'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'BA-ACC-001', 'Acc Blue Archive Lv82 - Mika + Shiroko Terror + Hoshino Armed + Himari', 'blue-archive-lv82-mika-shiroko', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'Asia', 'Đủ dàn Fest Limited mạnh nhất (Mika, Kuroko, Hoshino Armed), clear Insane/Torment dễ dàng.',
 JSON_OBJECT('level', 82, 'pyroxene', 24000), 790000.00, 689000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'blue-archive'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'BA-ACC-002', 'Acc Blue Archive Lv90 VIP - Full Fest Limited + Kisaki + Ako + Dress Hina', 'blue-archive-lv90-vip-full-fest', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'Asia', 'Acc top server Lv90, đủ toàn bộ học sinh Fest & Support meta UE50, sẵn 36k Pyroxene.',
 JSON_OBJECT('level', 90, 'pyroxene', 36000), 1790000.00, 1550000.00, 'ACTIVE'),

-- Honkai Impact 3rd (2)
((SELECT game_id FROM games WHERE slug = 'honkai-impact-3rd'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'HI3-RR-001', 'Acc Reroll Honkai Impact 3rd SEA - 48,000 Crystals + 35 Thẻ Tiếp Tế', 'hi3-reroll-48k-crystals', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Acc khởi đầu sạch sẽ, sẵn 48k Pha Lê roll Fullset Valkyrie Phần 2.',
 JSON_OBJECT('level', 20, 'crystals', 48000), 150000.00, 119000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'honkai-impact-3rd'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'HI3-ACC-001', 'Acc HI3 Lv88 VIP - Bộ 3 Herrscher (Finality, Origin, Truth) + Songque + Thelema Fullset', 'hi3-lv88-vip-herrscher-part2', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Acc endgame trụ Sen Đỏ / Nirvana, full vũ khí trấn PRI-ARM & vết thánh chuẩn.',
 JSON_OBJECT('level', 88, 'crystals', 14500), 1450000.00, 1280000.00, 'ACTIVE'),

-- Punishing: Gray Raven (2)
((SELECT game_id FROM games WHERE slug = 'punishing-gray-raven'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-reroll'),
 'PGR-RR-001', 'Acc Reroll PGR Global - 35,000 Black Cards + 25 Vé Vàng', 'pgr-reroll-35k-bc', 'ACCOUNT',
 'PC/Mobile', 'GLOBAL', 'Asia-Pacific', 'Acc khởi đầu sạch 100%, đủ Black Cards lấy Construct S + vũ khí 6 sao trấn.',
 JSON_OBJECT('level', 15, 'bc', 35000), 130000.00, 99000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'punishing-gray-raven'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'PGR-ACC-001', 'Acc PGR Lv112 VIP - Alpha Crimson Weave SS + Bianca Stigmata + Lamia + Qu Shukra', 'pgr-lv112-vip-alpha-cw', 'ACCOUNT',
 'PC/Mobile', 'GLOBAL', 'Asia-Pacific', 'Đủ 4 team nguyên tố meta (Lôi, Vật Lý, Ám, Băng) đều có vũ khí 6★ trấn + CUB.',
 JSON_OBJECT('level', 112, 'bc', 16200), 1350000.00, 1190000.00, 'ACTIVE'),

-- Bổ sung thêm acc FGO (3) để bảng chọn Servant cực phong phú như ảnh mẫu
((SELECT game_id FROM games WHERE slug = 'fate-grand-order'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'FGO-ACC-002', 'Acc FGO JP - Jeanne d''Arc (Alter) + Gilgamesh + Merlin + Scáthach-Skadi', 'fgo-jp-jalter-gilgamesh-merlin', 'ACCOUNT',
 'Mobile', 'JP', 'JP', 'Acc FGO chuẩn đội hình Buster & Quick, sẵn 1,100 Saint Quartz & 45 vé quay.',
 JSON_OBJECT('sq', 1100, 'ssr', 12), 590000.00, 499000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'fate-grand-order'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'FGO-ACC-003', 'Acc FGO JP VIP - Space Ishtar + Arjuna (Alter) + Kama + Mordred + Ozymandias', 'fgo-jp-vip-spishtar-arjuna', 'ACCOUNT',
 'Mobile', 'JP', 'JP', 'Full dàn DPS đa hệ farm 3-turn siêu tốc, kèm Castoria & Oberon, 920 SQ.',
 JSON_OBJECT('sq', 920, 'ssr', 28), 1490000.00, 1290000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'fate-grand-order'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-game'),
 'FGO-ACC-004', 'Acc FGO NA - Altria Pendragon + Ishtar + Karna + Zhuge Liang (Waver) + Tamamo', 'fgo-na-altria-ishtar-waver', 'ACCOUNT',
 'Mobile', 'GLOBAL', 'NA', 'Tài khoản server NA tiếng Anh, có sẵn Waver + Tamamo + Edmond Dantès, 680 SQ.',
 JSON_OBJECT('sq', 680, 'ssr', 14), 680000.00, 579000.00, 'ACTIVE'),

-- Bổ sung thêm 2 acc hot cho Genshin & Wuthering Waves
((SELECT game_id FROM games WHERE slug = 'genshin-impact'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'GEN-ACC-010', 'Acc Genshin AR58 - Furina C2 + Neuvillette + Kazuha + Raiden + 22,000 Gems', 'genshin-ar58-furina-c2-22k', 'ACCOUNT',
 'PC/Mobile', 'ASIA', 'Asia', 'Furina C2 gánh mọi đội hình, đi kèm Neuvillette & Raiden, còn sẵn 22,000 Nguyên Thạch.',
 JSON_OBJECT('ar', 58, 'primogems', 22000), 1490000.00, 1290000.00, 'ACTIVE'),
((SELECT game_id FROM games WHERE slug = 'wuthering-waves'), (SELECT category_id FROM product_categories WHERE slug = 'tai-khoan-vip-endgame'),
 'WW-ACC-009', 'Acc WuWa UL63 - Carlotta S2 + Camellya + Shorekeeper + 28,000 Astrite', 'wuwa-ul63-carlotta-s2-28k', 'ACCOUNT',
 'PC/Mobile', 'SEA', 'SEA', 'Carlotta S2 + trấn The Last Dance kèm Camellya + Red Spring, còn dư 28k Astrite.',
 JSON_OBJECT('union_level', 63, 'astrite', 28000), 1590000.00, 1390000.00, 'ACTIVE')
ON DUPLICATE KEY UPDATE
  product_name = VALUES(product_name),
  price = VALUES(price),
  sale_price = VALUES(sale_price),
  product_status = VALUES(product_status);

-- 6. PRODUCT IMAGES
DELETE FROM product_images;

INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
SELECT p.product_id, g.cover_url, TRUE, 1
FROM products p
JOIN games g ON g.game_id = p.game_id;

-- 7. PRODUCT RESOURCES (Tài nguyên mẫu cho 6 tài khoản để test lọc/sort ngay)
INSERT INTO product_resources (product_id, resource_key, resource_label, resource_value, numeric_value, sort_order)
SELECT p.product_id, r.rkey, r.rlabel, r.rval, r.rnum, r.sord
FROM (
  -- Genshin AR58
  SELECT 'GEN-ACC-001' AS sku, 'characters' AS rkey, 'Nhân vật 5★' AS rlabel, 'Raiden Shogun C2, Furina, Kazuha, Nahida, Ayaka' AS rval, 5 AS rnum, 0 AS sord
  UNION ALL SELECT 'GEN-ACC-001', 'weapons', 'Vũ khí / Kiếm 5★', 'Ánh Sáng Đêm Sương Mù, Đoạn Thảo Trường Đao, Trượng Hộ Ma', 3, 1
  UNION ALL SELECT 'GEN-ACC-001', 'gems', 'Nguyên Thạch (Gems)', '3,400', 3400, 2
  UNION ALL SELECT 'GEN-ACC-001', 'map_progress', 'Tiến trình Map', '90% toàn bộ khu vực', 90, 3
  UNION ALL SELECT 'GEN-ACC-001', 'level', 'Cấp AR', 'AR 58', 58, 4

  -- HSR TB65
  UNION ALL SELECT 'HSR-ACC-001', 'characters', 'Nhân vật 5★', 'Acheron, Firefly, Ruan Mei, Aventurine, Robin', 5, 0
  UNION ALL SELECT 'HSR-ACC-001', 'weapons', 'Nón Ánh Sáng 5★', 'Dọc Theo Bờ Biển Đã Qua, Giấc Mộng Nên Dừng Ở Đâu', 2, 1
  UNION ALL SELECT 'HSR-ACC-001', 'gems', 'Ngọc Ánh Sao (Gems)', '4,800', 4800, 2
  UNION ALL SELECT 'HSR-ACC-001', 'level', 'Cấp Khai Phá', 'TB 65', 65, 3
  UNION ALL SELECT 'HSR-ACC-001', 'map_progress', 'Tiến trình Map', '95% Penacony & Luofu', 95, 4

  -- Wuthering Waves UL50
  UNION ALL SELECT 'WW-ACC-001', 'characters', 'Nhân vật 5★', 'Jiyan, Yinlin, Verina, Calcharo', 4, 0
  UNION ALL SELECT 'WW-ACC-001', 'weapons', 'Vũ khí 5★', 'Verdant Summit, Stringmaster', 2, 1
  UNION ALL SELECT 'WW-ACC-001', 'gems', 'Astrite (Gems)', '2,100', 2100, 2
  UNION ALL SELECT 'WW-ACC-001', 'level', 'Union Level', 'UL 50', 50, 3
  UNION ALL SELECT 'WW-ACC-001', 'map_progress', 'Tiến trình Map', '80% Jinzhou', 80, 4

  -- Arknights Reroll
  UNION ALL SELECT 'AK-ACC-001', 'gems', 'Orundum (Gems)', '18,000', 18000, 0
  UNION ALL SELECT 'AK-ACC-001', 'pulls', 'Vé quay', '30 vé Headhunting', 30, 1
  UNION ALL SELECT 'AK-ACC-001', 'characters', 'Operator 6★', 'Surtr, SilverAsh, Eyjafjalla, Mountain', 4, 2
  UNION ALL SELECT 'AK-ACC-001', 'map_progress', 'Tiến trình Map', '10% (Reroll sạch)', 10, 3

  -- VALORANT
  UNION ALL SELECT 'VAL-ACC-001', 'weapons', 'Skin súng nổi bật', 'Prime Vandal, Reaver Vandal, Oni Phantom', 3, 0
  UNION ALL SELECT 'VAL-ACC-001', 'custom', 'Rank hiện tại', 'Ascendant 2', NULL, 1

  -- LoL
  UNION ALL SELECT 'LOL-ACC-001', 'level', 'Cấp độ tài khoản', 'Level 240', 240, 0
  UNION ALL SELECT 'LOL-ACC-001', 'custom', 'Số lượng Skin', '165 Skin (nhiều Tối Thượng & Huyền Thoại)', 165, 1

  -- ===== TÀI NGUYÊN CHO 48 ACC MẪU MỚI =====
  -- Genshin (10)
  UNION ALL SELECT 'GEN-RR-001', 'gems', 'Nguyên Thạch (Gems)', '35,000', 35000, 0
  UNION ALL SELECT 'GEN-RR-001', 'pulls', 'Vé quay giới hạn', '45 vé', 45, 1
  UNION ALL SELECT 'GEN-RR-001', 'level', 'Cấp AR', 'AR 10', 10, 2
  UNION ALL SELECT 'GEN-RR-001', 'map_progress', 'Tiến trình Map', '5% (Reroll trắng)', 5, 3

  UNION ALL SELECT 'GEN-RR-002', 'gems', 'Nguyên Thạch (Gems)', '65,000', 65000, 0
  UNION ALL SELECT 'GEN-RR-002', 'pulls', 'Vé quay giới hạn', '80 vé', 80, 1
  UNION ALL SELECT 'GEN-RR-002', 'level', 'Cấp AR', 'AR 10', 10, 2
  UNION ALL SELECT 'GEN-RR-002', 'map_progress', 'Tiến trình Map', '8% (Reroll trắng)', 8, 3

  UNION ALL SELECT 'GEN-ACC-002', 'characters', 'Nhân vật 5★', 'Ayaka, Shenhe, Kazuha, Kokomi', 4, 0
  UNION ALL SELECT 'GEN-ACC-002', 'weapons', 'Vũ khí / Kiếm 5★', 'Ánh Sáng Đêm Sương Mù, Hủy Diệt', 2, 1
  UNION ALL SELECT 'GEN-ACC-002', 'gems', 'Nguyên Thạch (Gems)', '6,200', 6200, 2
  UNION ALL SELECT 'GEN-ACC-002', 'level', 'Cấp AR', 'AR 55', 55, 3
  UNION ALL SELECT 'GEN-ACC-002', 'map_progress', 'Tiến trình Map', '72% toàn map', 72, 4

  UNION ALL SELECT 'GEN-ACC-003', 'characters', 'Nhân vật 5★', 'Hu Tao C1, Yelan, Zhongli, Furina', 4, 0
  UNION ALL SELECT 'GEN-ACC-003', 'weapons', 'Vũ khí / Kiếm 5★', 'Trượng Hộ Ma, Nhược Thủy', 2, 1
  UNION ALL SELECT 'GEN-ACC-003', 'gems', 'Nguyên Thạch (Gems)', '4,100', 4100, 2
  UNION ALL SELECT 'GEN-ACC-003', 'level', 'Cấp AR', 'AR 57', 57, 3
  UNION ALL SELECT 'GEN-ACC-003', 'map_progress', 'Tiến trình Map', '84% toàn map', 84, 4

  UNION ALL SELECT 'GEN-ACC-004', 'characters', 'Nhân vật 5★', 'Neuvillette C1, Furina, Kazuha, Baizhu, Zhongli', 5, 0
  UNION ALL SELECT 'GEN-ACC-004', 'weapons', 'Vũ khí / Kiếm 5★', 'Nghi Thức Dòng Chảy Vĩnh Hằng, Ánh Sáng Đêm Sương Mù, Lời Thề Tự Do Cổ Xưa', 3, 1
  UNION ALL SELECT 'GEN-ACC-004', 'gems', 'Nguyên Thạch (Gems)', '9,500', 9500, 2
  UNION ALL SELECT 'GEN-ACC-004', 'level', 'Cấp AR', 'AR 59', 59, 3
  UNION ALL SELECT 'GEN-ACC-004', 'map_progress', 'Tiến trình Map', '94% toàn map', 94, 4

  UNION ALL SELECT 'GEN-ACC-005', 'characters', 'Nhân vật 5★', 'Arlecchino, Zhongli, Yelan, Kazuha', 4, 0
  UNION ALL SELECT 'GEN-ACC-005', 'weapons', 'Vũ khí / Kiếm 5★', 'Hình Thái Xích Nguyệt, Trượng Hộ Ma', 2, 1
  UNION ALL SELECT 'GEN-ACC-005', 'gems', 'Nguyên Thạch (Gems)', '5,200', 5200, 2
  UNION ALL SELECT 'GEN-ACC-005', 'level', 'Cấp AR', 'AR 56', 56, 3
  UNION ALL SELECT 'GEN-ACC-005', 'map_progress', 'Tiến trình Map', '78% toàn map', 78, 4

  UNION ALL SELECT 'GEN-ACC-006', 'characters', 'Nhân vật 5★', 'Raiden Shogun, Nahida, Furina, Zhongli, Venti, Neuvillette, Arlecchino, Ayaka', 8, 0
  UNION ALL SELECT 'GEN-ACC-006', 'weapons', 'Vũ khí / Kiếm 5★', 'Ánh Sáng Đêm Sương Mù, Đoạn Thảo Trường Đao, Trượng Hộ Ma, Bàn Nham Kết Lục, Hình Thái Xích Nguyệt', 5, 1
  UNION ALL SELECT 'GEN-ACC-006', 'gems', 'Nguyên Thạch (Gems)', '14,200', 14200, 2
  UNION ALL SELECT 'GEN-ACC-006', 'level', 'Cấp AR', 'AR 60', 60, 3
  UNION ALL SELECT 'GEN-ACC-006', 'map_progress', 'Tiến trình Map', '98% toàn map', 98, 4

  UNION ALL SELECT 'GEN-ACC-007', 'characters', 'Nhân vật 5★', 'Xiao, Xianyun, Furina', 3, 0
  UNION ALL SELECT 'GEN-ACC-007', 'weapons', 'Vũ khí / Kiếm 5★', 'Hòa Phác Diên, Dư Âm Tiếng Hạc', 2, 1
  UNION ALL SELECT 'GEN-ACC-007', 'gems', 'Nguyên Thạch (Gems)', '7,800', 7800, 2
  UNION ALL SELECT 'GEN-ACC-007', 'level', 'Cấp AR', 'AR 50', 50, 3
  UNION ALL SELECT 'GEN-ACC-007', 'map_progress', 'Tiến trình Map', '45% toàn map', 45, 4

  UNION ALL SELECT 'GEN-ACC-008', 'characters', 'Nhân vật 5★', 'Navia, Chiori, Zhongli', 3, 0
  UNION ALL SELECT 'GEN-ACC-008', 'weapons', 'Vũ khí / Kiếm 5★', 'Bàn Nham Kết Lục, Phán Quyết', 2, 1
  UNION ALL SELECT 'GEN-ACC-008', 'gems', 'Nguyên Thạch (Gems)', '3,900', 3900, 2
  UNION ALL SELECT 'GEN-ACC-008', 'level', 'Cấp AR', 'AR 54', 54, 3
  UNION ALL SELECT 'GEN-ACC-008', 'map_progress', 'Tiến trình Map', '68% toàn map', 68, 4

  UNION ALL SELECT 'GEN-ACC-009', 'characters', 'Nhân vật 5★', 'Alhaitham, Nahida, Yelan, Kuki Shinobu', 4, 0
  UNION ALL SELECT 'GEN-ACC-009', 'weapons', 'Vũ khí / Kiếm 5★', 'Ánh Lá Phán Quyết, Cõi Mộng Ngàn Đêm', 2, 1
  UNION ALL SELECT 'GEN-ACC-009', 'gems', 'Nguyên Thạch (Gems)', '8,400', 8400, 2
  UNION ALL SELECT 'GEN-ACC-009', 'level', 'Cấp AR', 'AR 52', 52, 3
  UNION ALL SELECT 'GEN-ACC-009', 'map_progress', 'Tiến trình Map', '60% toàn map', 60, 4

  -- Wuthering Waves (10)
  UNION ALL SELECT 'WW-RR-001', 'gems', 'Astrite (Gems)', '25,000', 25000, 0
  UNION ALL SELECT 'WW-RR-001', 'pulls', 'Vé vàng (Radiant Tide)', '30 vé', 30, 1
  UNION ALL SELECT 'WW-RR-001', 'level', 'Union Level', 'UL 5', 5, 2
  UNION ALL SELECT 'WW-RR-001', 'map_progress', 'Tiến trình Map', '5% (Reroll sạch)', 5, 3

  UNION ALL SELECT 'WW-RR-002', 'gems', 'Astrite (Gems)', '52,000', 52000, 0
  UNION ALL SELECT 'WW-RR-002', 'pulls', 'Vé vàng (Radiant Tide)', '65 vé', 65, 1
  UNION ALL SELECT 'WW-RR-002', 'level', 'Union Level', 'UL 8', 8, 2
  UNION ALL SELECT 'WW-RR-002', 'map_progress', 'Tiến trình Map', '10% (Reroll sạch)', 10, 3

  UNION ALL SELECT 'WW-RR-003', 'gems', 'Astrite (Gems)', '110,000', 110000, 0
  UNION ALL SELECT 'WW-RR-003', 'pulls', 'Vé vàng (Radiant Tide)', '100 vé', 100, 1
  UNION ALL SELECT 'WW-RR-003', 'level', 'Union Level', 'UL 10', 10, 2
  UNION ALL SELECT 'WW-RR-003', 'map_progress', 'Tiến trình Map', '12% (Reroll siêu tích)', 12, 3

  UNION ALL SELECT 'WW-ACC-002', 'characters', 'Nhân vật 5★', 'Jinhsi, Zhezhi, Verina', 3, 0
  UNION ALL SELECT 'WW-ACC-002', 'weapons', 'Vũ khí 5★', 'Ages of Harvest, Rime-Draped Sprouts', 2, 1
  UNION ALL SELECT 'WW-ACC-002', 'gems', 'Astrite (Gems)', '6,400', 6400, 2
  UNION ALL SELECT 'WW-ACC-002', 'level', 'Union Level', 'UL 55', 55, 3
  UNION ALL SELECT 'WW-ACC-002', 'map_progress', 'Tiến trình Map', '85% Jinzhou', 85, 4

  UNION ALL SELECT 'WW-ACC-003', 'characters', 'Nhân vật 5★', 'Changli, Shorekeeper, Verina', 3, 0
  UNION ALL SELECT 'WW-ACC-003', 'weapons', 'Vũ khí 5★', 'Blazing Brilliance, Stellar Symphony', 2, 1
  UNION ALL SELECT 'WW-ACC-003', 'gems', 'Astrite (Gems)', '8,900', 8900, 2
  UNION ALL SELECT 'WW-ACC-003', 'level', 'Union Level', 'UL 58', 58, 3
  UNION ALL SELECT 'WW-ACC-003', 'map_progress', 'Tiến trình Map', '90% Jinzhou', 90, 4

  UNION ALL SELECT 'WW-ACC-004', 'characters', 'Nhân vật 5★', 'Camellya S2, Shorekeeper, Sanhua S6, Verina', 4, 0
  UNION ALL SELECT 'WW-ACC-004', 'weapons', 'Vũ khí 5★', 'Red Spring, Stellar Symphony, Emerald of Genesis', 3, 1
  UNION ALL SELECT 'WW-ACC-004', 'gems', 'Astrite (Gems)', '11,500', 11500, 2
  UNION ALL SELECT 'WW-ACC-004', 'level', 'Union Level', 'UL 62', 62, 3
  UNION ALL SELECT 'WW-ACC-004', 'map_progress', 'Tiến trình Map', '95% toàn map', 95, 4

  UNION ALL SELECT 'WW-ACC-005', 'characters', 'Nhân vật 5★', 'Xiangli Yao, Yinlin, Verina', 3, 0
  UNION ALL SELECT 'WW-ACC-005', 'weapons', 'Vũ khí 5★', 'Verity Handle, Stringmaster', 2, 1
  UNION ALL SELECT 'WW-ACC-005', 'gems', 'Astrite (Gems)', '4,500', 4500, 2
  UNION ALL SELECT 'WW-ACC-005', 'level', 'Union Level', 'UL 52', 52, 3
  UNION ALL SELECT 'WW-ACC-005', 'map_progress', 'Tiến trình Map', '76% Jinzhou', 76, 4

  UNION ALL SELECT 'WW-ACC-006', 'characters', 'Nhân vật 5★', 'Jinhsi, Changli, Camellya, Jiyan, Shorekeeper, Yinlin, Zhezhi', 7, 0
  UNION ALL SELECT 'WW-ACC-006', 'weapons', 'Vũ khí 5★', 'Ages of Harvest, Blazing Brilliance, Red Spring, Verdant Summit, Stringmaster', 5, 1
  UNION ALL SELECT 'WW-ACC-006', 'gems', 'Astrite (Gems)', '16,800', 16800, 2
  UNION ALL SELECT 'WW-ACC-006', 'level', 'Union Level', 'UL 65', 65, 3
  UNION ALL SELECT 'WW-ACC-006', 'map_progress', 'Tiến trình Map', '100% toàn map', 100, 4

  UNION ALL SELECT 'WW-ACC-007', 'characters', 'Nhân vật 5★', 'Carlotta, Zhezhi, Shorekeeper', 3, 0
  UNION ALL SELECT 'WW-ACC-007', 'weapons', 'Vũ khí 5★', 'The Last Dance, Rime-Draped Sprouts', 2, 1
  UNION ALL SELECT 'WW-ACC-007', 'gems', 'Astrite (Gems)', '7,200', 7200, 2
  UNION ALL SELECT 'WW-ACC-007', 'level', 'Union Level', 'UL 48', 48, 3
  UNION ALL SELECT 'WW-ACC-007', 'map_progress', 'Tiến trình Map', '65% Jinzhou & Rinascita', 65, 4

  UNION ALL SELECT 'WW-ACC-008', 'characters', 'Nhân vật 5★', 'Jinhsi, Changli, Yinlin, Verina', 4, 0
  UNION ALL SELECT 'WW-ACC-008', 'weapons', 'Vũ khí 5★', 'Ages of Harvest, Blazing Brilliance, Stringmaster', 3, 1
  UNION ALL SELECT 'WW-ACC-008', 'gems', 'Astrite (Gems)', '9,800', 9800, 2
  UNION ALL SELECT 'WW-ACC-008', 'level', 'Union Level', 'UL 60', 60, 3
  UNION ALL SELECT 'WW-ACC-008', 'map_progress', 'Tiến trình Map', '100% Jinzhou', 100, 4

  -- HSR (8)
  UNION ALL SELECT 'HSR-RR-001', 'gems', 'Ngọc Ánh Sao (Gems)', '40,000', 40000, 0
  UNION ALL SELECT 'HSR-RR-001', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '50 vé', 50, 1
  UNION ALL SELECT 'HSR-RR-001', 'level', 'Cấp Khai Phá', 'TB 10', 10, 2

  UNION ALL SELECT 'HSR-RR-002', 'gems', 'Ngọc Ánh Sao (Gems)', '85,000', 85000, 0
  UNION ALL SELECT 'HSR-RR-002', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '90 vé', 90, 1
  UNION ALL SELECT 'HSR-RR-002', 'level', 'Cấp Khai Phá', 'TB 12', 12, 2

  UNION ALL SELECT 'HSR-ACC-002', 'characters', 'Nhân vật 5★', 'Acheron E2, Jiaoqiu, Aventurine, Sparkle', 4, 0
  UNION ALL SELECT 'HSR-ACC-002', 'weapons', 'Nón Ánh Sáng 5★', 'Dọc Theo Bờ Biển Đã Qua, Vô Số Mùa Xuân Ấy', 2, 1
  UNION ALL SELECT 'HSR-ACC-002', 'gems', 'Ngọc Ánh Sao (Gems)', '7,500', 7500, 2
  UNION ALL SELECT 'HSR-ACC-002', 'level', 'Cấp Khai Phá', 'TB 60', 60, 3
  UNION ALL SELECT 'HSR-ACC-002', 'map_progress', 'Tiến trình Map', '88% toàn map', 88, 4

  UNION ALL SELECT 'HSR-ACC-003', 'characters', 'Nhân vật 5★', 'Firefly E2, Ruan Mei, Lingsha, HMC', 4, 0
  UNION ALL SELECT 'HSR-ACC-003', 'weapons', 'Nón Ánh Sáng 5★', 'Giấc Mộng Nên Dừng Ở Đâu, Tôi Trong Gương Ngày Ấy', 2, 1
  UNION ALL SELECT 'HSR-ACC-003', 'gems', 'Ngọc Ánh Sao (Gems)', '6,200', 6200, 2
  UNION ALL SELECT 'HSR-ACC-003', 'level', 'Cấp Khai Phá', 'TB 62', 62, 3
  UNION ALL SELECT 'HSR-ACC-003', 'map_progress', 'Tiến trình Map', '92% toàn map', 92, 4

  UNION ALL SELECT 'HSR-ACC-004', 'characters', 'Nhân vật 5★', 'Feixiao, Robin, Aventurine, Topaz', 4, 0
  UNION ALL SELECT 'HSR-ACC-004', 'weapons', 'Nón Ánh Sáng 5★', 'Ta Sẽ Đi Săn, Sắc Đêm Rực Sáng, Vận Mệnh Không Công Bằng', 3, 1
  UNION ALL SELECT 'HSR-ACC-004', 'gems', 'Ngọc Ánh Sao (Gems)', '10,400', 10400, 2
  UNION ALL SELECT 'HSR-ACC-004', 'level', 'Cấp Khai Phá', 'TB 68', 68, 3
  UNION ALL SELECT 'HSR-ACC-004', 'map_progress', 'Tiến trình Map', '96% toàn map', 96, 4

  UNION ALL SELECT 'HSR-ACC-005', 'characters', 'Nhân vật 5★', 'Kafka, Black Swan, Huohuo, Ruan Mei', 4, 0
  UNION ALL SELECT 'HSR-ACC-005', 'weapons', 'Nón Ánh Sáng 5★', 'Chỉ Cần Chờ Đợi, Tái Tạo Ký Ức', 2, 1
  UNION ALL SELECT 'HSR-ACC-005', 'gems', 'Ngọc Ánh Sao (Gems)', '5,100', 5100, 2
  UNION ALL SELECT 'HSR-ACC-005', 'level', 'Cấp Khai Phá', 'TB 55', 55, 3

  UNION ALL SELECT 'HSR-ACC-006', 'characters', 'Nhân vật 5★', 'Acheron, Firefly, Feixiao, Robin, Ruan Mei, Aventurine, Sunday, Kafka, Black Swan', 9, 0
  UNION ALL SELECT 'HSR-ACC-006', 'weapons', 'Nón Ánh Sáng 5★', 'Dọc Theo Bờ Biển Đã Qua, Giấc Mộng Nên Dừng Ở Đâu, Ta Sẽ Đi Săn, Sắc Đêm Rực Sáng', 4, 1
  UNION ALL SELECT 'HSR-ACC-006', 'gems', 'Ngọc Ánh Sao (Gems)', '19,200', 19200, 2
  UNION ALL SELECT 'HSR-ACC-006', 'level', 'Cấp Khai Phá', 'TB 70', 70, 3
  UNION ALL SELECT 'HSR-ACC-006', 'map_progress', 'Tiến trình Map', '100% toàn map', 100, 4

  UNION ALL SELECT 'HSR-ACC-007', 'characters', 'Nhân vật 5★', 'Sunday, Jing Yuan, Aventurine, Robin', 4, 0
  UNION ALL SELECT 'HSR-ACC-007', 'weapons', 'Nón Ánh Sáng 5★', 'Chuyến Bay Trở Về Mặt Đất, Trước Bình Minh', 2, 1
  UNION ALL SELECT 'HSR-ACC-007', 'gems', 'Ngọc Ánh Sao (Gems)', '8,300', 8300, 2
  UNION ALL SELECT 'HSR-ACC-007', 'level', 'Cấp Khai Phá', 'TB 58', 58, 3

  -- ZZZ (6)
  UNION ALL SELECT 'ZZZ-RR-001', 'gems', 'Polychrome (Gems)', '28,000', 28000, 0
  UNION ALL SELECT 'ZZZ-RR-001', 'pulls', 'Băng Gốc Mã Hóa', '40 vé', 40, 1
  UNION ALL SELECT 'ZZZ-RR-001', 'level', 'Cấp Inter-Knot', 'IK 10', 10, 2

  UNION ALL SELECT 'ZZZ-RR-002', 'gems', 'Polychrome (Gems)', '60,000', 60000, 0
  UNION ALL SELECT 'ZZZ-RR-002', 'pulls', 'Băng Gốc Mã Hóa', '70 vé', 70, 1
  UNION ALL SELECT 'ZZZ-RR-002', 'level', 'Cấp Inter-Knot', 'IK 15', 15, 2

  UNION ALL SELECT 'ZZZ-ACC-001', 'characters', 'Agent Rank S', 'Ellen Joe, Lycaon, Rina', 3, 0
  UNION ALL SELECT 'ZZZ-ACC-001', 'weapons', 'W-Engine Rank S', 'Deep Sea Visitor, The Restrained', 2, 1
  UNION ALL SELECT 'ZZZ-ACC-001', 'gems', 'Polychrome (Gems)', '4,600', 4600, 2
  UNION ALL SELECT 'ZZZ-ACC-001', 'level', 'Cấp Inter-Knot', 'IK 50', 50, 3

  UNION ALL SELECT 'ZZZ-ACC-002', 'characters', 'Agent Rank S', 'Jane Doe, Burnice, Caesar King', 3, 0
  UNION ALL SELECT 'ZZZ-ACC-002', 'weapons', 'W-Engine Rank S', 'Sharpened Stinger, Flamemaker Shaker', 2, 1
  UNION ALL SELECT 'ZZZ-ACC-002', 'gems', 'Polychrome (Gems)', '7,100', 7100, 2
  UNION ALL SELECT 'ZZZ-ACC-002', 'level', 'Cấp Inter-Knot', 'IK 54', 54, 3

  UNION ALL SELECT 'ZZZ-ACC-003', 'characters', 'Agent Rank S', 'Miyabi M2, Yanagi, Caesar King, Lighter', 4, 0
  UNION ALL SELECT 'ZZZ-ACC-003', 'weapons', 'W-Engine Rank S', 'Hailstorm Shrine, Timeweaver, Tusks of Fury', 3, 1
  UNION ALL SELECT 'ZZZ-ACC-003', 'gems', 'Polychrome (Gems)', '12,400', 12400, 2
  UNION ALL SELECT 'ZZZ-ACC-003', 'level', 'Cấp Inter-Knot', 'IK 58', 58, 3

  UNION ALL SELECT 'ZZZ-ACC-004', 'characters', 'Agent Rank S', 'Zhu Yuan, Qingyi, Grace', 3, 0
  UNION ALL SELECT 'ZZZ-ACC-004', 'weapons', 'W-Engine Rank S', 'Riot Suppressor Mark VI, Ice-Jade Teapot', 2, 1
  UNION ALL SELECT 'ZZZ-ACC-004', 'gems', 'Polychrome (Gems)', '5,300', 5300, 2
  UNION ALL SELECT 'ZZZ-ACC-004', 'level', 'Cấp Inter-Knot', 'IK 48', 48, 3

  -- VALORANT (4)
  UNION ALL SELECT 'VAL-ACC-002', 'weapons', 'Skin súng nổi bật', 'Kuronami Vandal, Prelude to Chaos Vandal', 2, 0
  UNION ALL SELECT 'VAL-ACC-002', 'custom', 'Rank hiện tại', 'Gold 3', NULL, 1

  UNION ALL SELECT 'VAL-ACC-003', 'weapons', 'Skin súng nổi bật', 'Dao Xenohunter, Prime Vandal, Recon Phantom, Kuronami Vandal', 4, 0
  UNION ALL SELECT 'VAL-ACC-003', 'custom', 'Rank hiện tại', 'Platinum 2', NULL, 1

  UNION ALL SELECT 'VAL-ACC-004', 'weapons', 'Skin súng nổi bật', 'Champions 2023 Vandal, Champions 2023 Kunai, Reaver Vandal, Oni Phantom', 4, 0
  UNION ALL SELECT 'VAL-ACC-004', 'custom', 'Rank hiện tại', 'Diamond 3', NULL, 1

  UNION ALL SELECT 'VAL-ACC-005', 'weapons', 'Skin súng nổi bật', 'RGX Katana, Kuronami Vandal, Reaver Karambit, Prime Vandal, Prelude to Chaos', 5, 0
  UNION ALL SELECT 'VAL-ACC-005', 'custom', 'Rank hiện tại', 'Immortal 1', NULL, 1

  -- LoL (3)
  UNION ALL SELECT 'LOL-ACC-002', 'level', 'Cấp độ tài khoản', 'Level 165', 165, 0
  UNION ALL SELECT 'LOL-ACC-002', 'custom', 'Rank & Skin', 'Emerald II · 95 Skin (Yasuo Ma Kiếm)', 95, 1

  UNION ALL SELECT 'LOL-ACC-003', 'level', 'Cấp độ tài khoản', 'Level 380', 380, 0
  UNION ALL SELECT 'LOL-ACC-003', 'custom', 'Rank & Skin', 'Master · 220 Skin + 4 Tối Thượng', 220, 1

  UNION ALL SELECT 'LOL-ACC-004', 'level', 'Cấp độ tài khoản', 'Level 120', 120, 0
  UNION ALL SELECT 'LOL-ACC-004', 'custom', 'Rank & Skin', 'Gold I · 60 Skin + Full Tướng', 60, 1

  -- Arknights (3)
  UNION ALL SELECT 'AK-RR-001', 'gems', 'Orundum (Gems)', '60,000', 60000, 0
  UNION ALL SELECT 'AK-RR-001', 'pulls', 'Vé Headhunting', '50 vé', 50, 1
  UNION ALL SELECT 'AK-RR-001', 'map_progress', 'Tiến trình Map', '2% (Reroll sạch)', 2, 2

  UNION ALL SELECT 'AK-ACC-002', 'characters', 'Operator 6★', 'Wisadel, Texas Alter, Mlynar, Surtr, Eyjafjalla', 5, 0
  UNION ALL SELECT 'AK-ACC-002', 'gems', 'Orundum (Gems)', '12,000', 12000, 1
  UNION ALL SELECT 'AK-ACC-002', 'level', 'Cấp Doctor', 'Lv 95', 95, 2

  UNION ALL SELECT 'AK-ACC-003', 'characters', 'Operator 6★', 'Wisadel, Texas Alter, Mlynar, Surtr, Shu, Virtuosa, Skadi Alter', 7, 0
  UNION ALL SELECT 'AK-ACC-003', 'gems', 'Orundum (Gems)', '24,000', 24000, 1
  UNION ALL SELECT 'AK-ACC-003', 'level', 'Cấp Doctor', 'Lv 115', 115, 2

  -- FGO (2)
  UNION ALL SELECT 'FGO-RR-001', 'gems', 'Saint Quartz (Gems)', '2,400', 2400, 0
  UNION ALL SELECT 'FGO-RR-001', 'pulls', 'Summon Tickets', '80 vé', 80, 1
  UNION ALL SELECT 'FGO-RR-001', 'map_progress', 'Tiến trình Story', 'Fuyuki (Reroll)', 5, 2

  UNION ALL SELECT 'FGO-ACC-001', 'characters', 'Servant SSR (5★)', 'Castoria, Oberon, Morgan NP2, Koyanskaya, Melusine', 5, 0
  UNION ALL SELECT 'FGO-ACC-001', 'gems', 'Saint Quartz (Gems)', '350', 350, 1
  UNION ALL SELECT 'FGO-ACC-001', 'map_progress', 'Tiến trình Story', '95% Lostbelt 7', 95, 2

  -- Azur Lane (2)
  UNION ALL SELECT 'AL-RR-001', 'gems', 'Gems', '2,500', 2500, 0
  UNION ALL SELECT 'AL-RR-001', 'pulls', 'Wisdom Cubes', '600 Cubes', 600, 1
  UNION ALL SELECT 'AL-RR-001', 'map_progress', 'Tiến trình Map', 'Chapter 1-1 (Reroll)', 5, 2
  UNION ALL SELECT 'AL-RR-001', 'pity', 'UR Pity', '0/200 (Sẵn 3 lượt Spark)', 0, 3

  UNION ALL SELECT 'AL-ACC-001', 'characters', 'Tàu UR nổi bật', 'New Jersey, Shinano, Musashi, Ulrich von Hutten, Vanguard', 5, 0
  UNION ALL SELECT 'AL-ACC-001', 'weapons', 'Trang bị UR', 'Twin 457mm Mk A, Wyvern, Tenrai', 3, 1
  UNION ALL SELECT 'AL-ACC-001', 'gems', 'Gems', '4,200', 4200, 2
  UNION ALL SELECT 'AL-ACC-001', 'pulls', 'Wisdom Cubes', '380 Cubes', 380, 3
  UNION ALL SELECT 'AL-ACC-001', 'level', 'Commander Level', 'Lv 110', 110, 4
  UNION ALL SELECT 'AL-ACC-001', 'map_progress', 'Tiến trình Map', '96% (Clear W15)', 96, 5

  -- ===== TÀI NGUYÊN ĐẦY ĐỦ CHO 4 GAME MỚI + CÁC ACC BỔ SUNG =====
  -- Arknights: Endfield (3)
  UNION ALL SELECT 'EF-RR-001', 'gems', 'Oroberyl (Gems)', '32,000', 32000, 0
  UNION ALL SELECT 'EF-RR-001', 'pulls', 'Vé Headhunting', '45 vé', 45, 1
  UNION ALL SELECT 'EF-RR-001', 'level', 'Authority Level', 'Lv 8', 8, 2
  UNION ALL SELECT 'EF-RR-001', 'map_progress', 'Tiến trình Talos-II', '6% (Reroll sạch)', 6, 3
  UNION ALL SELECT 'EF-RR-001', 'pity', 'Pity Banner', '0/80 (Trắng thông tin)', 0, 4

  UNION ALL SELECT 'EF-ACC-001', 'characters', 'Operator Endfield 6★', 'Laevatain, Perlica, Chen Qianyu, Ember', 4, 0
  UNION ALL SELECT 'EF-ACC-001', 'weapons', 'Vũ khí 6★', 'Forgeborn Scathe, Thermite Cutter, Grand Vision', 3, 1
  UNION ALL SELECT 'EF-ACC-001', 'gems', 'Oroberyl (Gems)', '9,600', 9600, 2
  UNION ALL SELECT 'EF-ACC-001', 'pulls', 'Vé Headhunting', '18 vé', 18, 3
  UNION ALL SELECT 'EF-ACC-001', 'level', 'Authority Level', 'Lv 45', 45, 4
  UNION ALL SELECT 'EF-ACC-001', 'map_progress', 'Tiến trình Talos-II', '78% Valley IV', 78, 5
  UNION ALL SELECT 'EF-ACC-001', 'pity', 'Pity Banner', '42/80 (Có bảo hiểm)', 42, 6

  UNION ALL SELECT 'EF-ACC-002', 'characters', 'Operator Endfield 6★', 'Laevatain, Yvonne, Gilberta, Ember, Perlica, Chen Qianyu', 6, 0
  UNION ALL SELECT 'EF-ACC-002', 'weapons', 'Vũ khí 6★', 'Forgeborn Scathe, Artzy Tyrannical, Delivery Guaranteed, Thermite Cutter', 4, 1
  UNION ALL SELECT 'EF-ACC-002', 'gems', 'Oroberyl (Gems)', '18,500', 18500, 2
  UNION ALL SELECT 'EF-ACC-002', 'pulls', 'Vé Headhunting', '35 vé', 35, 3
  UNION ALL SELECT 'EF-ACC-002', 'level', 'Authority Level', 'Lv 60', 60, 4
  UNION ALL SELECT 'EF-ACC-002', 'map_progress', 'Tiến trình Talos-II', '95% toàn bản đồ', 95, 5
  UNION ALL SELECT 'EF-ACC-002', 'pity', 'Pity Banner', '55/80 (Có bảo hiểm)', 55, 6

  -- Blue Archive (3)
  UNION ALL SELECT 'BA-RR-001', 'gems', 'Pyroxene (Gems)', '72,000', 72000, 0
  UNION ALL SELECT 'BA-RR-001', 'pulls', 'Vé Recruit 10x', '60 vé (Đủ 3 Spark)', 60, 1
  UNION ALL SELECT 'BA-RR-001', 'level', 'Sensei Level', 'Lv 10', 10, 2
  UNION ALL SELECT 'BA-RR-001', 'map_progress', 'Tiến trình Mission', '3% (Chưa đọc Story)', 3, 3
  UNION ALL SELECT 'BA-RR-001', 'pity', 'Spark Status', 'Sẵn 72k Pyro (3x Spark)', 72000, 4

  UNION ALL SELECT 'BA-ACC-001', 'characters', 'Học sinh 3★ Meta', 'Mika, Shiroko Terror, Hoshino Armed, Himari, Ako', 5, 0
  UNION ALL SELECT 'BA-ACC-001', 'weapons', 'Vũ khí Độc Quyền (UE)', 'Quis ut Deus (UE50), White Fang 465 (UE50), Eye of Horus (UE40)', 3, 1
  UNION ALL SELECT 'BA-ACC-001', 'gems', 'Pyroxene (Gems)', '24,000', 24000, 2
  UNION ALL SELECT 'BA-ACC-001', 'pulls', 'Vé Recruit', '30 vé', 30, 3
  UNION ALL SELECT 'BA-ACC-001', 'level', 'Sensei Level', 'Lv 82', 82, 4
  UNION ALL SELECT 'BA-ACC-001', 'map_progress', 'Tiến trình Mission', '88% (Clear Raid Insane)', 88, 5

  UNION ALL SELECT 'BA-ACC-002', 'characters', 'Học sinh 3★ Meta', 'Mika, Shiroko Terror, Hoshino Armed, Dress Hina, Kisaki, Himari, Ako, Wakamo', 8, 0
  UNION ALL SELECT 'BA-ACC-002', 'weapons', 'Vũ khí Độc Quyền (UE)', 'Quis ut Deus (UE50), Destroyer (UE50), White Fang 465 (UE50), Crimson Calamity (UE50)', 4, 1
  UNION ALL SELECT 'BA-ACC-002', 'gems', 'Pyroxene (Gems)', '36,000', 36000, 2
  UNION ALL SELECT 'BA-ACC-002', 'pulls', 'Vé Recruit', '50 vé', 50, 3
  UNION ALL SELECT 'BA-ACC-002', 'level', 'Sensei Level', 'Lv 90 (Max)', 90, 4
  UNION ALL SELECT 'BA-ACC-002', 'map_progress', 'Tiến trình Mission', '100% (Clear Torment)', 100, 5

  -- Honkai Impact 3rd (2)
  UNION ALL SELECT 'HI3-RR-001', 'gems', 'Crystals (Pha Lê)', '48,000', 48000, 0
  UNION ALL SELECT 'HI3-RR-001', 'pulls', 'Thẻ Tiếp Tế', '35 thẻ', 35, 1
  UNION ALL SELECT 'HI3-RR-001', 'level', 'Captain Level', 'Lv 20', 20, 2
  UNION ALL SELECT 'HI3-RR-001', 'map_progress', 'Tiến trình Story', '5% (Reroll trắng)', 5, 3

  UNION ALL SELECT 'HI3-ACC-001', 'characters', 'Valkyrie Rank S', 'Herrscher of Finality, Herrscher of Origin, Herrscher of Truth, Songque, Thelema, Senadina', 6, 0
  UNION ALL SELECT 'HI3-ACC-001', 'weapons', 'Vũ khí PRI-ARM Trấn', 'Domain of Genesis, Domain of Unity, Domain of Ascension, Purge of Ten Faces, Banquet Rose', 5, 1
  UNION ALL SELECT 'HI3-ACC-001', 'gems', 'Crystals (Pha Lê)', '14,500', 14500, 2
  UNION ALL SELECT 'HI3-ACC-001', 'pulls', 'Thẻ Tiếp Tế', '22 thẻ', 22, 3
  UNION ALL SELECT 'HI3-ACC-001', 'level', 'Captain Level', 'Lv 88 (Max)', 88, 4
  UNION ALL SELECT 'HI3-ACC-001', 'map_progress', 'Tiến trình Story', '95% (Sen Đỏ / Nirvana)', 95, 5

  -- Punishing: Gray Raven (2)
  UNION ALL SELECT 'PGR-RR-001', 'gems', 'Black Cards (Gems)', '35,000', 35000, 0
  UNION ALL SELECT 'PGR-RR-001', 'pulls', 'Vé Event Construct', '25 vé', 25, 1
  UNION ALL SELECT 'PGR-RR-001', 'level', 'Commandant Level', 'Lv 15', 15, 2
  UNION ALL SELECT 'PGR-RR-001', 'map_progress', 'Tiến trình Story', '4% (Reroll sạch)', 4, 3

  UNION ALL SELECT 'PGR-ACC-001', 'characters', 'Construct Rank S', 'Alpha Crimson Weave, Bianca Stigmata, Lamia, Qu Shukra, Watanabe Epitaph', 5, 0
  UNION ALL SELECT 'PGR-ACC-001', 'weapons', 'Vũ khí 6★ Trấn', 'Nightblaze, Hecate, Metis, Kaleido, Nightblade', 5, 1
  UNION ALL SELECT 'PGR-ACC-001', 'gems', 'Black Cards (Gems)', '16,200', 16200, 2
  UNION ALL SELECT 'PGR-ACC-001', 'pulls', 'Vé Event Construct', '20 vé', 20, 3
  UNION ALL SELECT 'PGR-ACC-001', 'level', 'Commandant Level', 'Lv 112', 112, 4
  UNION ALL SELECT 'PGR-ACC-001', 'map_progress', 'Tiến trình Story', '94% (Hero Warzone)', 94, 5

  -- FGO mở rộng (3)
  UNION ALL SELECT 'FGO-ACC-002', 'characters', 'Servant SSR (5★)', 'Jeanne d''Arc (Alter), Gilgamesh, Merlin, Scáthach-Skadi, Okita Souji', 5, 0
  UNION ALL SELECT 'FGO-ACC-002', 'gems', 'Saint Quartz (Gems)', '1,100', 1100, 1
  UNION ALL SELECT 'FGO-ACC-002', 'pulls', 'Summon Tickets', '45 vé', 45, 2
  UNION ALL SELECT 'FGO-ACC-002', 'level', 'Master Level', 'Lv 138', 138, 3
  UNION ALL SELECT 'FGO-ACC-002', 'map_progress', 'Tiến trình Story', '80% Lostbelt 6', 80, 4

  UNION ALL SELECT 'FGO-ACC-003', 'characters', 'Servant SSR (5★)', 'Space Ishtar, Arjuna (Alter), Kama, Mordred, Ozymandias, Castoria, Oberon', 7, 0
  UNION ALL SELECT 'FGO-ACC-003', 'gems', 'Saint Quartz (Gems)', '920', 920, 1
  UNION ALL SELECT 'FGO-ACC-003', 'pulls', 'Summon Tickets', '38 vé', 38, 2
  UNION ALL SELECT 'FGO-ACC-003', 'level', 'Master Level', 'Lv 155', 155, 3
  UNION ALL SELECT 'FGO-ACC-003', 'map_progress', 'Tiến trình Story', '98% Ordeal Call', 98, 4

  UNION ALL SELECT 'FGO-ACC-004', 'characters', 'Servant SSR (5★)', 'Altria Pendragon, Ishtar, Karna, Zhuge Liang (Waver), Tamamo no Mae, Edmond Dantès', 6, 0
  UNION ALL SELECT 'FGO-ACC-004', 'gems', 'Saint Quartz (Gems)', '680', 680, 1
  UNION ALL SELECT 'FGO-ACC-004', 'pulls', 'Summon Tickets', '30 vé', 30, 2
  UNION ALL SELECT 'FGO-ACC-004', 'level', 'Master Level', 'Lv 142', 142, 3
  UNION ALL SELECT 'FGO-ACC-004', 'map_progress', 'Tiến trình Story', '85% Lostbelt 6 (NA)', 85, 4

  -- Genshin & WuWa bổ sung (2)
  UNION ALL SELECT 'GEN-ACC-010', 'characters', 'Nhân vật 5★', 'Furina C2, Neuvillette, Kazuha, Raiden Shogun, Zhongli', 5, 0
  UNION ALL SELECT 'GEN-ACC-010', 'weapons', 'Vũ khí / Kiếm 5★', 'Nghi Thức Dòng Chảy Vĩnh Hằng, Ánh Sáng Đêm Sương Mù, Đoạn Thảo Trường Đao', 3, 1
  UNION ALL SELECT 'GEN-ACC-010', 'gems', 'Nguyên Thạch (Gems)', '22,000', 22000, 2
  UNION ALL SELECT 'GEN-ACC-010', 'pulls', 'Vé quay giới hạn', '32 vé', 32, 3
  UNION ALL SELECT 'GEN-ACC-010', 'level', 'Cấp AR', 'AR 58', 58, 4
  UNION ALL SELECT 'GEN-ACC-010', 'map_progress', 'Tiến trình Map', '91% toàn map', 91, 5
  UNION ALL SELECT 'GEN-ACC-010', 'pity', 'Pity / Bảo hiểm', '58/90 (Có bảo hiểm)', 58, 6

  UNION ALL SELECT 'WW-ACC-009', 'characters', 'Nhân vật 5★', 'Carlotta S2, Camellya, Shorekeeper, Zhezhi, Verina', 5, 0
  UNION ALL SELECT 'WW-ACC-009', 'weapons', 'Vũ khí 5★', 'The Last Dance, Red Spring, Stellar Symphony, Rime-Draped Sprouts', 4, 1
  UNION ALL SELECT 'WW-ACC-009', 'gems', 'Astrite (Gems)', '28,000', 28000, 2
  UNION ALL SELECT 'WW-ACC-009', 'pulls', 'Vé vàng (Radiant Tide)', '40 vé', 40, 3
  UNION ALL SELECT 'WW-ACC-009', 'level', 'Union Level', 'UL 63', 63, 4
  UNION ALL SELECT 'WW-ACC-009', 'map_progress', 'Tiến trình Map', '93% Jinzhou & Rinascita', 93, 5
  UNION ALL SELECT 'WW-ACC-009', 'pity', 'Pity / Bảo hiểm', '48/80 (Có bảo hiểm)', 48, 6

  -- Bổ sung thêm các dòng pity / pulls / map_progress còn thiếu cho các acc cũ để hiển thị ĐỦ tài nguyên
  UNION ALL SELECT 'GEN-ACC-001', 'pulls', 'Vé quay giới hạn', '15 vé', 15, 5
  UNION ALL SELECT 'GEN-ACC-001', 'pity', 'Pity / Bảo hiểm', '45/90 (Có bảo hiểm)', 45, 6
  UNION ALL SELECT 'GEN-ACC-002', 'pulls', 'Vé quay giới hạn', '18 vé', 18, 5
  UNION ALL SELECT 'GEN-ACC-002', 'pity', 'Pity / Bảo hiểm', '30/90 (50/50)', 30, 6
  UNION ALL SELECT 'GEN-ACC-003', 'pulls', 'Vé quay giới hạn', '12 vé', 12, 5
  UNION ALL SELECT 'GEN-ACC-003', 'pity', 'Pity / Bảo hiểm', '52/90 (Có bảo hiểm)', 52, 6
  UNION ALL SELECT 'GEN-ACC-004', 'pulls', 'Vé quay giới hạn', '24 vé', 24, 5
  UNION ALL SELECT 'GEN-ACC-004', 'pity', 'Pity / Bảo hiểm', '60/90 (Có bảo hiểm)', 60, 6
  UNION ALL SELECT 'GEN-ACC-005', 'pulls', 'Vé quay giới hạn', '14 vé', 14, 5
  UNION ALL SELECT 'GEN-ACC-005', 'pity', 'Pity / Bảo hiểm', '22/90 (50/50)', 22, 6
  UNION ALL SELECT 'GEN-ACC-006', 'pulls', 'Vé quay giới hạn', '38 vé', 38, 5
  UNION ALL SELECT 'GEN-ACC-006', 'pity', 'Pity / Bảo hiểm', '65/90 (Có bảo hiểm)', 65, 6
  UNION ALL SELECT 'WW-ACC-001', 'pulls', 'Vé vàng (Radiant Tide)', '12 vé', 12, 5
  UNION ALL SELECT 'WW-ACC-001', 'pity', 'Pity / Bảo hiểm', '35/80 (50/50)', 35, 6
  UNION ALL SELECT 'WW-ACC-002', 'pulls', 'Vé vàng (Radiant Tide)', '16 vé', 16, 5
  UNION ALL SELECT 'WW-ACC-002', 'pity', 'Pity / Bảo hiểm', '40/80 (Có bảo hiểm)', 40, 6
  UNION ALL SELECT 'WW-ACC-003', 'pulls', 'Vé vàng (Radiant Tide)', '20 vé', 20, 5
  UNION ALL SELECT 'WW-ACC-003', 'pity', 'Pity / Bảo hiểm', '28/80 (50/50)', 28, 6
  UNION ALL SELECT 'WW-ACC-004', 'pulls', 'Vé vàng (Radiant Tide)', '26 vé', 26, 5
  UNION ALL SELECT 'WW-ACC-004', 'pity', 'Pity / Bảo hiểm', '50/80 (Có bảo hiểm)', 50, 6
  UNION ALL SELECT 'WW-ACC-006', 'pulls', 'Vé vàng (Radiant Tide)', '42 vé', 42, 5
  UNION ALL SELECT 'WW-ACC-006', 'pity', 'Pity / Bảo hiểm', '62/80 (Có bảo hiểm)', 62, 6
  UNION ALL SELECT 'HSR-ACC-001', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '20 vé', 20, 5
  UNION ALL SELECT 'HSR-ACC-001', 'pity', 'Pity / Bảo hiểm', '48/90 (Có bảo hiểm)', 48, 6
  UNION ALL SELECT 'HSR-ACC-002', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '18 vé', 18, 5
  UNION ALL SELECT 'HSR-ACC-002', 'pity', 'Pity / Bảo hiểm', '36/90 (50/50)', 36, 6
  UNION ALL SELECT 'HSR-ACC-003', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '22 vé', 22, 5
  UNION ALL SELECT 'HSR-ACC-003', 'pity', 'Pity / Bảo hiểm', '54/90 (Có bảo hiểm)', 54, 6
  UNION ALL SELECT 'HSR-ACC-004', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '28 vé', 28, 5
  UNION ALL SELECT 'HSR-ACC-004', 'pity', 'Pity / Bảo hiểm', '44/90 (Có bảo hiểm)', 44, 6
  UNION ALL SELECT 'HSR-ACC-006', 'pulls', 'Vé Tinh Cầu Đặc Biệt', '45 vé', 45, 5
  UNION ALL SELECT 'HSR-ACC-006', 'pity', 'Pity / Bảo hiểm', '70/90 (Có bảo hiểm)', 70, 6
  UNION ALL SELECT 'ZZZ-ACC-001', 'pulls', 'Băng Gốc Mã Hóa', '15 vé', 15, 4
  UNION ALL SELECT 'ZZZ-ACC-001', 'map_progress', 'Tiến trình Hollow Zero', '76%', 76, 5
  UNION ALL SELECT 'ZZZ-ACC-002', 'pulls', 'Băng Gốc Mã Hóa', '20 vé', 20, 4
  UNION ALL SELECT 'ZZZ-ACC-002', 'map_progress', 'Tiến trình Hollow Zero', '84%', 84, 5
  UNION ALL SELECT 'ZZZ-ACC-003', 'pulls', 'Băng Gốc Mã Hóa', '32 vé', 32, 4
  UNION ALL SELECT 'ZZZ-ACC-003', 'map_progress', 'Tiến trình Hollow Zero', '95%', 95, 5
  UNION ALL SELECT 'ZZZ-ACC-003', 'pity', 'Pity / Bảo hiểm', '50/90 (Có bảo hiểm)', 50, 6
  UNION ALL SELECT 'ZZZ-ACC-004', 'pulls', 'Băng Gốc Mã Hóa', '14 vé', 14, 4
  UNION ALL SELECT 'ZZZ-ACC-004', 'map_progress', 'Tiến trình Hollow Zero', '70%', 70, 5
  UNION ALL SELECT 'AK-ACC-002', 'pulls', 'Vé Headhunting', '25 vé', 25, 3
  UNION ALL SELECT 'AK-ACC-002', 'map_progress', 'Tiến trình Story', '85% (Chapter 13)', 85, 4
  UNION ALL SELECT 'AK-ACC-003', 'pulls', 'Vé Headhunting', '48 vé', 48, 3
  UNION ALL SELECT 'AK-ACC-003', 'map_progress', 'Tiến trình Story', '100% (Full CM & EX)', 100, 4
  UNION ALL SELECT 'FGO-ACC-001', 'pulls', 'Summon Tickets', '25 vé', 25, 3
  UNION ALL SELECT 'FGO-ACC-001', 'level', 'Master Level', 'Lv 148', 148, 4
  UNION ALL SELECT 'VAL-ACC-001', 'gems', 'VALORANT Points (VP)', '1,250 VP', 1250, 2
  UNION ALL SELECT 'VAL-ACC-002', 'gems', 'VALORANT Points (VP)', '650 VP', 650, 2
  UNION ALL SELECT 'VAL-ACC-003', 'gems', 'VALORANT Points (VP)', '900 VP', 900, 2
  UNION ALL SELECT 'VAL-ACC-004', 'gems', 'VALORANT Points (VP)', '2,100 VP', 2100, 2
  UNION ALL SELECT 'VAL-ACC-005', 'gems', 'VALORANT Points (VP)', '3,400 VP', 3400, 2
  UNION ALL SELECT 'LOL-ACC-001', 'gems', 'Riot Points (RP)', '850 RP', 850, 2
  UNION ALL SELECT 'LOL-ACC-002', 'gems', 'Riot Points (RP)', '420 RP', 420, 2
  UNION ALL SELECT 'LOL-ACC-003', 'gems', 'Riot Points (RP)', '1,950 RP', 1950, 2
  UNION ALL SELECT 'LOL-ACC-004', 'gems', 'Riot Points (RP)', '300 RP', 300, 2
) r
JOIN products p ON p.sku = r.sku
WHERE NOT EXISTS (
  SELECT 1 FROM product_resources existing
  WHERE existing.product_id = p.product_id AND existing.resource_key = r.rkey
);

-- 8. PRODUCT INVENTORY (45 mẫu: ACCOUNT có cột TK/MK/Email riêng + GAME_KEY/ITEM_CODE)
INSERT INTO product_inventory (
  product_id, inventory_code,
  account_username, account_password, account_email, account_email_password,
  secret_payload_encrypted, display_note, inventory_status
)
SELECT
  p.product_id,
  v.inventory_code,
  v.acc_user,
  CASE WHEN v.acc_pass IS NOT NULL THEN REPLACE(REPLACE(TO_BASE64(v.acc_pass), '\n', ''), '\r', '') ELSE NULL END,
  v.acc_mail,
  CASE WHEN v.acc_mail_pass IS NOT NULL THEN REPLACE(REPLACE(TO_BASE64(v.acc_mail_pass), '\n', ''), '\r', '') ELSE NULL END,
  REPLACE(REPLACE(TO_BASE64(v.raw_payload), '\n', ''), '\r', ''),
  v.display_note,
  'AVAILABLE'
FROM (
  -- A. ACCOUNT (12)
  SELECT 'GEN-ACC-001' AS sku, 'INV-GEN-ACC-001-01' AS inventory_code,
         'gen_raiden58_01' AS acc_user, 'GenDemo@2026!' AS acc_pass, 'gen.r01@example.com' AS acc_mail, 'Mail@2026!' AS acc_mail_pass,
         'TK: gen_raiden58_01 | MK: GenDemo@2026! | Mail: gen.r01@example.com | MK Mail: Mail@2026!' AS raw_payload,
         'AR58 - C2 Raiden + Furina, chưa gắn SĐT (Lô #1)' AS display_note
  UNION ALL SELECT 'GEN-ACC-001', 'INV-GEN-ACC-001-02',
         'gen_raiden58_02', 'GenDemo@2026#', 'gen.r02@example.com', 'Mail@2026#',
         'TK: gen_raiden58_02 | MK: GenDemo@2026# | Mail: gen.r02@example.com | MK Mail: Mail@2026#',
         'AR58 - C2 Raiden + Furina, sẵn 3400 Nguyên Thạch (Lô #2)'
  UNION ALL SELECT 'HSR-ACC-001', 'INV-HSR-ACC-001-01',
         'hsr_meta65_01', 'HsrDemo@2026!', 'hsr.m01@example.com', 'Mail@2026!',
         'TK: hsr_meta65_01 | MK: HsrDemo@2026! | Mail: hsr.m01@example.com | MK Mail: Mail@2026!',
         'TB65 - Full meta, clear MoC 12 (Lô #1)'
  UNION ALL SELECT 'HSR-ACC-001', 'INV-HSR-ACC-001-02',
         'hsr_meta65_02', 'HsrDemo@2026#', 'hsr.m02@example.com', 'Mail@2026#',
         'TK: hsr_meta65_02 | MK: HsrDemo@2026# | Mail: hsr.m02@example.com | MK Mail: Mail@2026#',
         'TB65 - Full meta, sẵn 4800 Ngọc Ánh Sao (Lô #2)'
  UNION ALL SELECT 'WW-ACC-001', 'INV-WW-ACC-001-01',
         'wuwa_ul50_01', 'WuwaDemo@26!', 'wuwa.01@example.com', 'Mail@2026!',
         'TK: wuwa_ul50_01 | MK: WuwaDemo@26! | Mail: wuwa.01@example.com | MK Mail: Mail@2026!',
         'UL50 - Jiyan + Yinlin, Echo chuẩn (Lô #1)'
  UNION ALL SELECT 'WW-ACC-001', 'INV-WW-ACC-001-02',
         'wuwa_ul50_02', 'WuwaDemo@26#', 'wuwa.02@example.com', 'Mail@2026#',
         'TK: wuwa_ul50_02 | MK: WuwaDemo@26# | Mail: wuwa.02@example.com | MK Mail: Mail@2026#',
         'UL50 - Jiyan + Yinlin, sẵn 2100 Astrite (Lô #2)'
  UNION ALL SELECT 'VAL-ACC-001', 'INV-VAL-ACC-001-01',
         'val_asc2_demo01', 'ValDemo@2026!', 'val.a01@example.com', 'Mail@2026!',
         'TK: val_asc2_demo01 | MK: ValDemo@2026! | Mail: val.a01@example.com | MK Mail: Mail@2026!',
         'Ascendant 2 - 18 skin VIP, đổi được mail gốc (Lô #1)'
  UNION ALL SELECT 'VAL-ACC-001', 'INV-VAL-ACC-001-02',
         'val_asc2_demo02', 'ValDemo@2026#', 'val.a02@example.com', 'Mail@2026#',
         'TK: val_asc2_demo02 | MK: ValDemo@2026# | Mail: val.a02@example.com | MK Mail: Mail@2026!',
         'Ascendant 2 - Prime Vandal, Reaver, Oni Phantom (Lô #2)'
  UNION ALL SELECT 'LOL-ACC-001', 'INV-LOL-ACC-001-01',
         'lol_lv240_demo01', 'LolDemo@2026!', 'lol.01@example.com', 'Mail@2026!',
         'TK: lol_lv240_demo01 | MK: LolDemo@2026! | Mail: lol.01@example.com | MK Mail: Mail@2026!',
         'Level 240 - Full tướng, 165 skin (Lô #1)'
  UNION ALL SELECT 'LOL-ACC-001', 'INV-LOL-ACC-001-02',
         'lol_lv240_demo02', 'LolDemo@2026#', 'lol.02@example.com', 'Mail@2026#',
         'TK: lol_lv240_demo02 | MK: LolDemo@2026# | Mail: lol.02@example.com | MK Mail: Mail@2026!',
         'Level 240 - Rank Diamond IV, nhiều skin Huyền Thoại (Lô #2)'
  UNION ALL SELECT 'AK-ACC-001', 'INV-AK-ACC-001-01',
         'ak.start01@example.com', 'AkDemo@2026!', 'ak.start01@example.com', 'AkDemo@2026!',
         'TK: ak.start01@example.com | MK: AkDemo@2026! | Mail: ak.start01@example.com | MK Mail: AkDemo@2026!',
         'Starter sạch - 4 Operator 6 sao (Lô #1)'
  UNION ALL SELECT 'AK-ACC-001', 'INV-AK-ACC-001-02',
         'ak.start02@example.com', 'AkDemo@2026#', 'ak.start02@example.com', 'AkDemo@2026#',
         'TK: ak.start02@example.com | MK: AkDemo@2026# | Mail: ak.start02@example.com | MK Mail: AkDemo@2026#',
         'Starter sạch - Chưa qua map chính (Lô #2)'

  -- B. GAME_KEY (15)
  UNION ALL SELECT 'ER-KEY-001', 'INV-ER-KEY-001-01', NULL, NULL, NULL, NULL, 'Key: ER26-DEMO-7K9M-4QP2 | DRM: Steam | Region: Global', 'Key Steam Elden Ring Standard (Lô #1)'
  UNION ALL SELECT 'ER-KEY-001', 'INV-ER-KEY-001-02', NULL, NULL, NULL, NULL, 'Key: ER26-DEMO-3W8N-6TZ5 | DRM: Steam | Region: Global', 'Key Steam Elden Ring Standard (Lô #2)'
  UNION ALL SELECT 'ER-KEY-001', 'INV-ER-KEY-001-03', NULL, NULL, NULL, NULL, 'Key: ER26-DEMO-9V2C-1HJ4 | DRM: Steam | Region: Global', 'Key Steam Elden Ring Standard (Lô #3)'
  UNION ALL SELECT 'CP-KEY-001', 'INV-CP-KEY-001-01', NULL, NULL, NULL, NULL, 'Key: CP77-DEMO-8N3L-5VW1 | DRM: Steam | Region: Global', 'Key Steam Cyberpunk 2077 Standard (Lô #1)'
  UNION ALL SELECT 'CP-KEY-001', 'INV-CP-KEY-001-02', NULL, NULL, NULL, NULL, 'Key: CP77-DEMO-4R7Y-2XB9 | DRM: Steam | Region: Global', 'Key Steam Cyberpunk 2077 Standard (Lô #2)'
  UNION ALL SELECT 'CP-KEY-001', 'INV-CP-KEY-001-03', NULL, NULL, NULL, NULL, 'Key: CP77-DEMO-6F5M-9KD3 | DRM: Steam | Region: Global', 'Key Steam Cyberpunk 2077 Standard (Lô #3)'
  UNION ALL SELECT 'MC-KEY-001', 'INV-MC-KEY-001-01', NULL, NULL, NULL, NULL, 'Key: MCJB-DEMO1-7K2P-9Q4R-3W8N | DRM: Microsoft', 'Key Minecraft Java & Bedrock PC (Lô #1)'
  UNION ALL SELECT 'MC-KEY-001', 'INV-MC-KEY-001-02', NULL, NULL, NULL, NULL, 'Key: MCJB-DEMO2-5T6Y-1H3J-8L2Z | DRM: Microsoft', 'Key Minecraft Java & Bedrock PC (Lô #2)'
  UNION ALL SELECT 'MC-KEY-001', 'INV-MC-KEY-001-03', NULL, NULL, NULL, NULL, 'Key: MCJB-DEMO3-4C9V-2B7N-6M5X | DRM: Microsoft', 'Key Minecraft Java & Bedrock PC (Lô #3)'
  UNION ALL SELECT 'ER-KEY-002', 'INV-ER-KEY-002-01', NULL, NULL, NULL, NULL, 'Key: SOTE-DEMO-2Q4W-6E8R | DRM: Steam (DLC)', 'Key DLC Shadow of the Erdtree (Lô #1)'
  UNION ALL SELECT 'ER-KEY-002', 'INV-ER-KEY-002-02', NULL, NULL, NULL, NULL, 'Key: SOTE-DEMO-5T7Y-9U1I | DRM: Steam (DLC)', 'Key DLC Shadow of the Erdtree (Lô #2)'
  UNION ALL SELECT 'ER-KEY-002', 'INV-ER-KEY-002-03', NULL, NULL, NULL, NULL, 'Key: SOTE-DEMO-3O5P-7A9S | DRM: Steam (DLC)', 'Key DLC Shadow of the Erdtree (Lô #3)'
  UNION ALL SELECT 'CP-KEY-002', 'INV-CP-KEY-002-01', NULL, NULL, NULL, NULL, 'Key: PHLB-DEMO-1D3F-5G7H | DRM: Steam (DLC)', 'Key DLC Phantom Liberty (Lô #1)'
  UNION ALL SELECT 'CP-KEY-002', 'INV-CP-KEY-002-02', NULL, NULL, NULL, NULL, 'Key: PHLB-DEMO-9J1K-3L5Z | DRM: Steam (DLC)', 'Key DLC Phantom Liberty (Lô #2)'
  UNION ALL SELECT 'CP-KEY-002', 'INV-CP-KEY-002-03', NULL, NULL, NULL, NULL, 'Key: PHLB-DEMO-7X9C-1V3B | DRM: Steam (DLC)', 'Key DLC Phantom Liberty (Lô #3)'

  -- C. ITEM_CODE (18)
  UNION ALL SELECT 'HSR-CODE-001', 'INV-HSR-CODE-001-01', NULL, NULL, NULL, NULL, 'Code: HSR-PASS-DEMO-0001 | Region: Global', 'Mã Thẻ Tiếp Tế Tàu Hòa 30 ngày (Lô #1)'
  UNION ALL SELECT 'HSR-CODE-001', 'INV-HSR-CODE-001-02', NULL, NULL, NULL, NULL, 'Code: HSR-PASS-DEMO-0002 | Region: Global', 'Mã Thẻ Tiếp Tế Tàu Hòa 30 ngày (Lô #2)'
  UNION ALL SELECT 'HSR-CODE-001', 'INV-HSR-CODE-001-03', NULL, NULL, NULL, NULL, 'Code: HSR-PASS-DEMO-0003 | Region: Global', 'Mã Thẻ Tiếp Tế Tàu Hòa 30 ngày (Lô #3)'
  UNION ALL SELECT 'GEN-CODE-001', 'INV-GEN-CODE-001-01', NULL, NULL, NULL, NULL, 'Code: GEN-WELK-DEMO-0001 | Region: Global', 'Mã Không Nguyệt Chúc Phúc 30 ngày (Lô #1)'
  UNION ALL SELECT 'GEN-CODE-001', 'INV-GEN-CODE-001-02', NULL, NULL, NULL, NULL, 'Code: GEN-WELK-DEMO-0002 | Region: Global', 'Mã Không Nguyệt Chúc Phúc 30 ngày (Lô #2)'
  UNION ALL SELECT 'GEN-CODE-001', 'INV-GEN-CODE-001-03', NULL, NULL, NULL, NULL, 'Code: GEN-WELK-DEMO-0003 | Region: Global', 'Mã Không Nguyệt Chúc Phúc 30 ngày (Lô #3)'
  UNION ALL SELECT 'ZZZ-CODE-001', 'INV-ZZZ-CODE-001-01', NULL, NULL, NULL, NULL, 'Code: ZZZ-KNOT-DEMO-0001 | Region: Global', 'Mã Hội Viên Inter-Knot 30 ngày (Lô #1)'
  UNION ALL SELECT 'ZZZ-CODE-001', 'INV-ZZZ-CODE-001-02', NULL, NULL, NULL, NULL, 'Code: ZZZ-KNOT-DEMO-0002 | Region: Global', 'Mã Hội Viên Inter-Knot 30 ngày (Lô #2)'
  UNION ALL SELECT 'ZZZ-CODE-001', 'INV-ZZZ-CODE-001-03', NULL, NULL, NULL, NULL, 'Code: ZZZ-KNOT-DEMO-0003 | Region: Global', 'Mã Hội Viên Inter-Knot 30 ngày (Lô #3)'
  UNION ALL SELECT 'VAL-CODE-001', 'INV-VAL-CODE-001-01', NULL, NULL, NULL, NULL, 'RiotPin: RPIN-VN-DEMO-1001 | 1000 VP (VN)', 'Riot Pin 1000 VP server VN (Lô #1)'
  UNION ALL SELECT 'VAL-CODE-001', 'INV-VAL-CODE-001-02', NULL, NULL, NULL, NULL, 'RiotPin: RPIN-VN-DEMO-1002 | 1000 VP (VN)', 'Riot Pin 1000 VP server VN (Lô #2)'
  UNION ALL SELECT 'VAL-CODE-001', 'INV-VAL-CODE-001-03', NULL, NULL, NULL, NULL, 'RiotPin: RPIN-VN-DEMO-1003 | 1000 VP (VN)', 'Riot Pin 1000 VP server VN (Lô #3)'
  UNION ALL SELECT 'FGO-CODE-001', 'INV-FGO-CODE-001-01', NULL, NULL, NULL, NULL, 'GiftCardJP: FGOJ-DEMO-86SQ-0001 | Server: JP', 'Mã thẻ quà tặng JP đổi 86 Saint Quartz (Lô #1)'
  UNION ALL SELECT 'FGO-CODE-001', 'INV-FGO-CODE-001-02', NULL, NULL, NULL, NULL, 'GiftCardJP: FGOJ-DEMO-86SQ-0002 | Server: JP', 'Mã thẻ quà tặng JP đổi 86 Saint Quartz (Lô #2)'
  UNION ALL SELECT 'FGO-CODE-001', 'INV-FGO-CODE-001-03', NULL, NULL, NULL, NULL, 'GiftCardJP: FGOJ-DEMO-86SQ-0003 | Server: JP', 'Mã thẻ quà tặng JP đổi 86 Saint Quartz (Lô #3)'
  UNION ALL SELECT 'AL-CODE-001', 'INV-AL-CODE-001-01', NULL, NULL, NULL, NULL, 'Code: AZLN-TRAD-DEMO-0001 | Server: EN', 'Mã Thẻ Tháng Trade License Azur Lane (Lô #1)'
  UNION ALL SELECT 'AL-CODE-001', 'INV-AL-CODE-001-02', NULL, NULL, NULL, NULL, 'Code: AZLN-TRAD-DEMO-0002 | Server: EN', 'Mã Thẻ Tháng Trade License Azur Lane (Lô #2)'
  UNION ALL SELECT 'AL-CODE-001', 'INV-AL-CODE-001-03', NULL, NULL, NULL, NULL, 'Code: AZLN-TRAD-DEMO-0003 | Server: EN', 'Mã Thẻ Tháng Trade License Azur Lane (Lô #3)'
) v
JOIN products p ON p.sku = v.sku
ON DUPLICATE KEY UPDATE
  account_username = VALUES(account_username),
  account_password = VALUES(account_password),
  account_email = VALUES(account_email),
  account_email_password = VALUES(account_email_password),
  secret_payload_encrypted = VALUES(secret_payload_encrypted),
  display_note = VALUES(display_note);

-- Tự động sinh sẵn 3 đơn vị kho (TK/MK/Email riêng cho ACCOUNT, Key/Code cho GAME_KEY & ITEM_CODE)
-- cho toàn bộ 50 sản phẩm mẫu mở rộng (150 đơn vị kho sẵn sàng bán)
INSERT INTO product_inventory (
  product_id, inventory_code,
  account_username, account_password, account_email, account_email_password,
  secret_payload_encrypted, display_note, inventory_status
)
SELECT
  p.product_id,
  CONCAT('INV-', p.sku, '-0', n.seq) AS inventory_code,
  CASE WHEN p.product_type = 'ACCOUNT' THEN CONCAT(LOWER(REPLACE(p.sku, '-', '_')), '_u0', n.seq) ELSE NULL END AS account_username,
  CASE WHEN p.product_type = 'ACCOUNT' THEN REPLACE(REPLACE(TO_BASE64(CONCAT('Gh@2026!', p.sku, n.seq)), '\n', ''), '\r', '') ELSE NULL END AS account_password,
  CASE WHEN p.product_type = 'ACCOUNT' THEN CONCAT(LOWER(REPLACE(p.sku, '-', '.')), '.0', n.seq, '@gamehub-mail.vn') ELSE NULL END AS account_email,
  CASE WHEN p.product_type = 'ACCOUNT' THEN REPLACE(REPLACE(TO_BASE64(CONCAT('Mail@2026#', n.seq)), '\n', ''), '\r', '') ELSE NULL END AS account_email_password,
  REPLACE(REPLACE(TO_BASE64(
    CASE
      WHEN p.product_type = 'ACCOUNT' THEN CONCAT(
        'TK: ', LOWER(REPLACE(p.sku, '-', '_')), '_u0', n.seq,
        ' | MK: Gh@2026!', p.sku, n.seq,
        ' | Mail: ', LOWER(REPLACE(p.sku, '-', '.')), '.0', n.seq, '@gamehub-mail.vn',
        ' | MK Mail: Mail@2026#', n.seq
      )
      ELSE CONCAT('Key: ', p.sku, '-DEMO-2026-000', n.seq, ' | Region: Global')
    END
  ), '\n', ''), '\r', '') AS secret_payload_encrypted,
  CONCAT('Lô mẫu #', n.seq, ' - ', COALESCE(p.server_name, p.region, 'Global')) AS display_note,
  'AVAILABLE'
FROM products p
CROSS JOIN (SELECT 1 AS seq UNION ALL SELECT 2 UNION ALL SELECT 3) n
WHERE p.sku NOT IN (
  'GEN-ACC-001','HSR-ACC-001','WW-ACC-001','VAL-ACC-001','LOL-ACC-001','AK-ACC-001',
  'ER-KEY-001','CP-KEY-001','MC-KEY-001','ER-KEY-002','CP-KEY-002',
  'HSR-CODE-001','GEN-CODE-001','ZZZ-CODE-001','VAL-CODE-001','FGO-CODE-001','AL-CODE-001'
)
ON DUPLICATE KEY UPDATE
  account_username = VALUES(account_username),
  account_password = VALUES(account_password),
  account_email = VALUES(account_email),
  account_email_password = VALUES(account_email_password),
  secret_payload_encrypted = VALUES(secret_payload_encrypted),
  display_note = VALUES(display_note);

-- 9. WALLETS & COUPONS
INSERT INTO wallets (user_id, balance)
SELECT user_id, CASE email
  WHEN 'nguyenvana@example.com' THEN 500000.00
  WHEN 'tranthib@example.com' THEN 1800000.00
  WHEN 'leminhc@example.com' THEN 300000.00
  ELSE 0.00
END
FROM users
WHERE email IN ('nguyenvana@example.com','tranthib@example.com','leminhc@example.com','phamhoangd@example.com','dothaoe@example.com')
ON DUPLICATE KEY UPDATE balance = VALUES(balance);

INSERT INTO coupons (
  coupon_code, description, discount_type, discount_value,
  minimum_order_value, maximum_discount, usage_limit, per_user_limit,
  starts_at, expires_at, coupon_status
) VALUES
('WELCOME10', 'Giảm 10% cho đơn hàng đầu tiên (tối đa 100k)', 'PERCENT', 10.00, 100000.00, 100000.00, 200, 1, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 'ACTIVE'),
('WIBUGEM10', 'Giảm 10% mọi đơn hàng gacha (tối đa 150k)', 'PERCENT', 10.00, 50000.00, 150000.00, 500, 3, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 'ACTIVE'),
('NEWBIE20K', 'Giảm ngay 20.000đ cho đơn từ 100.000đ', 'FIXED', 20000.00, 100000.00, NULL, 300, 2, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 'ACTIVE'),
('GAMEHUB50K', 'Giảm trực tiếp 50.000đ cho đơn từ 300.000đ', 'FIXED', 50000.00, 300000.00, NULL, 100, 1, '2026-01-01 00:00:00', '2027-06-30 23:59:59', 'ACTIVE'),
('VIP15', 'Giảm 15% cho đơn tài khoản VIP từ 1 triệu (tối đa 300k)', 'PERCENT', 15.00, 1000000.00, 300000.00, 100, 2, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 'ACTIVE'),
('OLD2025', 'Mã tri ân cũ đã hết hạn', 'PERCENT', 20.00, 200000.00, 150000.00, 50, 1, '2025-01-01 00:00:00', '2025-12-31 23:59:59', 'EXPIRED')
ON DUPLICATE KEY UPDATE description = VALUES(description), coupon_status = VALUES(coupon_status);

-- 10. CARTS & CART ITEMS
INSERT INTO carts (user_id, cart_status)
SELECT user_id, 'ACTIVE' FROM users WHERE email IN ('nguyenvana@example.com','tranthib@example.com')
ON DUPLICATE KEY UPDATE cart_status = 'ACTIVE';

INSERT INTO cart_items (cart_id, product_id, quantity)
SELECT c.cart_id, p.product_id, 1
FROM carts c
JOIN users u ON u.user_id = c.user_id
JOIN products p ON p.sku = 'GEN-CODE-001'
WHERE u.email = 'nguyenvana@example.com'
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity);

-- 11. SAMPLE ORDER, PAYMENT & COUPON REDEMPTION
INSERT INTO orders (order_code, user_id, order_status, subtotal, discount_total, total_amount, customer_note)
SELECT 'GH-2026-0001', u.user_id, 'COMPLETED', 789000.00, 50000.00, 739000.00, 'Gửi key sớm giúp mình nhé shop!'
FROM users u WHERE u.email = 'nguyenvana@example.com'
ON DUPLICATE KEY UPDATE order_status = 'COMPLETED';

INSERT INTO order_items (order_id, product_id, sku_snapshot, name_snapshot, unit_price, quantity, line_total, delivery_status, delivered_at)
SELECT o.order_id, p.product_id, p.sku, p.product_name, 789000.00, 1, 789000.00, 'DELIVERED', NOW()
FROM orders o JOIN products p ON p.sku = 'ER-KEY-001'
WHERE o.order_code = 'GH-2026-0001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.order_id AND oi.product_id = p.product_id);

UPDATE product_inventory pi
JOIN order_items oi ON oi.sku_snapshot = 'ER-KEY-001'
JOIN orders o ON o.order_id = oi.order_id AND o.order_code = 'GH-2026-0001'
SET pi.inventory_status = 'SOLD', pi.order_item_id = oi.order_item_id, pi.sold_at = NOW()
WHERE pi.inventory_code = 'INV-ER-KEY-001-01';

INSERT INTO payments (user_id, order_id, payment_purpose, payment_method, provider_name, provider_transaction_code, amount, payment_status, raw_response, paid_at)
SELECT o.user_id, o.order_id, 'ORDER', 'VNPAY', 'VNPay', 'VNP202612230001', 739000.00, 'PAID', JSON_OBJECT('vnp_ResponseCode', '00'), NOW()
FROM orders o WHERE o.order_code = 'GH-2026-0001'
ON DUPLICATE KEY UPDATE payment_status = 'PAID';

INSERT INTO coupon_redemptions (coupon_id, user_id, order_id, discount_amount)
SELECT c.coupon_id, o.user_id, o.order_id, 50000.00
FROM coupons c JOIN orders o ON o.order_code = 'GH-2026-0001'
WHERE c.coupon_code = 'GAMEHUB50K'
ON DUPLICATE KEY UPDATE discount_amount = VALUES(discount_amount);

-- 12. REVIEWS & FAVORITES
INSERT INTO reviews (product_id, user_id, order_item_id, rating, comment, review_status)
SELECT oi.product_id, o.user_id, oi.order_item_id, 5, 'Giao key siêu nhanh, kích hoạt Steam ăn ngay!', 'VISIBLE'
FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
WHERE o.order_code = 'GH-2026-0001'
ON DUPLICATE KEY UPDATE comment = VALUES(comment);

INSERT INTO favorites (user_id, product_id)
SELECT u.user_id, p.product_id
FROM users u JOIN products p ON p.sku = 'HSR-ACC-001'
WHERE u.email = 'nguyenvana@example.com'
ON DUPLICATE KEY UPDATE created_at = favorites.created_at;

INSERT INTO favorites (user_id, product_id)
SELECT u.user_id, p.product_id
FROM users u JOIN products p ON p.sku = 'ER-KEY-001'
WHERE u.email = 'tranthib@example.com'
ON DUPLICATE KEY UPDATE created_at = favorites.created_at;

-- 13. SUPPORT TICKETS & MESSAGES
INSERT INTO support_tickets (ticket_code, user_id, order_id, assigned_staff_id, subject, priority, ticket_status)
SELECT 'TK-2026-0001', u.user_id, o.order_id, s.user_id, 'Hỏi cách kích hoạt key Elden Ring trên Steam', 'NORMAL', 'RESOLVED'
FROM users u
JOIN orders o ON o.order_code = 'GH-2026-0001'
JOIN users s ON s.email = 'staff@gamehub.com'
WHERE u.email = 'nguyenvana@example.com'
ON DUPLICATE KEY UPDATE ticket_status = 'RESOLVED';

INSERT INTO ticket_messages (ticket_id, sender_user_id, message_content, is_internal)
SELECT t.ticket_id, u.user_id, 'Mình vừa mua đơn GH-2026-0001, nhập key ở mục nào trên Steam vậy shop?', FALSE
FROM support_tickets t JOIN users u ON u.email = 'nguyenvana@example.com'
WHERE t.ticket_code = 'TK-2026-0001'
  AND NOT EXISTS (SELECT 1 FROM ticket_messages tm WHERE tm.ticket_id = t.ticket_id);

INSERT INTO ticket_messages (ticket_id, sender_user_id, message_content, is_internal)
SELECT t.ticket_id, s.user_id, 'Bạn mở Steam -> Games -> Activate a Product on Steam rồi dán key vào là xong nhé.', FALSE
FROM support_tickets t JOIN users s ON s.email = 'staff@gamehub.com'
WHERE t.ticket_code = 'TK-2026-0001'
  AND (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = t.ticket_id) = 1;
