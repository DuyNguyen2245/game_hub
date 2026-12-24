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
('Blue Archive', 'blue-archive', 'Nexon Games', 'Game nhập vai chiến thuật gacha học đường nổi tiếng tại thành phố Kivotos.', '/images/games/blue-archive.svg', 'ACTIVE'),
('Honkai Impact 3rd', 'honkai-impact-3rd', 'HoYoverse', 'Game hành động chặt chém 3D tốc độ cao với dàn Valkyrie huyền thoại.', '/images/games/honkai-impact-3rd.svg', 'ACTIVE'),
('Punishing: Gray Raven', 'punishing-gray-raven', 'Kuro Games', 'Game hành động sci-fi chặt chém cực mượt với hệ thống Construct.', '/images/games/punishing-gray-raven.svg', 'ACTIVE'),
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
 'PC/Mobile', 'ASIA', 'Asia', 'Acc cá voi cấp tối đa TB70, đủ mọi đội hình meta, full sao mọi chế độ.',... (Còn 74 KB)