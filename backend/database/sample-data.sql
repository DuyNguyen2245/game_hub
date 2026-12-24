USE gamehub;

-- ============================================================
-- 1. ROLES (3 roles)
-- ============================================================
INSERT INTO roles (role_code, role_name, description) VALUES
('ADMIN', 'Quản trị viên', 'Quản lý toàn bộ hệ thống'),
('STAFF', 'Nhân viên', 'Xử lý đơn hàng, kho và hỗ trợ khách hàng'),
('CUSTOMER', 'Khách hàng', 'Mua và sử dụng sản phẩm trên website')
ON DUPLICATE KEY UPDATE
  role_name = VALUES(role_name),
  description = VALUES(description);

-- ============================================================
-- 2. USERS (5 ADMIN + 5 STAFF + 5 CUSTOMER = 15 users)
-- Mật khẩu chung cho tất cả tài khoản: matkhau123
-- BCrypt hash (cost 12): $2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW
-- ============================================================
INSERT INTO users (full_name, email, password_hash, phone, avatar_url, user_status) VALUES
-- 5 ADMIN
('Administrator', 'admin@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000001', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin1', 'ACTIVE'),
('Admin Bảo Ngọc', 'admin2@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000002', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin2', 'ACTIVE'),
('Admin Minh Khôi', 'admin3@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000003', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin3', 'ACTIVE'),
('Admin Gia Huy', 'admin4@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000004', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin4', 'ACTIVE'),
('Admin Thanh Tùng', 'admin5@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0900000005', 'https://api.dicebear.com/9.x/bottts/svg?seed=Admin5', 'ACTIVE'),

-- 5 STAFF
('Nhân viên Hỗ trợ', 'staff@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000001', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff1', 'ACTIVE'),
('Staff Lan Anh', 'staff2@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000002', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff2', 'ACTIVE'),
('Staff Đức Mạnh', 'staff3@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000003', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff3', 'ACTIVE'),
('Staff Thu Hà', 'staff4@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000004', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff4', 'ACTIVE'),
('Staff Quang Vinh', 'staff5@gamehub.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0901000005', 'https://api.dicebear.com/9.x/adventurer/svg?seed=Staff5', 'ACTIVE'),

-- 5 CUSTOMER
('Nguyễn Văn A', 'nguyenvana@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345678', 'https://api.dicebear.com/9.x/avataaars/svg?seed=NguyenVanA', 'ACTIVE'),
('Trần Thị B', 'tranthib@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345679', 'https://api.dicebear.com/9.x/avataaars/svg?seed=TranThiB', 'ACTIVE'),
('Lê Minh C', 'leminhc@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345680', 'https://api.dicebear.com/9.x/avataaars/svg?seed=LeMinhC', 'ACTIVE'),
('Phạm Hoàng D', 'phamhoangd@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345681', 'https://api.dicebear.com/9.x/avataaars/svg?seed=PhamHoangD', 'LOCKED'),
('Đỗ Thảo E', 'dothaoe@example.com', '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', '0912345682', 'https://api.dicebear.com/9.x/avataaars/svg?seed=DoThaoE', 'PENDING_VERIFICATION')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  avatar_url = VALUES(avatar_url),
  user_status = VALUES(user_status);

-- Dọn sạch role dư của nhóm CUSTOMER (nếu có) và gán đúng 1 role/người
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

-- ============================================================
-- 3. GAMES (12 games - đã bỏ PUBG, thêm 3 game gacha)
-- ============================================================
INSERT INTO games (game_name, slug, publisher, description, cover_url, game_status) VALUES
('Genshin Impact', 'genshin-impact', 'HoYoverse', 'Game hành động phiêu lưu thế giới mở.', '/images/games/genshin-impact.png', 'ACTIVE'),
('Zenless Zone Zero', 'zenless-zone-zero', 'HoYoverse', 'Game hành động nhập vai đô thị.', '/images/games/zenless-zone-zero.png', 'ACTIVE'),
('Honkai: Star Rail', 'honkai-star-rail', 'HoYoverse', 'Game nhập vai chiến thuật theo lượt bối cảnh vũ trụ.', '/images/games/honkai-star-rail.png', 'ACTIVE'),
('Wuthering Waves', 'wuthering-waves', 'Kuro Games', 'Game hành động thế giới mở nhịp độ nhanh.', '/images/games/wuthering-waves.png', 'ACTIVE'),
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
  cover_url = VALUES(cover_url),
  game_status = VALUES(game_status);

-- ============================================================
-- 4. PRODUCT CATEGORIES
-- ============================================================
INSERT INTO product_categories (category_name, slug, description, category_status) VALUES
('Tài khoản game', 'tai-khoan-game', 'Tài khoản game kỹ thuật số.', 'ACTIVE'),
('Tài khoản reroll', 'tai-khoan-reroll', 'Tài khoản khởi đầu / reroll.', 'ACTIVE'),
('Tài khoản VIP / Endgame', 'tai-khoan-vip-endgame', 'Tài khoản cấp cao, nhiều nhân vật và skin hiếm.', 'ACTIVE'),
('Mã kích hoạt', 'ma-kich-hoat', 'Key bản quyền kích hoạt game.', 'ACTIVE'),
('Vật phẩm in-game', 'vat-pham-in-game', 'Thẻ tháng, gói nạp, mã quà tặng trong game.', 'ACTIVE')
ON DUPLICATE KEY UPDATE
  category_name = VALUES(category_name),
  category_status = VALUES(category_status);

-- ============================================================
-- 5. PRODUCTS (6 ACCOUNT + 5 GAME_KEY + 6 ITEM_CODE = 17 products)
-- ============================================================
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
 JSON_OBJECT('duration_days', 30, 'reward', '500 Gems + Daily Cubes'), 195000.00, 179000.00, 'ACTIVE')
ON DUPLICATE KEY UPDATE
  product_name = VALUES(product_name),
  price = VALUES(price),
  sale_price = VALUES(sale_price),
  product_status = VALUES(product_status);

-- ============================================================
-- 6. PRODUCT IMAGES (đồng bộ theo cover_url của từng game)
-- ============================================================
DELETE FROM product_images;

INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
SELECT p.product_id, g.cover_url, TRUE, 1
FROM products p
JOIN games g ON g.game_id = p.game_id;

-- ============================================================
-- 7. PRODUCT INVENTORY (payload demo giả lập đã mã hóa)
-- ============================================================
INSERT INTO product_inventory (product_id, inventory_code, secret_payload_encrypted, display_note, inventory_status)
SELECT product_id, CONCAT('INV-', sku, '-01'), CONCAT('ENC::DEMO_PAYLOAD_', sku, '_01'), 'Tồn kho demo #1', 'AVAILABLE'
FROM products
ON DUPLICATE KEY UPDATE display_note = VALUES(display_note);

INSERT INTO product_inventory (product_id, inventory_code, secret_payload_encrypted, display_note, inventory_status)
SELECT product_id, CONCAT('INV-', sku, '-02'), CONCAT('ENC::DEMO_PAYLOAD_', sku, '_02'), 'Tồn kho demo #2', 'AVAILABLE'
FROM products
WHERE product_type IN ('GAME_KEY', 'ITEM_CODE')
ON DUPLICATE KEY UPDATE display_note = VALUES(display_note);

-- ============================================================
-- 8. WALLETS & COUPONS
-- ============================================================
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
('GAMEHUB50K', 'Giảm trực tiếp 50.000đ cho đơn từ 300.000đ', 'FIXED', 50000.00, 300000.00, 50000.00, 100, 1, '2026-01-01 00:00:00', '2027-06-30 23:59:59', 'ACTIVE'),
('OLD2025', 'Mã tri ân cũ đã hết hạn', 'PERCENT', 20.00, 200000.00, 150000.00, 50, 1, '2025-01-01 00:00:00', '2025-12-31 23:59:59', 'EXPIRED')
ON DUPLICATE KEY UPDATE description = VALUES(description), coupon_status = VALUES(coupon_status);

-- ============================================================
-- 9. CARTS & CART ITEMS
-- ============================================================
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

-- ============================================================
-- 10. ORDERS, ORDER ITEMS, PAYMENTS, COUPON REDEMPTIONS
-- ============================================================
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

-- ============================================================
-- 11. REVIEWS & FAVORITES
-- ============================================================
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

-- ============================================================
-- 12. SUPPORT TICKETS & MESSAGES
-- ============================================================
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

