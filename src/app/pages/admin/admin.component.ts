import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ProductApiService } from '../../core/services/product-api.service';
import { GameApiService } from '../../core/services/game-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { OrderService } from '../../core/services/order.service';
import { CouponApiService } from '../../core/services/coupon-api.service';
import { TicketApiService, TicketResponse } from '../../core/services/ticket-api.service';
import { AuthApiService } from '../../core/services/auth-api.service';
import { ToastService } from '../../core/services/toast.service';
import { VisualAssetApiService } from '../../core/services/visual-asset-api.service';
import { InventoryResponse, ProductResourceItem, ProductResponse, StockResponse } from '../../core/models/product.model';
import { GameResponse, CategoryResponse } from '../../core/models/catalog.model';
import { CouponRequest, CouponResponse, OrderResponse } from '../../core/models/order.model';
import { AdminUserResponse, AdminWalletTransactionResponse } from '../../core/models/auth.model';
import { parseSecretFields } from '../../core/utils/secret-parser.util';
import {
  FacetVisualInfo,
  getGameCoverFallback,
  getGameFilterMeta,
  loadCatalogSuggestionsForGame,
  normalizeVisualKey,
  resolveFacetVisual,
  resolveGameCoverUrl
} from '../../core/utils/gacha-visual-catalog.util';

type AdminTab = 'DASHBOARD' | 'PRODUCTS' | 'GAMES' | 'CATEGORIES' | 'COUPONS' | 'ORDERS' | 'USERS' | 'STOCK' | 'TICKETS' | 'SETTINGS';
type AdminTableKey = 'games' | 'categories' | 'orders' | 'users' | 'stock';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-wrapper">
      <!-- Mobile Sidebar Overlay -->
      <div *ngIf="sidebarOpen" class="sidebar-overlay" (click)="sidebarOpen = false"></div>

      <!-- SIDEBAR -->
      <aside class="admin-sidebar" [class.sidebar-open]="sidebarOpen">
        <div class="sidebar-brand">
          <div class="brand-text">
            <span class="wibu">WIBU</span><span class="gem">GEM</span>
            <span class="admin-pill">ADMIN</span>
          </div>
          <div class="brand-sub">GameHub Control Center</div>
        </div>

        <!-- Current Admin Info -->
        <div class="admin-user-card" *ngIf="authService.currentUser$ | async as user">
          <div class="avatar">{{ getInitials(user.fullName) }}</div>
          <div class="user-details">
            <div class="name">{{ user.fullName }}</div>
            <div class="roles">
              <span *ngFor="let r of user.roles" class="role-badge">{{ r }}</span>
            </div>
          </div>
        </div>

        <!-- Navigation Menu -->
        <nav class="sidebar-nav">
          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'DASHBOARD'" 
            (click)="activeTab = 'DASHBOARD'; sidebarOpen = false">
            <span class="icon">📊</span>
            <span>Tổng quan hệ thống</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'PRODUCTS'" 
            (click)="activeTab = 'PRODUCTS'; sidebarOpen = false">
            <span class="icon">📦</span>
            <span>Quản lý sản phẩm</span>
            <span class="badge-count">{{ products.length }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'GAMES'" 
            (click)="activeTab = 'GAMES'; sidebarOpen = false">
            <span class="icon">🎮</span>
            <span>Danh mục game</span>
            <span class="badge-count">{{ games.length }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'CATEGORIES'" 
            (click)="activeTab = 'CATEGORIES'; sidebarOpen = false">
            <span class="icon">🏷️</span>
            <span>Loại sản phẩm</span>
            <span class="badge-count">{{ categories.length }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'COUPONS'" 
            (click)="activeTab = 'COUPONS'; sidebarOpen = false">
            <span class="icon">🎟️</span>
            <span>Mã giảm giá (Coupon)</span>
            <span class="badge-count">{{ coupons.length }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'ORDERS'" 
            (click)="activeTab = 'ORDERS'; sidebarOpen = false">
            <span class="icon">📋</span>
            <span>Đơn hàng & Giao dịch</span>
            <span class="badge-count">{{ orders.length }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'USERS'" 
            (click)="activeTab = 'USERS'; sidebarOpen = false">
            <span class="icon">👥</span>
            <span>Người dùng & Phân quyền</span>
            <span class="badge-count">{{ users.length }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'STOCK'" 
            (click)="activeTab = 'STOCK'; sidebarOpen = false">
            <span class="icon">📈</span>
            <span>Tồn kho </span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'TICKETS'" 
            (click)="activeTab = 'TICKETS'; sidebarOpen = false">
            <span class="icon">💬</span>
            <span>Phiếu hỗ trợ</span>
            <span class="badge-count">{{ getOpenTicketCount() }}</span>
          </button>

          <button 
            type="button" 
            class="nav-btn" 
            [class.active]="activeTab === 'SETTINGS'" 
            (click)="activeTab = 'SETTINGS'; sidebarOpen = false">
            <span class="icon">⚙️</span>
            <span>Cài đặt hệ thống</span>
          </button>
        </nav>

        <!-- Sidebar Footer Action -->
        <div class="sidebar-footer">
          <button type="button" class="btn-sidebar-action shop" (click)="goToShop()">
            <span>🛒</span> Về trang mua hàng
          </button>
          <button type="button" class="btn-sidebar-action logout" (click)="logout()">
            <span>🚪</span> Đăng xuất
          </button>
        </div>
      </aside>

      <!-- MAIN CONTENT AREA -->
      <main class="admin-main">
        <!-- Topbar -->
        <header class="admin-topbar">
          <div class="topbar-left">
            <!-- Mobile hamburger button -->
            <button type="button" class="btn-hamburger" (click)="sidebarOpen = !sidebarOpen">☰</button>
            <h1 class="page-title">{{ getTabTitle() }}</h1>
            <div class="breadcrumbs">Trang quản trị / {{ getTabTitle() }}</div>
          </div>

          <div class="topbar-right">
            <button type="button" class="btn-pill btn-pill-outline btn-pill-sm" (click)="goToShop()">
              🛒 Xem trang khách hàng
            </button>
            <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="logout()">
              Đăng xuất
            </button>
          </div>
        </header>

        <!-- Dynamic Content Body -->
        <div class="admin-content">
          <!-- 1. DASHBOARD OVERVIEW -->
          <div *ngIf="activeTab === 'DASHBOARD'" class="view-dashboard">
            <!-- 4 Stat KPI Cards -->
            <div class="stats-row">
              <div class="stat-box primary">
                <div class="stat-icon">💰</div>
                <div class="stat-data">
                  <div class="stat-value">{{ calculateTotalRevenue() | number:'1.0-0' }}đ</div>
                  <div class="stat-title">Doanh thu hệ thống</div>
                </div>
              </div>

              <div class="stat-box success">
                <div class="stat-icon">📋</div>
                <div class="stat-data">
                  <div class="stat-value">{{ orders.length }}</div>
                  <div class="stat-title">Đơn hàng hoàn tất</div>
                </div>
              </div>

              <div class="stat-box warning">
                <div class="stat-icon">📦</div>
                <div class="stat-data">
                  <div class="stat-value">{{ calculateTotalStock() }}</div>
                  <div class="stat-title">Tài khoản khả dụng trong kho</div>
                </div>
              </div>

              <div class="stat-box info">
                <div class="stat-icon">👥</div>
                <div class="stat-data">
                  <div class="stat-value">{{ users.length }}</div>
                  <div class="stat-title">Người dùng đăng ký</div>
                </div>
              </div>
            </div>

            <!-- Quick Management Shortcuts -->
            <div class="quick-cards-grid">
              <div class="dash-card">
                <div class="card-head">
                  <h3>Đơn hàng mới nhận</h3>
                  <button type="button" class="link-btn" (click)="activeTab = 'ORDERS'">Xem tất cả →</button>
                </div>
                <div class="table-compact" *ngIf="orders.length > 0; else noOrders">
                  <table>
                    <thead>
                      <tr>
                        <th>Mã đơn</th>
                        <th>Sản phẩm</th>
                        <th>Tổng tiền</th>
                        <th>Giảm giá</th>
                        <th>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let o of orders.slice(0, 5)">
                        <td><code>{{ o.orderCode }}</code></td>
                        <td>{{ (o.items && o.items[0]) ? (o.items[0].productName | slice:0:22) + '...' : 'Sản phẩm' }}</td>
                        <td><strong>{{ o.totalAmount | number:'1.0-0' }}đ</strong></td>
                        <td>{{ o.discountTotal | number:'1.0-0' }}đ</td>
                        <td><span class="badge-pill badge-stock">{{ o.orderStatus }}</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <ng-template #noOrders>
                  <p class="empty-hint">Chưa có đơn hàng nào trong hệ thống.</p>
                </ng-template>
              </div>

              <div class="dash-card">
                <div class="card-head">
                  <h3>Cảnh báo kho tài khoản (≤ 5 acc)</h3>
                  <button type="button" class="link-btn" (click)="activeTab = 'STOCK'">Chi tiết kho →</button>
                </div>
                <div class="low-stock-list" *ngIf="getLowStockProducts().length > 0; else noLowStock">
                  <div *ngFor="let p of getLowStockProducts()" class="low-stock-item">
                    <img [src]="p.game.coverUrl || defaultCover" class="low-stock-img" />
                    <div class="low-stock-info">
                      <div class="name">{{ p.name }}</div>
                      <div class="game">{{ p.game.name }} · SKU: {{ p.sku }}</div>
                    </div>
                    <span class="stock-alert-badge">{{ getAvailableStock(p.id) }} còn lại</span>
                  </div>
                </div>
                <ng-template #noLowStock>
                  <p class="empty-hint">✅ Kho hàng đang đủ. Không có sản phẩm nào sắp hết.</p>
                </ng-template>
              </div>
            </div>

            <!-- Mini Bar Chart: Stock per game -->
            <div class="dash-card" style="margin-top: 24px">
              <div class="card-head">
                <h3>📊 Phân bố tồn kho theo Game</h3>
                <button type="button" class="link-btn" (click)="activeTab = 'PRODUCTS'">Quản lý sản phẩm →</button>
              </div>
              <div class="mini-chart">
                <div *ngFor="let g of games" class="chart-row">
                  <div class="chart-label">{{ g.name }}</div>
                  <div class="chart-bar-wrap">
                    <div class="chart-bar" [style.width]="getGameStockPercent(g.id) + '%'"></div>
                    <span class="chart-val">{{ getGameStock(g.id) }} đơn vị</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. PRODUCTS TAB -->
          <div *ngIf="activeTab === 'PRODUCTS'" class="view-products">
            <div class="action-bar">
              <div class="search-filter-group">
                <input 
                  type="text" 
                  [(ngModel)]="productFilterKeyword" 
                  placeholder="Tìm theo tên sản phẩm, SKU..." 
                  class="input-search" />
                <select [(ngModel)]="filterGameId" class="select-filter">
                  <option [ngValue]="undefined">-- Tất cả Game --</option>
                  <option *ngFor="let g of games" [ngValue]="g.id">{{ g.name }}</option>
                </select>
              </div>
              <button type="button" class="btn-pill btn-pill-primary" (click)="openProductCreateModal()">
                + Thêm sản phẩm mới
              </button>
            </div>

            <!-- Product Create / Edit Modal (Wide & Spacious Layout + Visual Catalog Picker) -->
            <div *ngIf="showProductModal" class="modal-backdrop-custom">
              <div class="modal-card-custom modal-xl">
                <div class="modal-header-custom">
                  <div>
                    <h3 style="margin: 0;">{{ editingProductId ? '✏️ Chỉnh sửa sản phẩm #' + editingProductId : '✨ Tạo sản phẩm / Tài khoản mới' }}</h3>
                    <div style="font-size: 12px; color: var(--wg-ink-3); margin-top: 2px;">
                      Điền thông tin sản phẩm, chọn nhanh nhân vật/vũ khí có ảnh tự động hoặc kéo thả ảnh riêng.
                    </div>
                  </div>
                  <button class="btn-close-custom" (click)="showProductModal = false">✕</button>
                </div>

                <div class="modal-body-custom modal-body-spacious">
                  <!-- SECTION 1: THÔNG TIN CƠ BẢN -->
                  <div class="modal-section-card">
                    <div class="modal-section-title">1️⃣ Thông tin cơ bản & Giá bán</div>
                    <div class="form-grid-3">
                      <div class="form-field span-2">
                        <label>Tên sản phẩm *</label>
                        <input type="text" [(ngModel)]="prodForm.name" placeholder="Ví dụ: Acc Wuthering Waves UL60 - Jinhsi + Changli + Trấn..." />
                      </div>
                      <div class="form-field">
                        <label>Mã SKU *</label>
                        <input type="text" [(ngModel)]="prodForm.sku" placeholder="WW-ACC-001" />
                      </div>

                      <div class="form-field">
                        <label>Thuộc Game *</label>
                        <select [(ngModel)]="prodForm.gameId" (ngModelChange)="onProductGameChange()">
                          <option *ngFor="let g of games" [ngValue]="g.id">{{ g.name }}</option>
                        </select>
                      </div>
                      <div class="form-field">
                        <label>Thuộc Danh mục *</label>
                        <select [(ngModel)]="prodForm.categoryId">
                          <option *ngFor="let c of categories" [ngValue]="c.id">{{ c.name }}</option>
                        </select>
                      </div>
                      <div class="form-field">
                        <label>Loại sản phẩm</label>
                        <select [(ngModel)]="prodForm.type">
                          <option value="ACCOUNT">Tài khoản (ACCOUNT)</option>
                          <option value="GAME_KEY">Game Key (GAME_KEY)</option>
                          <option value="ITEM_CODE">Mã vật phẩm (ITEM_CODE)</option>
                        </select>
                      </div>

                      <div class="form-field">
                        <label>Giá niêm yết (VNĐ) *</label>
                        <input type="number" [(ngModel)]="prodForm.price" />
                      </div>
                      <div class="form-field">
                        <label>Giá khuyến mãi (VNĐ)</label>
                        <input type="number" [(ngModel)]="prodForm.salePrice" placeholder="Bỏ trống nếu không sale" />
                      </div>
                      <div class="form-field">
                        <label>Trạng thái hiển thị</label>
                        <select [(ngModel)]="prodForm.status">
                          <option value="ACTIVE">ACTIVE (Đang bán)</option>
                          <option value="DRAFT">DRAFT (Nháp)</option>
                          <option value="HIDDEN">HIDDEN (Ẩn)</option>
                        </select>
                      </div>

                      <div class="form-field">
                        <label>Nền tảng (Platform)</label>
                        <input type="text" [(ngModel)]="prodForm.platform" placeholder="PC/Mobile..." />
                      </div>
                      <div class="form-field">
                        <label>Server (Máy chủ)</label>
                        <input type="text" [(ngModel)]="prodForm.serverName" placeholder="Asia, SEA, Global..." />
                      </div>
                      <div class="form-field">
                        <label>Slug URL</label>
                        <input type="text" [(ngModel)]="prodForm.slug" placeholder="Tự động tạo theo tên nếu bỏ trống" />
                      </div>

                      <div class="form-field span-3">
                        <label>Mô tả chi tiết</label>
                        <textarea [(ngModel)]="prodForm.description" rows="2" placeholder="Ghi chú nổi bật về tài khoản: trắng thông tin, đổi mail gốc, clear endgame..."></textarea>
                      </div>
                    </div>
                  </div>

                  <!-- SECTION 2: TÀI NGUYÊN & CHỌN NHANH NHÂN VẬT / VŨ KHÍ CÓ ẢNH -->
                  <div class="modal-section-card">
                    <div class="resource-editor-head">
                      <div class="modal-section-title" style="margin: 0;">2️⃣ Tài nguyên trong tài khoản & Ảnh Nhân vật / Vũ khí</div>
                      <div class="resource-preset-btns">
                        <button type="button" class="action-btn" (click)="applyResourcePreset('REROLL')">⚡ Mẫu Reroll</button>
                        <button type="button" class="action-btn edit" (click)="applyResourcePreset('ENDGAME')">👑 Mẫu Endgame</button>
                        <button type="button" class="action-btn" (click)="addResourceRow()">+ Thêm dòng</button>
                      </div>
                    </div>

                    <div class="resource-hint">
                      Mẹo: Nhập nhiều <strong>Nhân vật</strong> hoặc <strong>Vũ khí</strong> cách nhau bằng dấu phẩy, hoặc bấm chọn trực tiếp ở bảng ảnh bên dưới để tránh gõ sai tên. Hệ thống tự động lấy ảnh chính chủ theo tên; nếu nhân vật mới chưa có ảnh, bấm <strong>📷 Gán ảnh riêng</strong>.
                    </div>

                    <div *ngIf="prodResources.length === 0" class="resource-empty">
                      Chưa có dòng tài nguyên nào. Chọn mẫu nhanh bên trên, bấm <strong>+ Thêm dòng</strong>, hoặc bấm chọn nhân vật ở bảng ảnh bên dưới.
                    </div>

                    <div *ngFor="let r of prodResources; let i = index" class="resource-row spacious">
                      <select [(ngModel)]="r.key" (ngModelChange)="onResourceKeyChange(r)" class="res-key-select">
                        <option value="gems">💎 Gems / Nguyên Thạch</option>
                        <option value="pulls">🎫 Vé quay (Pulls)</option>
                        <option value="characters">⭐ Nhân vật</option>
                        <option value="weapons">⚔️ Vũ khí / Kiếm</option>
                        <option value="map_progress">🗺️ Tiến trình Map</option>
                        <option value="level">📈 Cấp độ (AR / UL)</option>
                        <option value="pity">🎯 Pity / Bảo hiểm</option>
                        <option value="custom">🔖 Khác (Tùy chỉnh)</option>
                      </select>
                      <input type="text" [(ngModel)]="r.label" placeholder="Tên hiển thị" class="res-label-input" />
                      <input type="text" [(ngModel)]="r.value" [placeholder]="getResourcePlaceholder(r.key)" class="res-val-input" />
                      <button type="button" class="btn-res-del" (click)="removeResourceRow(i)" title="Xóa dòng">✕</button>
                    </div>

                    <!-- LIVE PREVIEW OF ENTERED CHARACTERS & WEAPONS + STATUS -->
                    <div
                      *ngIf="(!isSelectedProductGameHideCharacters() && getProductResourceTokens('character').length > 0) || (!isSelectedProductGameHideWeapons() && getProductResourceTokens('weapon').length > 0)"
                      class="avp-preview-box">
                      <div class="avp-preview-head">
                        <span>👁️ Xem trước ảnh hiển thị ngoài Trang chủ (tự nhận diện theo tên)</span>
                      </div>

                      <div *ngIf="!isSelectedProductGameHideCharacters() && getProductResourceTokens('character').length > 0" class="avp-chip-group">
                        <span class="avp-group-lbl">⭐ Nhân vật:</span>
                        <div class="avp-chips-wrap">
                          <div *ngFor="let ch of getProductResourceTokens('character')" class="avp-chip" [class.missing]="!ch.isStaticHit">
                            <img [src]="ch.imageUrl" [alt]="ch.name" referrerpolicy="no-referrer" (error)="onAdminVisualImgError($event, ch.fallbackUrl)" />
                            <div class="avp-chip-info">
                              <strong>{{ ch.name }}</strong>
                              <small *ngIf="ch.source === 'custom'" class="st-custom">📌 Ảnh riêng</small>
                              <small *ngIf="ch.source === 'static' || ch.source === 'live'" class="st-auto">✨ Tự động</small>
                              <small *ngIf="!ch.isStaticHit" class="st-warn">⚠️ Chưa có ảnh</small>
                            </div>
                            <button
                              type="button"
                              class="avp-chip-upload"
                              (click)="openCustomVisualUploader('CHARACTER', ch.name)"
                              title="Tải / đổi ảnh riêng cho nhân vật này">
                              📷
                            </button>
                            <button
                              type="button"
                              class="avp-chip-remove"
                              (click)="toggleSuggestionInProductResource('character', ch.name)"
                              title="Bỏ khỏi danh sách">
                              ✕
                            </button>
                          </div>
                        </div>
                      </div>

                      <div *ngIf="!isSelectedProductGameHideWeapons() && getProductResourceTokens('weapon').length > 0" class="avp-chip-group">
                        <span class="avp-group-lbl">⚔️ Vũ khí:</span>
                        <div class="avp-chips-wrap">
                          <div *ngFor="let wp of getProductResourceTokens('weapon')" class="avp-chip" [class.missing]="!wp.isStaticHit">
                            <img [src]="wp.imageUrl" [alt]="wp.name" referrerpolicy="no-referrer" (error)="onAdminVisualImgError($event, wp.fallbackUrl)" />
                            <div class="avp-chip-info">
                              <strong>{{ wp.name }}</strong>
                              <small *ngIf="wp.source === 'custom'" class="st-custom">📌 Ảnh riêng</small>
                              <small *ngIf="wp.source === 'static' || wp.source === 'live'" class="st-auto">✨ Tự động</small>
                              <small *ngIf="!wp.isStaticHit" class="st-warn">⚠️ Chưa có ảnh</small>
                            </div>
                            <button
                              type="button"
                              class="avp-chip-upload"
                              (click)="openCustomVisualUploader('WEAPON', wp.name)"
                              title="Tải / đổi ảnh riêng cho vũ khí này">
                              📷
                            </button>
                            <button
                              type="button"
                              class="avp-chip-remove"
                              (click)="toggleSuggestionInProductResource('weapon', wp.name)"
                              title="Bỏ khỏi danh sách">
                              ✕
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- VISUAL SUGGESTION PICKER + CUSTOM IMAGE UPLOADER -->
                    <div class="avp-picker-shell">
                      <div class="avp-toolbar">
                        <div class="avp-tabs">
                          <button
                            *ngIf="!isSelectedProductGameHideCharacters()"
                            type="button"
                            class="avp-tab-btn"
                            [class.active]="adminPickerTab === 'character'"
                            (click)="adminPickerTab = 'character'">
                            ⭐ Chọn nhanh Nhân vật ({{ adminCharSuggestions.length }})
                          </button>
                          <button
                            *ngIf="!isSelectedProductGameHideWeapons()"
                            type="button"
                            class="avp-tab-btn"
                            [class.active]="adminPickerTab === 'weapon'"
                            (click)="adminPickerTab = 'weapon'">
                            {{ isSelectedProductGameHideCharacters() ? '🔫 Chọn nhanh Skin Súng & Dao' : '⚔️ Chọn nhanh Vũ khí' }} ({{ adminWeaponSuggestions.length }})
                          </button>
                        </div>

                        <div class="avp-right-actions">
                          <button
                            type="button"
                            class="action-btn edit"
                            (click)="openCustomVisualUploader(isSelectedProductGameHideCharacters() || (adminPickerTab === 'weapon' && !isSelectedProductGameHideWeapons()) ? 'WEAPON' : 'CHARACTER', '')">
                            📷 Gán / Kéo thả ảnh mới
                          </button>
                          <button
                            type="button"
                            class="action-btn"
                            (click)="showAdminVisualPicker = !showAdminVisualPicker">
                            {{ showAdminVisualPicker ? 'Thu gọn ▴' : 'Mở bảng chọn ▾' }}
                          </button>
                        </div>
                      </div>

                      <!-- Inline Custom Image Upload Box -->
                      <div *ngIf="showCustomVisualForm" class="avp-custom-uploader">
                        <div class="avp-cu-head">
                          <strong>📷 Gán ảnh tùy chỉnh (lưu vào Database cho cả Trang chủ & Admin)</strong>
                          <button type="button" class="btn-close-custom" (click)="showCustomVisualForm = false">✕</button>
                        </div>
                        <div class="avp-cu-grid">
                          <div class="form-field">
                            <label>Loại</label>
                            <select [(ngModel)]="customVisualKind">
                              <option value="CHARACTER" *ngIf="!isSelectedProductGameHideCharacters()">⭐ Nhân vật</option>
                              <option value="WEAPON" *ngIf="!isSelectedProductGameHideWeapons()">⚔️ Vũ khí / Skin</option>
                            </select>
                          </div>
                          <div class="form-field">
                            <label>Tên chính xác *</label>
                            <input type="text" [(ngModel)]="customVisualName" placeholder="VD: Mavuika, Castorice, Zani..." />
                          </div>
                          <div class="form-field">
                            <label>Kéo thả hoặc chọn ảnh (PNG/JPG/WEBP)</label>
                            <div
                              class="avp-mini-dropzone"
                              [class.dragging]="isDraggingCustomVisual"
                              (dragover)="onCustomVisualDragOver($event)"
                              (dragleave)="onCustomVisualDragLeave($event)"
                              (drop)="onCustomVisualDrop($event)"
                              (click)="customVisualFileInput.click()">
                              <input
                                #customVisualFileInput
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                style="display: none;"
                                (change)="onCustomVisualFileSelected($event)" />
                              <ng-container *ngIf="uploadingCustomVisual">
                                <span>⏳ Đang tải ảnh lên...</span>
                              </ng-container>
                              <ng-container *ngIf="!uploadingCustomVisual && customVisualImageUrl">
                                <img [src]="customVisualImageUrl" alt="Preview" class="avp-mini-preview" />
                                <span>Đã tải ảnh ✓ (bấm để đổi)</span>
                              </ng-container>
                              <ng-container *ngIf="!uploadingCustomVisual && !customVisualImageUrl">
                                <span>🖼️ Kéo thả ảnh vào đây hoặc bấm chọn tệp</span>
                              </ng-container>
                            </div>
                          </div>
                        </div>
                        <div class="avp-cu-footer">
                          <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="showCustomVisualForm = false">Đóng</button>
                          <button
                            type="button"
                            class="btn-pill btn-pill-primary btn-pill-sm"
                            [disabled]="uploadingCustomVisual || !customVisualName.trim() || !customVisualImageUrl"
                            (click)="saveCustomVisualAsset()">
                            💾 Lưu ảnh & Gắn vào kho
                          </button>
                        </div>
                      </div>

                      <!-- Search + Clickable Visual Cards Grid -->
                      <div *ngIf="showAdminVisualPicker" class="avp-picker-body">
                        <div class="avp-search-row">
                          <input
                            type="text"
                            [(ngModel)]="adminPickerSearch"
                            placeholder="🔍 Gõ tên nhân vật hoặc vũ khí để tìm nhanh (bấm vào ảnh để thêm/bỏ)..."
                            class="avp-search-input" />
                          <button *ngIf="adminPickerSearch" type="button" class="action-btn" (click)="adminPickerSearch = ''">✕</button>
                        </div>

                        <div *ngIf="adminPickerLoading" class="resource-empty">
                          ⏳ Đang tải kho ảnh nhân vật & vũ khí từ API chính thức...
                        </div>

                        <div *ngIf="!adminPickerLoading" class="avp-cards-grid">
                          <button
                            type="button"
                            *ngFor="let item of getAdminSuggestions(adminPickerTab)"
                            class="avp-card"
                            [class.skin-card]="adminPickerTab === 'weapon'"
                            [class.selected]="isTokenInProductResource(adminPickerTab, item.name)"
                            (click)="toggleSuggestionInProductResource(adminPickerTab, item.name)"
                            [title]="item.name">
                            <img [src]="item.imageUrl" [alt]="item.name" loading="lazy" referrerpolicy="no-referrer" (error)="onAdminVisualImgError($event, item.fallbackUrl)" />
                            <span class="avp-card-name">{{ item.name }}</span>
                            <span *ngIf="isTokenInProductResource(adminPickerTab, item.name)" class="avp-card-tick">✓</span>
                          </button>
                        </div>

                        <div
                          *ngIf="!adminPickerLoading && getAdminFilteredSuggestionCount(adminPickerTab) > getAdminSuggestions(adminPickerTab).length"
                          class="avp-load-more-bar">
                          <span>
                            Đang hiển thị <strong>{{ getAdminSuggestions(adminPickerTab).length }}</strong> / {{ getAdminFilteredSuggestionCount(adminPickerTab) }} mục
                            (gõ tên vào ô tìm kiếm để lọc nhanh)
                          </span>
                          <div style="display: flex; gap: 6px;">
                            <button type="button" class="action-btn" (click)="adminPickerLimit = adminPickerLimit + 60">+ Xem thêm 60</button>
                            <button type="button" class="action-btn edit" (click)="adminPickerLimit = getAdminFilteredSuggestionCount(adminPickerTab)">Xem tất cả</button>
                          </div>
                        </div>

                        <div
                          *ngIf="!adminPickerLoading && getAdminSuggestions(adminPickerTab).length === 0"
                          class="resource-empty"
                          style="margin-top: 8px;">
                          Không tìm thấy gợi ý nào khớp với "{{ adminPickerSearch }}". Bạn có thể gõ thẳng tên vào ô tài nguyên phía trên và bấm <strong>📷 Gán / Kéo thả ảnh mới</strong>.
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- SECTION 3: NHẬP SẴN TÀI KHOẢN / KEY VÀO KHO -->
                  <div *ngIf="!editingProductId" class="modal-section-card">
                    <ng-container *ngIf="prodForm.type === 'ACCOUNT'; else initKeyBlock">
                      <div class="resource-editor-head">
                        <div class="modal-section-title" style="margin: 0;">3️⃣ Nhập sẵn Tài khoản & Mật khẩu vào kho (tùy chọn)</div>
                        <button type="button" class="action-btn edit" (click)="addInitialAccountRow()">+ Thêm dòng acc</button>
                      </div>
                      <div class="resource-hint" style="margin-bottom: 10px;">
                        Nhập riêng từng ô Tài khoản, Mật khẩu, Email (tùy chọn). Lưu sản phẩm là tự động đưa acc vào kho bán ngay.
                      </div>
                      <div *ngIf="prodInitialAccounts.length === 0" class="resource-empty">
                        Bấm <strong>+ Thêm dòng acc</strong> để nhập sẵn TK/MK ngay khi tạo sản phẩm (hoặc bỏ trống để thêm sau trong mục QL Acc).
                      </div>
                      <div *ngFor="let acc of prodInitialAccounts; let i = index" class="acc-cred-grid spacious" style="margin-bottom: 10px;">
                        <input type="text" [(ngModel)]="acc.accountUsername" placeholder="👤 Tài khoản *" class="res-val-input" />
                        <input type="text" [(ngModel)]="acc.accountPassword" placeholder="🔑 Mật khẩu *" class="res-val-input" />
                        <input type="text" [(ngModel)]="acc.accountEmail" placeholder="📧 Email (tùy chọn)" class="res-val-input" />
                        <input type="text" [(ngModel)]="acc.accountEmailPassword" placeholder="🔐 MK Email (tùy chọn)" class="res-val-input" />
                        <button type="button" class="btn-res-del" (click)="removeInitialAccountRow(i)" title="Xóa dòng">✕</button>
                      </div>
                    </ng-container>

                    <ng-template #initKeyBlock>
                      <div class="modal-section-title">3️⃣ Nhập sẵn danh sách Key / Code (tùy chọn — mỗi dòng 1 mã)</div>
                      <textarea
                        [(ngModel)]="prodInitialAccountsText"
                        rows="4"
                        style="width: 100%; padding: 10px 12px; border: 1px solid var(--wg-border-input); border-radius: 8px; font-family: monospace; font-size: 13px;"
                        placeholder="KEY-XXXX-YYYY-ZZZZ&#10;KEY-AAAA-BBBB-CCCC"></textarea>
                    </ng-template>
                  </div>
                </div>

                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary" (click)="showProductModal = false">Hủy</button>
                  <button type="button" class="btn-pill btn-pill-primary" (click)="saveProduct()">
                    {{ editingProductId ? '💾 Cập nhật sản phẩm' : '✨ Tạo sản phẩm ngay' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Account / Inventory Manager Modal (Quản lý danh sách Acc & chỉnh sửa TK/MK) -->
            <div *ngIf="showInventoryModal && selectedProductForInventory" class="modal-backdrop-custom">
              <div class="modal-card-custom" style="max-width: 820px; width: 95%;">
                <div class="modal-header-custom">
                  <div>
                    <h3 style="margin: 0;">🔑 Quản lý Tài khoản / Key — {{ selectedProductForInventory.name }}</h3>
                    <div style="font-size: 12px; color: var(--wg-ink-3); margin-top: 2px;">
                      Game: <strong>{{ selectedProductForInventory.game.name }}</strong> · SKU: <code>{{ selectedProductForInventory.sku }}</code>
                    </div>
                  </div>
                  <button class="btn-close-custom" (click)="closeInventoryModal()">✕</button>
                </div>

                <div class="modal-body-custom" style="max-height: 75vh; overflow-y: auto;">
                  <div class="resource-editor-box" style="margin-bottom: 16px;">
                    <ng-container *ngIf="selectedProductForInventory.type === 'ACCOUNT'; else keyBulkAddBox">
                      <div style="font-size: 13px; font-weight: 700; color: var(--wg-ink); margin-bottom: 10px;">
                        ➕ Thêm tài khoản mới vào sản phẩm này (nhập riêng từng trường)
                      </div>
                      <div class="form-grid" style="gap: 10px; margin-bottom: 10px;">
                        <div class="form-field" style="margin: 0;">
                          <label>👤 Tài khoản (Username / Riot ID) *</label>
                          <input type="text" [(ngModel)]="invForm.accountUsername" placeholder="VD: wuwa_player01" />
                        </div>
                        <div class="form-field" style="margin: 0;">
                          <label>🔑 Mật khẩu *</label>
                          <input type="text" [(ngModel)]="invForm.accountPassword" placeholder="VD: Pass@2026!" />
                        </div>
                        <div class="form-field" style="margin: 0;">
                          <label>📧 Email liên kết (tùy chọn)</label>
                          <input type="text" [(ngModel)]="invForm.accountEmail" placeholder="VD: acc01@gmail.com" />
                        </div>
                        <div class="form-field" style="margin: 0;">
                          <label>🔐 Mật khẩu Email (tùy chọn)</label>
                          <input type="text" [(ngModel)]="invForm.accountEmailPassword" placeholder="VD: MailPass@2026" />
                        </div>
                        <div class="form-field full" style="margin: 0;">
                          <label>📝 Ghi chú hiển thị (tùy chọn)</label>
                          <input type="text" [(ngModel)]="invForm.displayNote" placeholder="VD: Acc trắng thông tin, server SEA..." />
                        </div>
                      </div>
                      <div style="display: flex; justify-content: flex-end;">
                        <button
                          type="button"
                          class="btn-pill btn-pill-primary btn-pill-sm"
                          [disabled]="loadingInventory"
                          (click)="submitInventory()">
                          {{ loadingInventory ? 'Đang lưu...' : '+ Thêm tài khoản' }}
                        </button>
                      </div>
                    </ng-container>

                    <ng-template #keyBulkAddBox>
                      <div style="font-size: 13px; font-weight: 700; color: var(--wg-ink); margin-bottom: 6px;">
                        ➕ Thêm 1 hoặc nhiều Key / Code kích hoạt (mỗi dòng = 1 mã)
                      </div>
                      <textarea
                        [(ngModel)]="invForm.secretPayload"
                        rows="3"
                        style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-family: monospace; font-size: 12px; margin-bottom: 8px;"
                        placeholder="KEY-XXXX-YYYY-ZZZZ&#10;KEY-AAAA-BBBB-CCCC"></textarea>
                      <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                        <input
                          type="text"
                          [(ngModel)]="invForm.displayNote"
                          placeholder="Ghi chú chung (VD: Key Steam Global...)"
                          style="flex: 1; min-width: 220px; height: 34px; padding: 0 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px;" />
                        <button
                          type="button"
                          class="btn-pill btn-pill-primary btn-pill-sm"
                          [disabled]="loadingInventory"
                          (click)="submitInventory()">
                          {{ loadingInventory ? 'Đang lưu...' : '+ Thêm mã' }}
                        </button>
                      </div>
                    </ng-template>
                  </div>

                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <strong style="font-size: 13px;">Danh sách tài khoản hiện có ({{ productAccounts.length }} acc)</strong>
                    <div style="display: flex; gap: 8px; font-size: 12px;">
                      <span class="badge-pill badge-stock">Khả dụng: {{ getAvailableStock(selectedProductForInventory.id) }}</span>
                      <span class="badge-pill" style="background: #fef3c7; color: #b45309;">Đang giữ: {{ getReservedStock(selectedProductForInventory.id) }}</span>
                      <span class="badge-pill" style="background: #e2e8f0; color: #475569;">Đã bán: {{ getSoldStock(selectedProductForInventory.id) }}</span>
                    </div>
                  </div>

                  <div *ngIf="loadingInventory && productAccounts.length === 0" class="empty-hint">
                    Đang tải danh sách tài khoản...
                  </div>

                  <div *ngIf="!loadingInventory && productAccounts.length === 0" class="resource-empty">
                    Sản phẩm này chưa có tài khoản nào trong kho. Hãy thêm ở khung bên trên!
                  </div>

                  <div *ngFor="let acc of productAccounts" class="acc-inv-card">
                    <ng-container *ngIf="editingInventoryId !== acc.inventoryId">
                      <div class="acc-inv-top">
                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                          <code>{{ acc.inventoryCode || ('#' + acc.inventoryId) }}</code>
                          <span
                            class="badge-pill"
                            [class.badge-stock]="acc.inventoryStatus === 'AVAILABLE'"
                            [class.badge-hot]="acc.inventoryStatus === 'DISABLED' || acc.inventoryStatus === 'RESERVED'">
                            {{ acc.inventoryStatus }}
                          </span>
                          <span *ngIf="acc.displayNote" style="font-size: 12px; color: var(--wg-ink-3);">· {{ acc.displayNote }}</span>
                        </div>
                        <div class="user-actions">
                          <button type="button" class="action-btn" (click)="copyText(acc.secretPayload || '')">Copy</button>
                          <button
                            *ngIf="acc.inventoryStatus !== 'RESERVED'"
                            type="button"
                            class="action-btn edit"
                            (click)="startEditInventory(acc)">
                            ✏️ Sửa TK/MK
                          </button>
                          <button
                            *ngIf="acc.inventoryStatus === 'AVAILABLE' || acc.inventoryStatus === 'DISABLED'"
                            type="button"
                            class="action-btn delete"
                            (click)="deleteInventoryItem(acc)">
                            Xóa
                          </button>
                        </div>
                      </div>
                      <div *ngIf="acc.accountUsername; else rawSecretDisplay" class="acc-cred-display">
                        <div class="cred-line">
                          <span class="cred-k">👤 Tài khoản:</span>
                          <code>{{ acc.accountUsername }}</code>
                        </div>
                        <div class="cred-line">
                          <span class="cred-k">🔑 Mật khẩu:</span>
                          <code>{{ acc.accountPassword }}</code>
                        </div>
                        <div class="cred-line" *ngIf="acc.accountEmail">
                          <span class="cred-k">📧 Email:</span>
                          <code>{{ acc.accountEmail }}</code>
                        </div>
                        <div class="cred-line" *ngIf="acc.accountEmailPassword">
                          <span class="cred-k">🔐 MK Email:</span>
                          <code>{{ acc.accountEmailPassword }}</code>
                        </div>
                      </div>
                      <ng-template #rawSecretDisplay>
                        <div class="acc-inv-secret">
                          {{ acc.secretPayload || '(Không có dữ liệu)' }}
                        </div>
                      </ng-template>
                    </ng-container>

                    <ng-container *ngIf="editingInventoryId === acc.inventoryId">
                      <div style="font-size: 12px; font-weight: 700; color: var(--wg-blue); margin-bottom: 6px;">
                        ✏️ Chỉnh sửa tài khoản {{ acc.inventoryCode || ('#' + acc.inventoryId) }}
                      </div>
                      <div *ngIf="acc.inventoryStatus === 'SOLD'" style="font-size: 11px; color: #b45309; background: #fef3c7; padding: 6px 10px; border-radius: 6px; margin-bottom: 8px;">
                        ⚠️ Tài khoản này đã bán (SOLD). Chỉ sửa TK/MK nếu cần đính chính thông tin đăng nhập cho khách hàng.
                      </div>
                      <div style="display: flex; flex-direction: column; gap: 8px;">
                        <ng-container *ngIf="selectedProductForInventory.type === 'ACCOUNT' || acc.accountUsername; else editRawPayload">
                          <div class="form-grid" style="gap: 8px;">
                            <div class="form-field" style="margin: 0;">
                              <label>👤 Tài khoản *</label>
                              <input type="text" [(ngModel)]="editInvForm.accountUsername" placeholder="Tài khoản..." />
                            </div>
                            <div class="form-field" style="margin: 0;">
                              <label>🔑 Mật khẩu *</label>
                              <input type="text" [(ngModel)]="editInvForm.accountPassword" placeholder="Mật khẩu..." />
                            </div>
                            <div class="form-field" style="margin: 0;">
                              <label>📧 Email liên kết</label>
                              <input type="text" [(ngModel)]="editInvForm.accountEmail" placeholder="Email..." />
                            </div>
                            <div class="form-field" style="margin: 0;">
                              <label>🔐 Mật khẩu Email</label>
                              <input type="text" [(ngModel)]="editInvForm.accountEmailPassword" placeholder="Mật khẩu email..." />
                            </div>
                          </div>
                        </ng-container>
                        <ng-template #editRawPayload>
                          <textarea
                            [(ngModel)]="editInvForm.secretPayload"
                            rows="2"
                            style="width: 100%; padding: 8px 10px; border: 1px solid #93c5fd; border-radius: 6px; font-family: monospace; font-size: 12px;"
                            placeholder="Mã kích hoạt / Key..."></textarea>
                        </ng-template>
                        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                          <input
                            type="text"
                            [(ngModel)]="editInvForm.displayNote"
                            placeholder="Ghi chú hiển thị..."
                            style="flex: 1; min-width: 180px; height: 32px; padding: 0 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px;" />
                          <select
                            *ngIf="acc.inventoryStatus !== 'SOLD'"
                            [(ngModel)]="editInvForm.inventoryStatus"
                            style="height: 32px; padding: 0 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px;">
                            <option value="AVAILABLE">AVAILABLE (Sẵn sàng bán)</option>
                            <option value="DISABLED">DISABLED (Tạm khóa)</option>
                          </select>
                          <button type="button" class="action-btn edit" (click)="saveEditInventory(acc)">💾 Lưu</button>
                          <button type="button" class="action-btn" (click)="editingInventoryId = null">Hủy</button>
                        </div>
                      </div>
                    </ng-container>
                  </div>
                </div>

                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="closeInventoryModal()">Đóng</button>
                </div>
              </div>
            </div>

            <!-- Products Data Table -->
            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Ảnh</th>
                    <th [attr.aria-sort]="getProductAriaSort('sku')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'sku'" (click)="toggleProductSort('sku')">
                        <span>SKU</span>
                        <span class="sort-arrow">{{ getProductSortIcon('sku') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getProductAriaSort('name')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'name'" (click)="toggleProductSort('name')">
                        <span>Tên sản phẩm</span>
                        <span class="sort-arrow">{{ getProductSortIcon('name') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getProductAriaSort('game')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'game'" (click)="toggleProductSort('game')">
                        <span>Game</span>
                        <span class="sort-arrow">{{ getProductSortIcon('game') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getProductAriaSort('category')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'category'" (click)="toggleProductSort('category')">
                        <span>Danh mục</span>
                        <span class="sort-arrow">{{ getProductSortIcon('category') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getProductAriaSort('price')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'price'" (click)="toggleProductSort('price')">
                        <span>Giá bán</span>
                        <span class="sort-arrow">{{ getProductSortIcon('price') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getProductAriaSort('stock')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'stock'" (click)="toggleProductSort('stock')">
                        <span>Tồn kho</span>
                        <span class="sort-arrow">{{ getProductSortIcon('stock') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getProductAriaSort('status')">
                      <button type="button" class="th-sort-btn" [class.active]="productSortCol === 'status'" (click)="toggleProductSort('status')">
                        <span>Trạng thái</span>
                        <span class="sort-arrow">{{ getProductSortIcon('status') }}</span>
                      </button>
                    </th>
                    <th>Thao tác</th>
                  </tr>
                  <tr class="filter-row">
                    <td></td>
                    <td>
                      <input type="text" [(ngModel)]="prodColFilter.sku" (ngModelChange)="productPage = 1" placeholder="Lọc SKU..." class="col-filter-input" aria-label="Lọc theo SKU" />
                    </td>
                    <td>
                      <input type="text" [(ngModel)]="prodColFilter.name" (ngModelChange)="productPage = 1" placeholder="Lọc tên / server..." class="col-filter-input" aria-label="Lọc theo tên sản phẩm" />
                    </td>
                    <td>
                      <select [(ngModel)]="filterGameId" (ngModelChange)="productPage = 1" class="col-filter-select" aria-label="Lọc theo Game">
                        <option [ngValue]="undefined">Tất cả</option>
                        <option *ngFor="let g of games" [ngValue]="g.id">{{ g.name }}</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="prodColFilter.categoryId" (ngModelChange)="productPage = 1" class="col-filter-select" aria-label="Lọc theo danh mục">
                        <option [ngValue]="undefined">Tất cả</option>
                        <option *ngFor="let c of categories" [ngValue]="c.id">{{ c.name }}</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="prodColFilter.priceRange" (ngModelChange)="productPage = 1" class="col-filter-select" aria-label="Lọc theo khoảng giá">
                        <option value="ALL">Tất cả giá</option>
                        <option value="UNDER_200K">&lt; 200.000đ</option>
                        <option value="200K_1M">200k – 1 triệu</option>
                        <option value="OVER_1M">&gt; 1 triệu</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="prodColFilter.stock" (ngModelChange)="productPage = 1" class="col-filter-select" aria-label="Lọc theo tồn kho">
                        <option value="ALL">Tất cả</option>
                        <option value="IN_STOCK">Còn hàng (&gt; 0)</option>
                        <option value="LOW_STOCK">Sắp hết (≤ 5)</option>
                        <option value="OUT_OF_STOCK">Hết hàng (0)</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="prodColFilter.status" (ngModelChange)="productPage = 1" class="col-filter-select" aria-label="Lọc theo trạng thái">
                        <option value="ALL">Tất cả</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="DRAFT">DRAFT</option>
                        <option value="HIDDEN">HIDDEN</option>
                      </select>
                    </td>
                    <td>
                      <button
                        *ngIf="hasProductColFilters()"
                        type="button"
                        class="action-btn delete"
                        (click)="resetProductColFilters()">
                        ✕ Xóa lọc
                      </button>
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of getPaginatedProducts()">
                    <td>
                      <img [src]="p.game.coverUrl || defaultCover" class="cell-thumb" />
                    </td>
                    <td><code>{{ p.sku }}</code></td>
                    <td class="cell-name">
                      <strong>{{ p.name }}</strong>
                      <small>{{ p.serverName || p.region || 'Asia' }}</small>
                    </td>
                    <td>{{ p.game.name }}</td>
                    <td>{{ p.category.name }}</td>
                    <td>
                      <div class="price-stack">
                        <span class="active-price">{{ (p.salePrice || p.price) | number:'1.0-0' }}đ</span>
                        <span *ngIf="p.salePrice" class="old-price">{{ p.price | number:'1.0-0' }}đ</span>
                      </div>
                    </td>
                    <td>
                      <span class="stock-indicator" [class.low]="getAvailableStock(p.id) <= 5">{{ getAvailableStock(p.id) }} đơn vị</span>
                    </td>
                    <td>
                      <span class="badge-pill" [class.badge-stock]="p.status === 'ACTIVE'">{{ p.status }}</span>
                    </td>
                    <td>
                      <div class="user-actions">
                        <button type="button" class="action-btn edit" (click)="editProduct(p)">Sửa</button>
                        <button type="button" class="action-btn" (click)="openInventoryModal(p)">
                          🔑 QL Acc ({{ getAvailableStock(p.id) }})
                        </button>
                        <button type="button" class="action-btn delete" (click)="toggleProductStatus(p)">
                          {{ p.status === 'ACTIVE' ? 'Ẩn' : 'Hiện' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredProducts().length === 0">
                    <td colspan="9" class="empty-hint">Không tìm thấy sản phẩm phù hợp với điều kiện lọc.</td>
                  </tr>
                </tbody>
              </table>

              <div *ngIf="getFilteredProducts().length > 0" class="admin-pagination">
                <span class="pg-summary">
                  Hiển thị <strong>{{ getProductPageStart() }}–{{ getProductPageEnd() }}</strong> / {{ getFilteredProducts().length }} sản phẩm ({{ productPageSize }} sản phẩm/trang)
                </span>
                <div class="pg-controls">
                  <button
                    type="button"
                    class="pg-btn"
                    [disabled]="getSafeProductPage() <= 1"
                    (click)="setProductPage(getSafeProductPage() - 1)">
                    ← Trước
                  </button>
                  <button
                    type="button"
                    *ngFor="let pg of getProductPageNumbers()"
                    class="pg-btn"
                    [class.active]="pg === getSafeProductPage()"
                    (click)="setProductPage(pg)">
                    {{ pg }}
                  </button>
                  <button
                    type="button"
                    class="pg-btn"
                    [disabled]="getSafeProductPage() >= getProductTotalPages()"
                    (click)="setProductPage(getSafeProductPage() + 1)">
                    Sau →
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. GAMES TAB -->
          <div *ngIf="activeTab === 'GAMES'" class="view-games">
            <div class="action-bar">
              <h3>Danh sách Game trong hệ thống</h3>
              <button type="button" class="btn-pill btn-pill-primary" (click)="openGameCreateModal()">
                + Thêm Game mới
              </button>
            </div>

            <!-- Game Form Modal -->
            <div *ngIf="showGameModal" class="modal-backdrop-custom">
              <div class="modal-card-custom modal-lg">
                <div class="modal-header-custom">
                  <h3>{{ editingGameId ? 'Chỉnh sửa Game #' + editingGameId : 'Thêm tựa Game mới' }}</h3>
                  <button class="btn-close-custom" (click)="showGameModal = false">✕</button>
                </div>
                <div class="modal-body-custom">
                  <div class="form-grid">
                    <div class="form-field full">
                      <label>Tên Game *</label>
                      <input type="text" [(ngModel)]="newGameName" placeholder="Ví dụ: Honkai: Star Rail" />
                    </div>
                    <div class="form-field">
                      <label>Slug URL</label>
                      <input type="text" [(ngModel)]="newGameSlug" placeholder="tu-dong-tao-neu-trong" />
                    </div>
                    <div class="form-field">
                      <label>Nhà phát hành *</label>
                      <input type="text" [(ngModel)]="newGamePublisher" placeholder="HoYoverse, Kuro Games..." />
                    </div>
                    <div class="form-field full">
                      <label>Ảnh bìa Game (Kéo thả hoặc chọn ảnh)</label>
                      <div
                        class="image-dropzone"
                        [class.dragging]="isDraggingImage"
                        [class.has-image]="!!newGameCover"
                        (dragover)="onGameImageDragOver($event)"
                        (dragleave)="onGameImageDragLeave($event)"
                        (drop)="onGameImageDrop($event)"
                        (click)="gameCoverInput.click()">
                        <input
                          #gameCoverInput
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          style="display: none;"
                          (change)="onGameImageSelected($event)" />

                        <ng-container *ngIf="uploadingGameImage">
                          <div class="dropzone-placeholder">
                            <span class="dropzone-icon">⏳</span>
                            <strong>Đang tải ảnh lên máy chủ...</strong>
                          </div>
                        </ng-container>

                        <ng-container *ngIf="!uploadingGameImage && newGameCover">
                          <img [src]="newGameCover" alt="Game Cover Preview" class="dropzone-preview" />
                          <div class="dropzone-actions" (click)="$event.stopPropagation()">
                            <button type="button" class="action-btn edit" (click)="gameCoverInput.click()">Đổi ảnh</button>
                            <button type="button" class="action-btn delete" (click)="clearGameCover()">Xóa ảnh</button>
                          </div>
                        </ng-container>

                        <ng-container *ngIf="!uploadingGameImage && !newGameCover">
                          <div class="dropzone-placeholder">
                            <span class="dropzone-icon">🖼️</span>
                            <strong>Kéo thả ảnh bìa vào đây hoặc bấm để chọn tệp</strong>
                            <small>Hỗ trợ PNG, JPG, WEBP, GIF (tối đa 5MB)</small>
                          </div>
                        </ng-container>
                      </div>
                    </div>
                    <div class="form-field full">
                      <label>Mô tả ngắn</label>
                      <textarea [(ngModel)]="newGameDesc" rows="2"></textarea>
                    </div>
                    <div class="form-field">
                      <label>Trạng thái</label>
                      <select [(ngModel)]="newGameStatus">
                        <option value="ACTIVE">ACTIVE (Hiển thị)</option>
                        <option value="HIDDEN">HIDDEN (Ẩn)</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="showGameModal = false">Hủy</button>
                  <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="saveGame()">{{ editingGameId ? 'Cập nhật' : 'Thêm Game' }}</button>
                </div>
              </div>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Bìa</th>
                    <th [attr.aria-sort]="getTableAriaSort('games', 'id')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.games.col === 'id'" (click)="toggleTableSort('games', 'id')">
                        <span>ID</span><span class="sort-arrow">{{ getTableSortIcon('games', 'id') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('games', 'name')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.games.col === 'name'" (click)="toggleTableSort('games', 'name')">
                        <span>Tên Game</span><span class="sort-arrow">{{ getTableSortIcon('games', 'name') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('games', 'publisher')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.games.col === 'publisher'" (click)="toggleTableSort('games', 'publisher')">
                        <span>Nhà phát hành</span><span class="sort-arrow">{{ getTableSortIcon('games', 'publisher') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('games', 'slug')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.games.col === 'slug'" (click)="toggleTableSort('games', 'slug')">
                        <span>Slug URL</span><span class="sort-arrow">{{ getTableSortIcon('games', 'slug') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('games', 'status')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.games.col === 'status'" (click)="toggleTableSort('games', 'status')">
                        <span>Trạng thái</span><span class="sort-arrow">{{ getTableSortIcon('games', 'status') }}</span>
                      </button>
                    </th>
                    <th>Thao tác</th>
                  </tr>
                  <tr class="filter-row">
                    <td></td>
                    <td><input type="text" [(ngModel)]="gameColFilter.id" (ngModelChange)="tablePage.games = 1" placeholder="ID..." class="col-filter-input" aria-label="Lọc theo ID game" /></td>
                    <td><input type="text" [(ngModel)]="gameColFilter.name" (ngModelChange)="tablePage.games = 1" placeholder="Lọc tên game..." class="col-filter-input" aria-label="Lọc theo tên game" /></td>
                    <td><input type="text" [(ngModel)]="gameColFilter.publisher" (ngModelChange)="tablePage.games = 1" placeholder="Lọc NPH..." class="col-filter-input" aria-label="Lọc theo nhà phát hành" /></td>
                    <td><input type="text" [(ngModel)]="gameColFilter.slug" (ngModelChange)="tablePage.games = 1" placeholder="Lọc slug..." class="col-filter-input" aria-label="Lọc theo slug game" /></td>
                    <td>
                      <select [(ngModel)]="gameColFilter.status" (ngModelChange)="tablePage.games = 1" class="col-filter-select" aria-label="Lọc theo trạng thái game">
                        <option value="ALL">Tất cả</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="HIDDEN">HIDDEN</option>
                      </select>
                    </td>
                    <td>
                      <button *ngIf="hasGameColFilters()" type="button" class="action-btn delete" (click)="resetGameColFilters()">✕ Xóa lọc</button>
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let g of paginateList(getFilteredGames(), 'games')">
                    <td>
                      <img
                        [src]="getAdminGameCover(g)"
                        referrerpolicy="no-referrer"
                        (error)="onAdminGameCoverError($event, g.slug)"
                        class="cell-thumb-sq" />
                    </td>
                    <td>{{ g.id }}</td>
                    <td><strong>{{ g.name }}</strong></td>
                    <td>{{ g.publisher }}</td>
                    <td><code>{{ g.slug }}</code></td>
                    <td>
                      <span class="badge-pill" [class.badge-stock]="g.status === 'ACTIVE'">{{ g.status }}</span>
                    </td>
                    <td>
                      <div class="user-actions">
                        <button type="button" class="action-btn edit" (click)="editGame(g)">Sửa</button>
                        <button type="button" class="action-btn" [class.warn]="g.status === 'ACTIVE'" (click)="toggleGameStatus(g)">
                          {{ g.status === 'ACTIVE' ? 'Ẩn' : 'Hiện' }}
                        </button>
                        <button type="button" class="action-btn delete" (click)="deleteGame(g.id)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredGames().length === 0">
                    <td colspan="7" class="empty-hint">Không tìm thấy game phù hợp với điều kiện lọc.</td>
                  </tr>
                </tbody>
              </table>

              <div *ngIf="getFilteredGames().length > 0" class="admin-pagination">
                <span class="pg-summary">
                  Hiển thị <strong>{{ getTableStart('games', getFilteredGames().length) }}–{{ getTableEnd('games', getFilteredGames().length) }}</strong> / {{ getFilteredGames().length }} game ({{ productPageSize }}/trang)
                </span>
                <div class="pg-controls">
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('games', getFilteredGames().length) <= 1" (click)="setTablePage('games', getSafeTablePage('games', getFilteredGames().length) - 1, getFilteredGames().length)">← Trước</button>
                  <button type="button" *ngFor="let pg of getTablePageNumbers(getFilteredGames().length)" class="pg-btn" [class.active]="pg === getSafeTablePage('games', getFilteredGames().length)" (click)="setTablePage('games', pg, getFilteredGames().length)">{{ pg }}</button>
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('games', getFilteredGames().length) >= getTableTotalPages(getFilteredGames().length)" (click)="setTablePage('games', getSafeTablePage('games', getFilteredGames().length) + 1, getFilteredGames().length)">Sau →</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 4. CATEGORIES TAB -->
          <div *ngIf="activeTab === 'CATEGORIES'" class="view-categories">
            <div class="action-bar">
              <h3>Danh mục loại sản phẩm</h3>
              <button type="button" class="btn-pill btn-pill-primary" (click)="openCategoryCreateModal()">
                + Thêm danh mục mới
              </button>
            </div>

            <!-- Category Create / Edit Modal -->
            <div *ngIf="showCategoryModal" class="modal-backdrop-custom">
              <div class="modal-card-custom">
                <div class="modal-header-custom">
                  <h3>{{ editingCategoryId ? 'Chỉnh sửa danh mục #' + editingCategoryId : 'Thêm danh mục mới' }}</h3>
                  <button class="btn-close-custom" (click)="showCategoryModal = false">✕</button>
                </div>
                <div class="modal-body-custom">
                  <div class="form-grid">
                    <div class="form-field full">
                      <label>Tên danh mục *</label>
                      <input type="text" [(ngModel)]="catForm.name" placeholder="Ví dụ: Tài khoản trắng thông" />
                    </div>
                    <div class="form-field">
                      <label>Slug URL</label>
                      <input type="text" [(ngModel)]="catForm.slug" placeholder="tai-khoan-trang-thong" />
                    </div>
                    <div class="form-field">
                      <label>Trạng thái</label>
                      <select [(ngModel)]="catForm.status">
                        <option value="ACTIVE">ACTIVE (Hiển thị)</option>
                        <option value="HIDDEN">HIDDEN (Ẩn)</option>
                      </select>
                    </div>
                    <div class="form-field full">
                      <label>Mô tả</label>
                      <textarea [(ngModel)]="catForm.description" rows="2" placeholder="Mô tả ngắn về loại sản phẩm..."></textarea>
                    </div>
                  </div>
                </div>
                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="showCategoryModal = false">Hủy</button>
                  <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="saveCategory()">Lưu danh mục</button>
                </div>
              </div>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th [attr.aria-sort]="getTableAriaSort('categories', 'id')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.categories.col === 'id'" (click)="toggleTableSort('categories', 'id')">
                        <span>ID</span><span class="sort-arrow">{{ getTableSortIcon('categories', 'id') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('categories', 'name')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.categories.col === 'name'" (click)="toggleTableSort('categories', 'name')">
                        <span>Tên danh mục</span><span class="sort-arrow">{{ getTableSortIcon('categories', 'name') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('categories', 'slug')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.categories.col === 'slug'" (click)="toggleTableSort('categories', 'slug')">
                        <span>Slug</span><span class="sort-arrow">{{ getTableSortIcon('categories', 'slug') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('categories', 'description')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.categories.col === 'description'" (click)="toggleTableSort('categories', 'description')">
                        <span>Mô tả</span><span class="sort-arrow">{{ getTableSortIcon('categories', 'description') }}</span>
                      </button>
                    </th>
                    <th>Thao tác</th>
                  </tr>
                  <tr class="filter-row">
                    <td><input type="text" [(ngModel)]="catColFilter.id" (ngModelChange)="tablePage.categories = 1" placeholder="ID..." class="col-filter-input" aria-label="Lọc theo ID danh mục" /></td>
                    <td><input type="text" [(ngModel)]="catColFilter.name" (ngModelChange)="tablePage.categories = 1" placeholder="Lọc tên..." class="col-filter-input" aria-label="Lọc theo tên danh mục" /></td>
                    <td><input type="text" [(ngModel)]="catColFilter.slug" (ngModelChange)="tablePage.categories = 1" placeholder="Lọc slug..." class="col-filter-input" aria-label="Lọc theo slug danh mục" /></td>
                    <td><input type="text" [(ngModel)]="catColFilter.description" (ngModelChange)="tablePage.categories = 1" placeholder="Lọc mô tả..." class="col-filter-input" aria-label="Lọc theo mô tả danh mục" /></td>
                    <td>
                      <button *ngIf="hasCategoryColFilters()" type="button" class="action-btn delete" (click)="resetCategoryColFilters()">✕ Xóa lọc</button>
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let c of paginateList(getFilteredCategories(), 'categories')">
                    <td>{{ c.id }}</td>
                    <td><strong>{{ c.name }}</strong></td>
                    <td><code>{{ c.slug }}</code></td>
                    <td>{{ c.description }}</td>
                    <td>
                      <div class="user-actions">
                        <button type="button" class="action-btn edit" (click)="editCategory(c)">Sửa</button>
                        <button type="button" class="action-btn delete" (click)="deleteCategory(c.id)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredCategories().length === 0">
                    <td colspan="5" class="empty-hint">Không tìm thấy danh mục phù hợp với điều kiện lọc.</td>
                  </tr>
                </tbody>
              </table>

              <div *ngIf="getFilteredCategories().length > 0" class="admin-pagination">
                <span class="pg-summary">
                  Hiển thị <strong>{{ getTableStart('categories', getFilteredCategories().length) }}–{{ getTableEnd('categories', getFilteredCategories().length) }}</strong> / {{ getFilteredCategories().length }} danh mục ({{ productPageSize }}/trang)
                </span>
                <div class="pg-controls">
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('categories', getFilteredCategories().length) <= 1" (click)="setTablePage('categories', getSafeTablePage('categories', getFilteredCategories().length) - 1, getFilteredCategories().length)">← Trước</button>
                  <button type="button" *ngFor="let pg of getTablePageNumbers(getFilteredCategories().length)" class="pg-btn" [class.active]="pg === getSafeTablePage('categories', getFilteredCategories().length)" (click)="setTablePage('categories', pg, getFilteredCategories().length)">{{ pg }}</button>
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('categories', getFilteredCategories().length) >= getTableTotalPages(getFilteredCategories().length)" (click)="setTablePage('categories', getSafeTablePage('categories', getFilteredCategories().length) + 1, getFilteredCategories().length)">Sau →</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 5. ORDERS TAB -->
          <div *ngIf="activeTab === 'ORDERS'" class="view-orders">
            <div class="action-bar">
              <div class="search-filter-group">
                <input 
                  type="text" 
                  [(ngModel)]="orderFilterKeyword" 
                  (ngModelChange)="tablePage.orders = 1"
                  placeholder="Tìm theo mã đơn, sản phẩm..." 
                  class="input-search" />
                <select [(ngModel)]="orderFilterStatus" (ngModelChange)="tablePage.orders = 1" class="select-filter">
                  <option value="ALL">-- Tất cả trạng thái --</option>
                  <option value="PENDING_PAYMENT">PENDING_PAYMENT (Chờ thanh toán)</option>
                  <option value="PAID">PAID (Đã thanh toán)</option>
                  <option value="PROCESSING">PROCESSING (Đang xử lý)</option>
                  <option value="COMPLETED">COMPLETED (Hoàn tất)</option>
                  <option value="CANCELLED">CANCELLED (Đã hủy)</option>
                  <option value="REFUNDED">REFUNDED (Đã hoàn tiền)</option>
                </select>
              </div>
            </div>

            <!-- Secrets Viewer Modal -->
            <div *ngIf="showSecretsModal && selectedOrderForSecrets" class="modal-backdrop-custom">
              <div class="modal-card-custom">
                <div class="modal-header-custom">
                  <h3>Chi tiết sản phẩm bàn giao — Đơn #{{ selectedOrderForSecrets.orderCode }}</h3>
                  <button class="btn-close-custom" (click)="showSecretsModal = false">✕</button>
                </div>
                <div class="modal-body-custom">
                  <div *ngFor="let it of selectedOrderForSecrets.items" class="secret-item-card">
                    <div class="secret-header">
                      <strong>{{ it.productName }} ({{ it.sku }}) · x{{ it.quantity }}</strong>
                    </div>
                    <div *ngIf="!it.deliveredItems?.length" class="secret-note-box">
                      Trạng thái bàn giao: <strong>{{ it.deliveryStatus }}</strong>. Chuyển đơn sang <code>COMPLETED</code> để hệ thống tự động giải mã & bàn giao kho số.
                    </div>
                    <div *ngFor="let sec of it.deliveredItems; let idx = index" class="secret-field-row">
                      <span class="lbl">Đơn vị #{{ idx + 1 }}:</span>
                      <code>{{ sec }}</code>
                      <button type="button" class="btn-copy-mini" (click)="copyText(sec)">Copy</button>
                    </div>
                  </div>
                </div>
                <div class="modal-footer-custom">
                  <button
                    *ngIf="selectedOrderForSecrets.orderStatus === 'COMPLETED'"
                    type="button"
                    class="btn-pill btn-pill-primary btn-pill-sm"
                    [disabled]="sendingEmailOrderId === selectedOrderForSecrets.orderId"
                    (click)="sendOrderEmail(selectedOrderForSecrets)">
                    {{ sendingEmailOrderId === selectedOrderForSecrets.orderId ? 'Đang gửi email...' : '📧 Gửi Key / TK qua Email' }}
                  </button>
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="showSecretsModal = false">Đóng</button>
                </div>
              </div>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th [attr.aria-sort]="getTableAriaSort('orders', 'orderCode')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.orders.col === 'orderCode'" (click)="toggleTableSort('orders', 'orderCode')">
                        <span>Mã đơn</span><span class="sort-arrow">{{ getTableSortIcon('orders', 'orderCode') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('orders', 'createdAt')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.orders.col === 'createdAt'" (click)="toggleTableSort('orders', 'createdAt')">
                        <span>Thời gian</span><span class="sort-arrow">{{ getTableSortIcon('orders', 'createdAt') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('orders', 'items')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.orders.col === 'items'" (click)="toggleTableSort('orders', 'items')">
                        <span>Sản phẩm đặt</span><span class="sort-arrow">{{ getTableSortIcon('orders', 'items') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('orders', 'totalAmount')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.orders.col === 'totalAmount'" (click)="toggleTableSort('orders', 'totalAmount')">
                        <span>Tổng tiền</span><span class="sort-arrow">{{ getTableSortIcon('orders', 'totalAmount') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('orders', 'customerNote')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.orders.col === 'customerNote'" (click)="toggleTableSort('orders', 'customerNote')">
                        <span>Ghi chú</span><span class="sort-arrow">{{ getTableSortIcon('orders', 'customerNote') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('orders', 'orderStatus')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.orders.col === 'orderStatus'" (click)="toggleTableSort('orders', 'orderStatus')">
                        <span>Trạng thái</span><span class="sort-arrow">{{ getTableSortIcon('orders', 'orderStatus') }}</span>
                      </button>
                    </th>
                    <th>Bàn giao số</th>
                    <th>Cập nhật trạng thái</th>
                  </tr>
                  <tr class="filter-row">
                    <td><input type="text" [(ngModel)]="orderColFilter.orderCode" (ngModelChange)="tablePage.orders = 1" placeholder="Lọc mã đơn..." class="col-filter-input" aria-label="Lọc theo mã đơn" /></td>
                    <td><input type="text" [(ngModel)]="orderColFilter.date" (ngModelChange)="tablePage.orders = 1" placeholder="dd/MM/yyyy..." class="col-filter-input" aria-label="Lọc theo thời gian" /></td>
                    <td><input type="text" [(ngModel)]="orderColFilter.product" (ngModelChange)="tablePage.orders = 1" placeholder="Lọc sản phẩm..." class="col-filter-input" aria-label="Lọc theo sản phẩm đặt" /></td>
                    <td>
                      <select [(ngModel)]="orderColFilter.amountRange" (ngModelChange)="tablePage.orders = 1" class="col-filter-select" aria-label="Lọc theo tổng tiền">
                        <option value="ALL">Tất cả</option>
                        <option value="UNDER_200K">&lt; 200.000đ</option>
                        <option value="200K_1M">200k – 1 triệu</option>
                        <option value="OVER_1M">&gt; 1 triệu</option>
                      </select>
                    </td>
                    <td><input type="text" [(ngModel)]="orderColFilter.note" (ngModelChange)="tablePage.orders = 1" placeholder="Lọc ghi chú..." class="col-filter-input" aria-label="Lọc theo ghi chú" /></td>
                    <td>
                      <select [(ngModel)]="orderFilterStatus" (ngModelChange)="tablePage.orders = 1" class="col-filter-select" aria-label="Lọc theo trạng thái đơn">
                        <option value="ALL">Tất cả</option>
                        <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                        <option value="PAID">PAID</option>
                        <option value="PROCESSING">PROCESSING</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="REFUNDED">REFUNDED</option>
                      </select>
                    </td>
                    <td></td>
                    <td>
                      <button *ngIf="hasOrderColFilters()" type="button" class="action-btn delete" (click)="resetOrderColFilters()">✕ Xóa lọc</button>
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let o of paginateList(getFilteredOrders(), 'orders')">
                    <td><code>{{ o.orderCode }}</code></td>
                    <td>{{ o.createdAt | date:'HH:mm dd/MM/yyyy' }}</td>
                    <td>
                      <div *ngFor="let it of o.items">
                        • {{ it.productName }} (x{{ it.quantity }})
                      </div>
                    </td>
                    <td><strong class="text-blue">{{ o.totalAmount | number:'1.0-0' }}đ</strong></td>
                    <td>{{ o.customerNote || '-' }}</td>
                    <td>
                      <span class="badge-pill" 
                        [class.badge-stock]="o.orderStatus === 'PAID' || o.orderStatus === 'COMPLETED'"
                        [class.badge-hot]="o.orderStatus === 'CANCELLED' || o.orderStatus === 'REFUNDED'">
                        {{ o.orderStatus }}
                      </span>
                    </td>
                    <td>
                      <div class="user-actions">
                        <button type="button" class="action-btn" (click)="viewOrderSecrets(o)">
                          🔑 Chi tiết
                        </button>
                        <button
                          *ngIf="o.orderStatus === 'COMPLETED'"
                          type="button"
                          class="action-btn edit"
                          [disabled]="sendingEmailOrderId === o.orderId"
                          (click)="sendOrderEmail(o)">
                          {{ sendingEmailOrderId === o.orderId ? 'Đang gửi...' : '📧 Gửi Email' }}
                        </button>
                      </div>
                    </td>
                    <td>
                      <select [ngModel]="o.orderStatus" (ngModelChange)="changeOrderStatus(o, $event)" class="select-status-sm">
                        <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                        <option value="PAID">PAID</option>
                        <option value="PROCESSING">PROCESSING</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="REFUNDED">REFUNDED</option>
                      </select>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredOrders().length === 0">
                    <td colspan="8" class="empty-hint">Không có đơn hàng nào khớp với tìm kiếm.</td>
                  </tr>
                </tbody>
              </table>

              <div *ngIf="getFilteredOrders().length > 0" class="admin-pagination">
                <span class="pg-summary">
                  Hiển thị <strong>{{ getTableStart('orders', getFilteredOrders().length) }}–{{ getTableEnd('orders', getFilteredOrders().length) }}</strong> / {{ getFilteredOrders().length }} đơn hàng ({{ productPageSize }}/trang)
                </span>
                <div class="pg-controls">
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('orders', getFilteredOrders().length) <= 1" (click)="setTablePage('orders', getSafeTablePage('orders', getFilteredOrders().length) - 1, getFilteredOrders().length)">← Trước</button>
                  <button type="button" *ngFor="let pg of getTablePageNumbers(getFilteredOrders().length)" class="pg-btn" [class.active]="pg === getSafeTablePage('orders', getFilteredOrders().length)" (click)="setTablePage('orders', pg, getFilteredOrders().length)">{{ pg }}</button>
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('orders', getFilteredOrders().length) >= getTableTotalPages(getFilteredOrders().length)" (click)="setTablePage('orders', getSafeTablePage('orders', getFilteredOrders().length) + 1, getFilteredOrders().length)">Sau →</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 6. USERS & ROLES TAB (FR-014) -->
          <div *ngIf="activeTab === 'USERS'" class="view-users">
            <div class="action-bar">
              <div>
                <h3 style="margin: 0;">Quản lý người dùng, Phân quyền & Ví nội bộ</h3>
                <div style="font-size: 12px; color: var(--wg-ink-3); margin-top: 2px;">
                  Thêm/sửa/xóa tài khoản, cấp quyền và cộng/trừ/đặt số dư ví cho từng người dùng.
                </div>
              </div>
              <button type="button" class="btn-pill btn-pill-primary" (click)="openUserCreateModal()">
                + Thêm tài khoản mới
              </button>
            </div>

            <!-- User Create / Edit Modal -->
            <div *ngIf="showUserModal" class="modal-backdrop-custom">
              <div class="modal-card-custom modal-lg">
                <div class="modal-header-custom">
                  <h3>{{ editingUserId ? 'Chỉnh sửa tài khoản #' + editingUserId : 'Tạo tài khoản mới' }}</h3>
                  <button class="btn-close-custom" (click)="showUserModal = false">✕</button>
                </div>
                <div class="modal-body-custom">
                  <div class="form-grid">
                    <div class="form-field full">
                      <label>Họ và tên *</label>
                      <input type="text" [(ngModel)]="userForm.fullName" placeholder="VD: Nguyễn Văn A" />
                    </div>
                    <div class="form-field">
                      <label>Email đăng nhập *</label>
                      <input type="email" [(ngModel)]="userForm.email" placeholder="user@example.com" />
                    </div>
                    <div class="form-field">
                      <label>Số điện thoại</label>
                      <input type="text" [(ngModel)]="userForm.phone" placeholder="09xxxxxxxx" />
                    </div>
                    <div class="form-field">
                      <label>{{ editingUserId ? 'Đặt lại mật khẩu mới (tùy chọn)' : 'Mật khẩu *' }}</label>
                      <input
                        type="password"
                        [(ngModel)]="userForm.password"
                        [placeholder]="editingUserId ? 'Bỏ trống nếu giữ nguyên mật khẩu cũ' : 'Tối thiểu 6 ký tự...'" />
                    </div>
                    <div class="form-field">
                      <label>Trạng thái tài khoản</label>
                      <select [(ngModel)]="userForm.userStatus">
                        <option value="ACTIVE">ACTIVE (Đang hoạt động)</option>
                        <option value="LOCKED">LOCKED (Đã khóa)</option>
                        <option value="PENDING_VERIFICATION">PENDING_VERIFICATION (Chờ xác minh)</option>
                      </select>
                    </div>
                    <div class="form-field full" *ngIf="!editingUserId">
                      <label>Số dư ví ban đầu (VNĐ)</label>
                      <input type="number" min="0" step="10000" [(ngModel)]="userForm.initialBalance" placeholder="0" />
                    </div>
                    <div class="form-field full">
                      <label>Vai trò (Chọn ít nhất 1)</label>
                      <div class="role-checkbox-row">
                        <label class="role-chk" [class.checked]="userForm.roles.includes('CUSTOMER')">
                          <input
                            type="checkbox"
                            [checked]="userForm.roles.includes('CUSTOMER')"
                            (change)="toggleUserFormRole('CUSTOMER')" />
                          <span>CUSTOMER (Khách hàng)</span>
                        </label>
                        <label class="role-chk" [class.checked]="userForm.roles.includes('STAFF')">
                          <input
                            type="checkbox"
                            [checked]="userForm.roles.includes('STAFF')"
                            (change)="toggleUserFormRole('STAFF')" />
                          <span>STAFF (Nhân viên)</span>
                        </label>
                        <label class="role-chk" [class.checked]="userForm.roles.includes('ADMIN')">
                          <input
                            type="checkbox"
                            [checked]="userForm.roles.includes('ADMIN')"
                            (change)="toggleUserFormRole('ADMIN')" />
                          <span>ADMIN (Quản trị viên)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="showUserModal = false">Hủy</button>
                  <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" [disabled]="savingUser" (click)="saveUser()">
                    {{ savingUser ? 'Đang lưu...' : (editingUserId ? '💾 Lưu thay đổi' : '+ Tạo tài khoản') }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Wallet Balance Manager Modal -->
            <div *ngIf="showWalletModal && selectedUserForWallet" class="modal-backdrop-custom">
              <div class="modal-card-custom" style="max-width: 680px; width: 95%;">
                <div class="modal-header-custom">
                  <div>
                    <h3 style="margin: 0;">💰 Quản lý số dư ví — {{ selectedUserForWallet.fullName }}</h3>
                    <div style="font-size: 12px; color: var(--wg-ink-3); margin-top: 2px;">
                      ID #{{ selectedUserForWallet.userId }} · {{ selectedUserForWallet.email }}
                    </div>
                  </div>
                  <button class="btn-close-custom" (click)="closeWalletModal()">✕</button>
                </div>
                <div class="modal-body-custom">
                  <div class="wallet-hero-box">
                    <div>
                      <div class="wh-lbl">Số dư ví hiện tại</div>
                      <div class="wh-val">{{ (selectedUserForWallet.walletBalance || 0) | number:'1.0-0' }}đ</div>
                    </div>
                    <div class="wh-preview" *ngIf="walletAdjustForm.amount > 0 || walletAdjustForm.mode === 'SET'">
                      <div class="wh-lbl">Số dư sau điều chỉnh</div>
                      <div class="wh-val next" [class.neg]="getPreviewWalletBalance() < 0">
                        {{ getPreviewWalletBalance() | number:'1.0-0' }}đ
                      </div>
                    </div>
                  </div>

                  <div class="wallet-mode-tabs">
                    <button
                      type="button"
                      class="wmode-btn"
                      [class.active]="walletAdjustForm.mode === 'ADD'"
                      (click)="walletAdjustForm.mode = 'ADD'">
                      ➕ Cộng tiền
                    </button>
                    <button
                      type="button"
                      class="wmode-btn warn"
                      [class.active]="walletAdjustForm.mode === 'SUBTRACT'"
                      (click)="walletAdjustForm.mode = 'SUBTRACT'">
                      ➖ Trừ tiền
                    </button>
                    <button
                      type="button"
                      class="wmode-btn info"
                      [class.active]="walletAdjustForm.mode === 'SET'"
                      (click)="walletAdjustForm.mode = 'SET'">
                      🎯 Đặt số dư mới
                    </button>
                  </div>

                  <div class="form-grid" style="margin-top: 12px;">
                    <div class="form-field full">
                      <label>
                        {{ walletAdjustForm.mode === 'ADD'
                          ? 'Số tiền cộng thêm (VNĐ) *'
                          : walletAdjustForm.mode === 'SUBTRACT'
                            ? 'Số tiền trừ đi (VNĐ) *'
                            : 'Số dư ví mới mong muốn (VNĐ) *' }}
                      </label>
                      <input type="number" min="0" step="10000" [(ngModel)]="walletAdjustForm.amount" placeholder="Nhập số tiền..." />
                      <div class="quick-amt-chips">
                        <button type="button" class="action-btn" (click)="setQuickWalletAmount(50000)">50k</button>
                        <button type="button" class="action-btn" (click)="setQuickWalletAmount(100000)">100k</button>
                        <button type="button" class="action-btn" (click)="setQuickWalletAmount(200000)">200k</button>
                        <button type="button" class="action-btn" (click)="setQuickWalletAmount(500000)">500k</button>
                        <button type="button" class="action-btn" (click)="setQuickWalletAmount(1000000)">1 triệu</button>
                        <button type="button" class="action-btn" (click)="setQuickWalletAmount(5000000)">5 triệu</button>
                      </div>
                    </div>
                    <div class="form-field full">
                      <label>Lý do / Ghi chú giao dịch</label>
                      <input
                        type="text"
                        [(ngModel)]="walletAdjustForm.note"
                        placeholder="VD: Nạp thủ công, thưởng sự kiện, hoàn tiền đơn hàng..." />
                    </div>
                  </div>

                  <div style="display: flex; justify-content: flex-end; margin-top: 12px; margin-bottom: 18px;">
                    <button
                      type="button"
                      class="btn-pill btn-pill-primary btn-pill-sm"
                      [disabled]="savingWallet"
                      (click)="submitWalletAdjust()">
                      {{ savingWallet ? 'Đang cập nhật...' : '💾 Xác nhận điều chỉnh số dư' }}
                    </button>
                  </div>

                  <div class="wallet-tx-section">
                    <div class="wtx-head">
                      <strong>📜 Lịch sử biến động ví gần nhất</strong>
                      <button type="button" class="action-btn" (click)="loadUserWalletTxs(selectedUserForWallet.userId)">🔄 Tải lại</button>
                    </div>
                    <div *ngIf="loadingWalletTxs" class="empty-hint">Đang tải lịch sử giao dịch...</div>
                    <div *ngIf="!loadingWalletTxs && userWalletTxs.length === 0" class="resource-empty">
                      Tài khoản này chưa có giao dịch ví nào.
                    </div>
                    <div *ngFor="let tx of userWalletTxs" class="wtx-row">
                      <div class="wtx-left">
                        <div class="wtx-top">
                          <span class="badge-pill" [class.badge-stock]="tx.direction === 'CREDIT'" [class.badge-hot]="tx.direction === 'DEBIT'">
                            {{ tx.transactionType }}
                          </span>
                          <span class="wtx-date">{{ tx.createdAt | date:'HH:mm dd/MM/yyyy' }}</span>
                        </div>
                        <div class="wtx-desc">{{ tx.description || '(Không có ghi chú)' }}</div>
                      </div>
                      <div class="wtx-right">
                        <div class="wtx-amt" [class.credit]="tx.direction === 'CREDIT'" [class.debit]="tx.direction === 'DEBIT'">
                          {{ tx.direction === 'CREDIT' ? '+' : '-' }}{{ tx.amount | number:'1.0-0' }}đ
                        </div>
                        <div class="wtx-after">Sau GD: {{ tx.balanceAfter | number:'1.0-0' }}đ</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="closeWalletModal()">Đóng</button>
                </div>
              </div>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'userId')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'userId'" (click)="toggleTableSort('users', 'userId')">
                        <span>ID</span><span class="sort-arrow">{{ getTableSortIcon('users', 'userId') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'fullName')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'fullName'" (click)="toggleTableSort('users', 'fullName')">
                        <span>Họ và tên</span><span class="sort-arrow">{{ getTableSortIcon('users', 'fullName') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'email')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'email'" (click)="toggleTableSort('users', 'email')">
                        <span>Email</span><span class="sort-arrow">{{ getTableSortIcon('users', 'email') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'phone')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'phone'" (click)="toggleTableSort('users', 'phone')">
                        <span>Số điện thoại</span><span class="sort-arrow">{{ getTableSortIcon('users', 'phone') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'walletBalance')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'walletBalance'" (click)="toggleTableSort('users', 'walletBalance')">
                        <span>Số dư ví</span><span class="sort-arrow">{{ getTableSortIcon('users', 'walletBalance') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'roles')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'roles'" (click)="toggleTableSort('users', 'roles')">
                        <span>Vai trò (Roles)</span><span class="sort-arrow">{{ getTableSortIcon('users', 'roles') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('users', 'userStatus')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.users.col === 'userStatus'" (click)="toggleTableSort('users', 'userStatus')">
                        <span>Trạng thái</span><span class="sort-arrow">{{ getTableSortIcon('users', 'userStatus') }}</span>
                      </button>
                    </th>
                    <th>Thao tác</th>
                  </tr>
                  <tr class="filter-row">
                    <td><input type="text" [(ngModel)]="userColFilter.id" (ngModelChange)="tablePage.users = 1" placeholder="ID..." class="col-filter-input" aria-label="Lọc theo ID người dùng" /></td>
                    <td><input type="text" [(ngModel)]="userColFilter.fullName" (ngModelChange)="tablePage.users = 1" placeholder="Lọc họ tên..." class="col-filter-input" aria-label="Lọc theo họ tên" /></td>
                    <td><input type="text" [(ngModel)]="userColFilter.email" (ngModelChange)="tablePage.users = 1" placeholder="Lọc email..." class="col-filter-input" aria-label="Lọc theo email" /></td>
                    <td><input type="text" [(ngModel)]="userColFilter.phone" (ngModelChange)="tablePage.users = 1" placeholder="Lọc SĐT..." class="col-filter-input" aria-label="Lọc theo số điện thoại" /></td>
                    <td>
                      <select [(ngModel)]="userColFilter.wallet" (ngModelChange)="tablePage.users = 1" class="col-filter-select" aria-label="Lọc theo số dư ví">
                        <option value="ALL">Tất cả</option>
                        <option value="HAS_BALANCE">Có số dư (&gt; 0)</option>
                        <option value="ZERO">Số dư = 0</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="userColFilter.role" (ngModelChange)="tablePage.users = 1" class="col-filter-select" aria-label="Lọc theo vai trò">
                        <option value="ALL">Tất cả</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="STAFF">STAFF</option>
                        <option value="CUSTOMER">CUSTOMER</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="userColFilter.status" (ngModelChange)="tablePage.users = 1" class="col-filter-select" aria-label="Lọc theo trạng thái tài khoản">
                        <option value="ALL">Tất cả</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="LOCKED">LOCKED</option>
                        <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                      </select>
                    </td>
                    <td>
                      <button *ngIf="hasUserColFilters()" type="button" class="action-btn delete" (click)="resetUserColFilters()">✕ Xóa lọc</button>
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let u of paginateList(getFilteredUsers(), 'users')">
                    <td>{{ u.userId }}</td>
                    <td><strong>{{ u.fullName }}</strong></td>
                    <td>{{ u.email }}</td>
                    <td>{{ u.phone || 'Chưa cung cấp' }}</td>
                    <td>
                      <strong class="text-blue">{{ (u.walletBalance || 0) | number:'1.0-0' }}đ</strong>
                    </td>
                    <td>
                      <span *ngFor="let r of u.roles" class="role-badge" [class.admin]="r === 'ADMIN'">
                        {{ r }}
                      </span>
                    </td>
                    <td>
                      <span class="badge-pill" [class.badge-stock]="u.userStatus === 'ACTIVE'" [class.badge-hot]="u.userStatus === 'LOCKED'">
                        {{ u.userStatus }}
                      </span>
                    </td>
                    <td>
                      <div class="user-actions" style="flex-wrap: wrap;">
                        <button type="button" class="action-btn edit" (click)="openWalletModal(u)">
                          💰 Ví
                        </button>
                        <button type="button" class="action-btn" (click)="editUser(u)">
                          ✏️ Sửa
                        </button>
                        <button
                          type="button"
                          class="action-btn"
                          [class.warn]="u.userStatus === 'ACTIVE'"
                          (click)="toggleStatus(u)">
                          {{ u.userStatus === 'ACTIVE' ? 'Khóa' : 'Mở' }}
                        </button>
                        <button type="button" class="action-btn delete" (click)="deleteUser(u)">
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredUsers().length === 0">
                    <td colspan="8" class="empty-hint">Không tìm thấy người dùng phù hợp với điều kiện lọc.</td>
                  </tr>
                </tbody>
              </table>

              <div *ngIf="getFilteredUsers().length > 0" class="admin-pagination">
                <span class="pg-summary">
                  Hiển thị <strong>{{ getTableStart('users', getFilteredUsers().length) }}–{{ getTableEnd('users', getFilteredUsers().length) }}</strong> / {{ getFilteredUsers().length }} người dùng ({{ productPageSize }}/trang)
                </span>
                <div class="pg-controls">
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('users', getFilteredUsers().length) <= 1" (click)="setTablePage('users', getSafeTablePage('users', getFilteredUsers().length) - 1, getFilteredUsers().length)">← Trước</button>
                  <button type="button" *ngFor="let pg of getTablePageNumbers(getFilteredUsers().length)" class="pg-btn" [class.active]="pg === getSafeTablePage('users', getFilteredUsers().length)" (click)="setTablePage('users', pg, getFilteredUsers().length)">{{ pg }}</button>
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('users', getFilteredUsers().length) >= getTableTotalPages(getFilteredUsers().length)" (click)="setTablePage('users', getSafeTablePage('users', getFilteredUsers().length) + 1, getFilteredUsers().length)">Sau →</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 7. STOCK REPORT TAB (vw_product_stock - Read-Only) -->
          <div *ngIf="activeTab === 'STOCK'" class="view-stock">
            <div class="action-bar">
              <div>
                <h3 style="margin: 0;">Báo cáo kiểm kê tồn kho (Chỉ xem)</h3>
                <div style="font-size: 12px; color: var(--wg-ink-3); margin-top: 2px;">
                  Để thêm hoặc chỉnh sửa TK/MK của từng tài khoản, vui lòng vào mục <strong>Quản lý sản phẩm → 🔑 QL Acc</strong>.
                </div>
              </div>
              <button type="button" class="btn-pill btn-pill-outline btn-pill-sm" (click)="activeTab = 'PRODUCTS'">
                📦 Mở Quản lý sản phẩm →
              </button>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'sku')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'sku'" (click)="toggleTableSort('stock', 'sku')">
                        <span>SKU</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'sku') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'name')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'name'" (click)="toggleTableSort('stock', 'name')">
                        <span>Tên sản phẩm</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'name') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'game')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'game'" (click)="toggleTableSort('stock', 'game')">
                        <span>Game</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'game') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'available')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'available'" (click)="toggleTableSort('stock', 'available')">
                        <span>Khả dụng (AVAILABLE)</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'available') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'reserved')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'reserved'" (click)="toggleTableSort('stock', 'reserved')">
                        <span>Đang giữ (RESERVED)</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'reserved') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'sold')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'sold'" (click)="toggleTableSort('stock', 'sold')">
                        <span>Đã bán (SOLD)</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'sold') }}</span>
                      </button>
                    </th>
                    <th [attr.aria-sort]="getTableAriaSort('stock', 'status')">
                      <button type="button" class="th-sort-btn" [class.active]="tableSort.stock.col === 'status'" (click)="toggleTableSort('stock', 'status')">
                        <span>Trạng thái</span><span class="sort-arrow">{{ getTableSortIcon('stock', 'status') }}</span>
                      </button>
                    </th>
                    <th>Thao tác</th>
                  </tr>
                  <tr class="filter-row">
                    <td><input type="text" [(ngModel)]="stockColFilter.sku" (ngModelChange)="tablePage.stock = 1" placeholder="Lọc SKU..." class="col-filter-input" aria-label="Lọc SKU tồn kho" /></td>
                    <td><input type="text" [(ngModel)]="stockColFilter.name" (ngModelChange)="tablePage.stock = 1" placeholder="Lọc tên..." class="col-filter-input" aria-label="Lọc tên sản phẩm tồn kho" /></td>
                    <td>
                      <select [(ngModel)]="stockColFilter.gameId" (ngModelChange)="tablePage.stock = 1" class="col-filter-select" aria-label="Lọc tồn kho theo game">
                        <option [ngValue]="undefined">Tất cả</option>
                        <option *ngFor="let g of games" [ngValue]="g.id">{{ g.name }}</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="stockColFilter.available" (ngModelChange)="tablePage.stock = 1" class="col-filter-select" aria-label="Lọc theo khả dụng">
                        <option value="ALL">Tất cả</option>
                        <option value="IN_STOCK">&gt; 0</option>
                        <option value="LOW_STOCK">≤ 5</option>
                        <option value="OUT_OF_STOCK">= 0</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="stockColFilter.reserved" (ngModelChange)="tablePage.stock = 1" class="col-filter-select" aria-label="Lọc theo đang giữ">
                        <option value="ALL">Tất cả</option>
                        <option value="HAS_RESERVED">&gt; 0</option>
                        <option value="NO_RESERVED">= 0</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="stockColFilter.sold" (ngModelChange)="tablePage.stock = 1" class="col-filter-select" aria-label="Lọc theo đã bán">
                        <option value="ALL">Tất cả</option>
                        <option value="HAS_SOLD">&gt; 0</option>
                        <option value="NO_SOLD">= 0</option>
                      </select>
                    </td>
                    <td>
                      <select [(ngModel)]="stockColFilter.status" (ngModelChange)="tablePage.stock = 1" class="col-filter-select" aria-label="Lọc theo trạng thái kho">
                        <option value="ALL">Tất cả</option>
                        <option value="OK">ĐỦ KHO</option>
                        <option value="LOW">SẮP HẾT</option>
                      </select>
                    </td>
                    <td>
                      <button *ngIf="hasStockColFilters()" type="button" class="action-btn delete" (click)="resetStockColFilters()">✕ Xóa lọc</button>
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of paginateList(getFilteredStockProducts(), 'stock')">
                    <td><code>{{ p.sku }}</code></td>
                    <td><strong>{{ p.name }}</strong></td>
                    <td>{{ p.game.name }}</td>
                    <td><strong class="text-blue">{{ getAvailableStock(p.id) }}</strong></td>
                    <td>{{ getReservedStock(p.id) }}</td>
                    <td>{{ getSoldStock(p.id) }}</td>
                    <td>
                      <span class="badge-pill" [class.badge-stock]="getAvailableStock(p.id) > 5" [class.badge-hot]="getAvailableStock(p.id) <= 5">
                        {{ getAvailableStock(p.id) > 5 ? 'ĐỦ KHO' : 'SẮP HẾT' }}
                      </span>
                    </td>
                    <td>
                      <span style="font-size: 11px; color: var(--wg-ink-3);">Chỉ xem</span>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredStockProducts().length === 0">
                    <td colspan="8" class="empty-hint">Không tìm thấy sản phẩm tồn kho phù hợp với điều kiện lọc.</td>
                  </tr>
                </tbody>
              </table>

              <div *ngIf="getFilteredStockProducts().length > 0" class="admin-pagination">
                <span class="pg-summary">
                  Hiển thị <strong>{{ getTableStart('stock', getFilteredStockProducts().length) }}–{{ getTableEnd('stock', getFilteredStockProducts().length) }}</strong> / {{ getFilteredStockProducts().length }} sản phẩm ({{ productPageSize }}/trang)
                </span>
                <div class="pg-controls">
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('stock', getFilteredStockProducts().length) <= 1" (click)="setTablePage('stock', getSafeTablePage('stock', getFilteredStockProducts().length) - 1, getFilteredStockProducts().length)">← Trước</button>
                  <button type="button" *ngFor="let pg of getTablePageNumbers(getFilteredStockProducts().length)" class="pg-btn" [class.active]="pg === getSafeTablePage('stock', getFilteredStockProducts().length)" (click)="setTablePage('stock', pg, getFilteredStockProducts().length)">{{ pg }}</button>
                  <button type="button" class="pg-btn" [disabled]="getSafeTablePage('stock', getFilteredStockProducts().length) >= getTableTotalPages(getFilteredStockProducts().length)" (click)="setTablePage('stock', getSafeTablePage('stock', getFilteredStockProducts().length) + 1, getFilteredStockProducts().length)">Sau →</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 7B. COUPONS TAB -->
          <div *ngIf="activeTab === 'COUPONS'" class="view-coupons">
            <div class="action-bar">
              <h3>Quản lý Mã giảm giá (Coupon)</h3>
              <button type="button" class="btn-pill btn-pill-primary" (click)="openCouponCreateModal()">
                + Tạo mã giảm giá mới
              </button>
            </div>

            <!-- Coupon Create / Edit Modal -->
            <div *ngIf="showCouponModal" class="modal-backdrop-custom">
              <div class="modal-card-custom">
                <div class="modal-header-custom">
                  <h3>{{ editingCouponId ? 'Chỉnh sửa mã giảm giá #' + editingCouponId : 'Tạo mã giảm giá mới' }}</h3>
                  <button class="btn-close-custom" (click)="showCouponModal = false">✕</button>
                </div>
                <div class="modal-body-custom">
                  <div class="form-grid">
                    <div class="form-field">
                      <label>Mã Coupon *</label>
                      <input type="text" [(ngModel)]="couponForm.couponCode" placeholder="VD: WIBUGEM10" style="text-transform: uppercase;" />
                    </div>
                    <div class="form-field">
                      <label>Trạng thái</label>
                      <select [(ngModel)]="couponForm.couponStatus">
                        <option value="ACTIVE">ACTIVE (Đang hoạt động)</option>
                        <option value="INACTIVE">INACTIVE (Tạm tắt)</option>
                        <option value="EXPIRED">EXPIRED (Hết hạn)</option>
                      </select>
                    </div>
                    <div class="form-field">
                      <label>Loại giảm giá *</label>
                      <select [(ngModel)]="couponForm.discountType">
                        <option value="PERCENT">Phần trăm (%)</option>
                        <option value="FIXED">Số tiền cố định (VNĐ)</option>
                      </select>
                    </div>
                    <div class="form-field">
                      <label>{{ couponForm.discountType === 'PERCENT' ? 'Mức giảm (%) *' : 'Số tiền giảm (VNĐ) *' }}</label>
                      <input type="number" [(ngModel)]="couponForm.discountValue" [placeholder]="couponForm.discountType === 'PERCENT' ? 'VD: 10' : 'VD: 50000'" />
                    </div>
                    <div class="form-field">
                      <label>Đơn hàng tối thiểu (VNĐ)</label>
                      <input type="number" [(ngModel)]="couponForm.minimumOrderValue" placeholder="0 nếu không giới hạn" />
                    </div>
                    <div class="form-field" *ngIf="couponForm.discountType === 'PERCENT'">
                      <label>Giảm tối đa (VNĐ)</label>
                      <input type="number" [(ngModel)]="couponForm.maximumDiscount" placeholder="Bỏ trống nếu không trần" />
                    </div>
                    <div class="form-field">
                      <label>Tổng lượt sử dụng tối đa</label>
                      <input type="number" [(ngModel)]="couponForm.usageLimit" placeholder="Bỏ trống = không giới hạn" />
                    </div>
                    <div class="form-field">
                      <label>Giới hạn mỗi người dùng *</label>
                      <input type="number" [(ngModel)]="couponForm.perUserLimit" min="1" />
                    </div>
                    <div class="form-field">
                      <label>Bắt đầu hiệu lực</label>
                      <input type="datetime-local" [(ngModel)]="couponForm.startsAt" />
                    </div>
                    <div class="form-field">
                      <label>Hết hạn lúc</label>
                      <input type="datetime-local" [(ngModel)]="couponForm.expiresAt" />
                    </div>
                    <div class="form-field full">
                      <label>Mô tả ngắn</label>
                      <input type="text" [(ngModel)]="couponForm.description" placeholder="VD: Giảm 10% tối đa 50k cho mọi đơn hàng..." />
                    </div>
                  </div>
                </div>
                <div class="modal-footer-custom">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="showCouponModal = false">Hủy</button>
                  <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="saveCoupon()">{{ editingCouponId ? 'Cập nhật mã' : 'Tạo mã ngay' }}</button>
                </div>
              </div>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Mã Coupon</th>
                    <th>Mức giảm</th>
                    <th>Điều kiện</th>
                    <th>Đã dùng</th>
                    <th>Hiệu lực</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let cp of coupons">
                    <td>
                      <code style="font-size: 13px; font-weight: 700;">{{ cp.couponCode }}</code>
                      <div *ngIf="cp.description" style="font-size: 11px; color: var(--wg-ink-3); margin-top: 2px;">{{ cp.description }}</div>
                    </td>
                    <td>
                      <strong class="text-blue">
                        {{ cp.discountType === 'PERCENT' ? (cp.discountValue + '%') : ((cp.discountValue | number:'1.0-0') + 'đ') }}
                      </strong>
                      <div *ngIf="cp.discountType === 'PERCENT' && cp.maximumDiscount" style="font-size: 11px; color: var(--wg-ink-3);">
                        Tối đa {{ cp.maximumDiscount | number:'1.0-0' }}đ
                      </div>
                    </td>
                    <td>
                      <div style="font-size: 12px;">Đơn từ: <strong>{{ (cp.minimumOrderValue || 0) | number:'1.0-0' }}đ</strong></div>
                      <div style="font-size: 11px; color: var(--wg-ink-3);">Mỗi khách: {{ cp.perUserLimit }} lượt</div>
                    </td>
                    <td>
                      <strong>{{ cp.usedCount }}</strong> / {{ cp.usageLimit ? cp.usageLimit : '∞' }}
                    </td>
                    <td style="font-size: 12px;">
                      <div *ngIf="cp.startsAt">Từ: {{ cp.startsAt | date:'dd/MM/yyyy HH:mm' }}</div>
                      <div *ngIf="cp.expiresAt">Đến: {{ cp.expiresAt | date:'dd/MM/yyyy HH:mm' }}</div>
                      <span *ngIf="!cp.startsAt && !cp.expiresAt" style="color: var(--wg-ink-3);">Không giới hạn</span>
                    </td>
                    <td>
                      <span class="badge-pill" [class.badge-stock]="cp.couponStatus === 'ACTIVE'" [class.badge-hot]="cp.couponStatus !== 'ACTIVE'">
                        {{ cp.couponStatus }}
                      </span>
                    </td>
                    <td>
                      <div class="user-actions">
                        <button type="button" class="action-btn edit" (click)="editCoupon(cp)">Sửa</button>
                        <button type="button" class="action-btn" (click)="toggleCouponStatus(cp)">
                          {{ cp.couponStatus === 'ACTIVE' ? 'Tắt' : 'Bật' }}
                        </button>
                        <button type="button" class="action-btn delete" (click)="deleteCoupon(cp)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="coupons.length === 0">
                    <td colspan="7" class="empty-hint">Chưa có mã giảm giá nào trong database. Bấm "+ Tạo mã giảm giá mới" để thêm!</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- 7C. SUPPORT TICKETS TAB -->
          <div *ngIf="activeTab === 'TICKETS'" class="view-tickets">
            <div class="action-bar">
              <div>
                <h3 style="margin: 0;">Danh sách phiếu hỗ trợ & Thông tin liên hệ khách hàng</h3>
                <div style="font-size: 12px; color: var(--wg-ink-3); margin-top: 2px;">
                  Khách hàng gửi SĐT / Zalo / Facebook và vấn đề cần hỗ trợ — Admin xem và chủ động liên hệ lại rồi đánh dấu trạng thái.
                </div>
              </div>
              <div class="search-filter-group">
                <select [(ngModel)]="ticketFilterStatus" class="select-filter">
                  <option value="ALL">-- Tất cả trạng thái --</option>
                  <option value="OPEN">Chờ liên hệ (OPEN)</option>
                  <option value="IN_PROGRESS">Đang xử lý (IN_PROGRESS)</option>
                  <option value="RESOLVED">Đã liên hệ / Xong (RESOLVED)</option>
                  <option value="CLOSED">Đã đóng (CLOSED)</option>
                </select>
                <button type="button" class="btn-pill btn-pill-outline btn-pill-sm" (click)="refreshAllData()">
                  🔄 Tải lại
                </button>
              </div>
            </div>

            <div class="data-table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Mã phiếu</th>
                    <th>Thời gian</th>
                    <th>Khách hàng</th>
                    <th>Vấn đề cần hỗ trợ</th>
                    <th>Thông tin liên hệ & Nội dung</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let tk of getFilteredTickets()">
                    <td><code>{{ tk.ticketCode }}</code></td>
                    <td style="white-space: nowrap;">{{ tk.createdAt | date:'HH:mm dd/MM/yyyy' }}</td>
                    <td>
                      <strong>{{ tk.userFullName || 'Khách hàng' }}</strong>
                      <div style="font-size: 11.5px; color: var(--wg-ink-3);">{{ tk.userEmail }}</div>
                      <div *ngIf="tk.userPhone" style="font-size: 11.5px; color: var(--wg-blue);">📱 {{ tk.userPhone }}</div>
                    </td>
                    <td><strong>{{ tk.subject }}</strong></td>
                    <td style="max-width: 320px;">
                      <div *ngIf="tk.messages?.length" style="white-space: pre-line; font-size: 12.5px; color: var(--wg-ink-2); background: #f8fafc; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--wg-border);">
                        {{ tk.messages![0].messageContent }}
                      </div>
                      <div *ngIf="tk.messages && tk.messages.length > 1" style="margin-top: 6px; font-size: 11.5px; color: var(--wg-blue);">
                        💬 Ghi chú Admin: {{ tk.messages![tk.messages!.length - 1].messageContent }}
                      </div>
                    </td>
                    <td>
                      <select
                        [ngModel]="tk.ticketStatus"
                        (ngModelChange)="changeTicketStatus(tk, $event)"
                        class="select-status-sm">
                        <option value="OPEN">Chờ liên hệ (OPEN)</option>
                        <option value="IN_PROGRESS">Đang xử lý</option>
                        <option value="RESOLVED">Đã liên hệ / Xong</option>
                        <option value="CLOSED">Đã đóng</option>
                      </select>
                    </td>
                    <td>
                      <div class="user-actions" style="flex-wrap: wrap;">
                        <button
                          *ngIf="tk.messages?.length"
                          type="button"
                          class="action-btn"
                          (click)="copyText(tk.messages![0].messageContent)">
                          📋 Copy
                        </button>
                        <button
                          *ngIf="tk.ticketStatus !== 'RESOLVED'"
                          type="button"
                          class="action-btn edit"
                          (click)="changeTicketStatus(tk, 'RESOLVED')">
                          ✓ Đã liên hệ
                        </button>
                        <button
                          type="button"
                          class="action-btn"
                          (click)="addAdminTicketNote(tk)">
                          ✏️ Ghi chú
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredTickets().length === 0">
                    <td colspan="7" class="empty-hint">Chưa có phiếu hỗ trợ nào trong mục này.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- 8. SETTINGS TAB -->
          <div *ngIf="activeTab === 'SETTINGS'" class="view-settings">
            <div class="settings-grid">

              <!-- Shop Info -->
              <div class="settings-card">
                <div class="settings-card-head">
                  <span class="settings-icon">🏪</span>
                  <h3>Thông tin cửa hàng</h3>
                </div>
                <div class="settings-body">
                  <div class="form-field">
                    <label>Tên cửa hàng</label>
                    <input type="text" [(ngModel)]="settings.shopName" />
                  </div>
                  <div class="form-field">
                    <label>Slogan</label>
                    <input type="text" [(ngModel)]="settings.shopSlogan" />
                  </div>
                  <div class="form-field">
                    <label>Link Fanpage / Hỗ trợ</label>
                    <input type="text" [(ngModel)]="settings.supportUrl" />
                  </div>
                  <div class="form-field">
                    <label>Email liên hệ</label>
                    <input type="email" [(ngModel)]="settings.contactEmail" />
                  </div>
                </div>
              </div>

              <!-- Coupon Config -->
              <div class="settings-card">
                <div class="settings-card-head">
                  <span class="settings-icon">🎟️</span>
                  <h3>Mã khuyến mãi (Coupon)</h3>
                </div>
                <div class="settings-body">
                  <div class="coupon-list" *ngIf="coupons.length > 0; else noCouponsHint">
                    <div *ngFor="let cp of coupons.slice(0, 5)" class="coupon-item">
                      <code>{{ cp.couponCode }}</code>
                      <span>
                        {{ cp.discountType === 'PERCENT' ? ('Giảm ' + cp.discountValue + '%') : ('Giảm ' + (cp.discountValue | number:'1.0-0') + 'đ') }}
                      </span>
                      <span class="badge-pill" [class.badge-stock]="cp.couponStatus === 'ACTIVE'">{{ cp.couponStatus }}</span>
                    </div>
                  </div>
                  <ng-template #noCouponsHint>
                    <p class="settings-hint">Chưa có mã giảm giá nào.</p>
                  </ng-template>
                  <button type="button" class="btn-pill btn-pill-outline btn-pill-sm" style="margin-top: 10px;" (click)="activeTab = 'COUPONS'">
                    Quản lý tất cả mã giảm giá →
                  </button>
                </div>
              </div>

              <!-- System Status -->
              <div class="settings-card">
                <div class="settings-card-head">
                  <span class="settings-icon">🖥️</span>
                  <h3>Trạng thái hệ thống</h3>
                </div>
                <div class="settings-body">
                  <div class="sys-status-list">
                    <div class="sys-status-item">
                      <span class="status-dot online"></span>
                      <span>Angular Frontend (localhost:4200)</span>
                      <span class="status-label ok">ONLINE</span>
                    </div>
                    <div class="sys-status-item">
                      <span class="status-dot" [class.online]="backendOnline" [class.offline]="!backendOnline"></span>
                      <span>Spring Boot API (localhost:8088)</span>
                      <span class="status-label" [class.ok]="backendOnline" [class.warn]="!backendOnline">
                        {{ backendOnline ? 'ONLINE' : 'OFFLINE' }}
                      </span>
                    </div>
                    <div class="sys-status-item">
                      <span class="status-dot online"></span>
                      <span>MySQL 8 Database</span>
                      <span class="status-label ok">{{ backendOnline ? 'CONNECTED' : 'CHECK BACKEND' }}</span>
                    </div>
                    <div class="sys-status-item">
                      <span class="status-dot online"></span>
                      <span>VietQR Payment Gateway</span>
                      <span class="status-label ok">READY</span>
                    </div>
                  </div>
                  <div class="sys-info">
                    <div>Phiên bản: <strong>GameHub v1.0.0</strong></div>
                    <div>Framework: <strong>Angular 18 (Standalone)</strong></div>
                    <div>Build mode: <strong>Development / Hot Reload</strong></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Save Settings Button -->
            <div class="settings-footer">
              <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="resetSettings()">
                Khôi phục mặc định
              </button>
              <button type="button" class="btn-pill btn-pill-primary" (click)="saveSettings()">
                💾 Lưu cài đặt
              </button>
            </div>
          </div>

        </div>
      </main>
    </div>
  `,
  styles: [`
    .admin-wrapper {
      display: flex;
      min-height: 100vh;
      background: #f1f5f9;
      font-family: var(--wg-font);
      color: var(--wg-ink);
    }

    /* SIDEBAR */
    .admin-sidebar {
      width: 270px;
      background: #0f172a;
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      border-right: 1px solid #1e293b;
    }
    .sidebar-brand {
      padding: 24px 20px 18px;
      border-bottom: 1px solid #1e293b;
    }
    .brand-text {
      font-family: var(--wg-font-display);
      font-size: 20px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .wibu { color: var(--wg-cyan); }
    .gem { color: #38bdf8; }
    .admin-pill {
      font-size: 10px;
      background: #ea580c;
      color: #ffffff;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 700;
    }
    .brand-sub {
      font-size: 11px;
      color: #94a3b8;
      margin-top: 4px;
    }
    .admin-user-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
      background: #1e293b;
      border-bottom: 1px solid #334155;
    }
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--wg-gradient-blue);
      color: #ffffff;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
    }
    .user-details .name {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
    }
    .role-badge {
      font-size: 9px;
      font-weight: 700;
      background: #0369a1;
      color: #e0f2fe;
      padding: 2px 6px;
      border-radius: 4px;
      margin-right: 4px;
    }
    .role-badge.admin {
      background: #b91c1c;
      color: #fef2f2;
    }
    .sidebar-nav {
      flex: 1;
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      overflow-y: auto;
    }
    .nav-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border: none;
      background: none;
      color: #94a3b8;
      font-size: 13.5px;
      font-weight: 600;
      border-radius: 8px;
      cursor: pointer;
      text-align: left;
      transition: var(--wg-transition);
    }
    .nav-btn .icon {
      font-size: 16px;
    }
    .nav-btn:hover {
      background: #1e293b;
      color: #ffffff;
    }
    .nav-btn.active {
      background: var(--wg-blue);
      color: #ffffff;
    }
    .badge-count {
      margin-left: auto;
      background: rgba(255, 255, 255, 0.15);
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 999px;
    }
    .sidebar-footer {
      padding: 16px;
      border-top: 1px solid #1e293b;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .btn-sidebar-action {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: var(--wg-transition);
    }
    .btn-sidebar-action.shop {
      background: #1e293b;
      color: #38bdf8;
      border-color: #334155;
    }
    .btn-sidebar-action.shop:hover {
      background: #334155;
      color: #ffffff;
    }
    .btn-sidebar-action.logout {
      background: transparent;
      color: #f87171;
    }
    .btn-sidebar-action.logout:hover {
      background: rgba(239, 68, 68, 0.15);
    }

    /* MAIN */
    .admin-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
    }
    .admin-topbar {
      height: 70px;
      background: #ffffff;
      border-bottom: 1px solid var(--wg-border);
      padding: 0 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .page-title {
      font-family: var(--wg-font-display);
      font-size: 20px;
      font-weight: 800;
      color: var(--wg-ink);
    }
    .breadcrumbs {
      font-size: 12px;
      color: var(--wg-ink-3);
    }
    .topbar-right {
      display: flex;
      gap: 12px;
    }
    .admin-content {
      padding: 32px;
      flex: 1;
    }

    /* STATS ROW */
    .stats-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      margin-bottom: 28px;
    }
    .stat-box {
      background: #ffffff;
      border-radius: var(--wg-radius-md);
      padding: 22px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      border: 1px solid var(--wg-border);
    }
    .stat-box .stat-icon {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    .stat-box.primary .stat-icon { background: #e0f2fe; color: #0284c7; }
    .stat-box.success .stat-icon { background: #dcfce7; color: #16a34a; }
    .stat-box.warning .stat-icon { background: #ffedd5; color: #ea580c; }
    .stat-box.info .stat-icon { background: #f3e8ff; color: #9333ea; }
    .stat-value {
      font-size: 22px;
      font-weight: 800;
      color: var(--wg-ink);
      font-family: var(--wg-font-display);
    }
    .stat-title {
      font-size: 13px;
      color: var(--wg-ink-3);
      margin-top: 2px;
    }

    /* QUICK CARDS */
    .quick-cards-grid {
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      gap: 24px;
    }
    .dash-card {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-md);
      padding: 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .card-head h3 {
      font-size: 15px;
      font-weight: 700;
      color: var(--wg-ink);
    }
    .link-btn {
      background: none;
      border: none;
      color: var(--wg-blue);
      font-weight: 600;
      font-size: 12.5px;
      cursor: pointer;
    }
    .low-stock-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .low-stock-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 10px;
      background: #f8fafc;
      border-radius: 8px;
    }
    .low-stock-img {
      width: 44px;
      height: 32px;
      object-fit: cover;
      border-radius: 4px;
    }
    .low-stock-info {
      flex: 1;
      min-width: 0;
    }
    .low-stock-info .name {
      font-size: 12.5px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .low-stock-info .game {
      font-size: 11px;
      color: var(--wg-ink-3);
    }
    .stock-alert-badge {
      background: #fee2e2;
      color: #dc2626;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
    }

    /* ACTION BAR */
    .action-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .action-bar h3 {
      font-size: 17px;
      font-weight: 700;
    }
    .search-filter-group {
      display: flex;
      gap: 10px;
    }
    .input-search {
      width: 260px;
      height: 40px;
      padding: 0 14px;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      font-size: 13px;
    }
    .select-filter {
      height: 40px;
      padding: 0 14px;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      background: #ffffff;
      font-size: 13px;
      cursor: pointer;
    }

    /* DATA TABLES */
    .data-table-container {
      background: #ffffff;
      border-radius: var(--wg-radius-md);
      border: 1px solid var(--wg-border);
      overflow-x: auto;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .data-table th {
      background: #f8fafc;
      padding: 12px 16px;
      text-align: left;
      font-weight: 600;
      color: var(--wg-ink-2);
      border-bottom: 1px solid var(--wg-border);
    }
    .data-table td {
      padding: 12px 16px;
      border-bottom: 1px solid var(--wg-border);
      color: var(--wg-ink);
    }
    .th-sort-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: none;
      border: none;
      padding: 0;
      font: inherit;
      font-weight: 600;
      color: var(--wg-ink-2);
      cursor: pointer;
      white-space: nowrap;
    }
    .th-sort-btn:hover,
    .th-sort-btn.active {
      color: var(--wg-blue);
    }
    .sort-arrow {
      font-size: 11px;
      opacity: 0.7;
    }
    .th-sort-btn.active .sort-arrow {
      opacity: 1;
    }
    .filter-row td {
      padding: 6px 10px;
      background: #f8fafc;
      border-bottom: 1px solid var(--wg-border);
    }
    .col-filter-input,
    .col-filter-select {
      width: 100%;
      min-width: 88px;
      height: 30px;
      padding: 0 8px;
      border: 1px solid var(--wg-border-input);
      border-radius: 6px;
      background: #ffffff;
      font-size: 12px;
      color: var(--wg-ink);
    }
    .col-filter-input:focus,
    .col-filter-select:focus {
      outline: none;
      border-color: var(--wg-blue);
    }
    .admin-pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      background: #f8fafc;
      border-top: 1px solid var(--wg-border);
      font-size: 12.5px;
      color: var(--wg-ink-3);
    }
    .pg-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .pg-btn {
      min-width: 32px;
      height: 32px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink-2);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .pg-btn:hover:not(:disabled) {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .pg-btn.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .pg-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .cell-thumb {
      width: 52px;
      height: 38px;
      object-fit: cover;
      border-radius: 4px;
    }
    .cell-thumb-sq {
      width: 40px;
      height: 40px;
      object-fit: cover;
      border-radius: 8px;
    }
    .cell-name strong {
      display: block;
      color: var(--wg-ink);
    }
    .cell-name small {
      color: var(--wg-ink-3);
    }
    .price-stack {
      display: flex;
      flex-direction: column;
    }
    .active-price {
      font-weight: 700;
      color: var(--wg-blue);
    }
    .old-price {
      font-size: 11px;
      color: var(--wg-ink-muted);
      text-decoration: line-through;
    }
    .stock-indicator {
      font-weight: 700;
      color: #16a34a;
    }
    .stock-indicator.low {
      color: #dc2626;
    }
    .tag-pay {
      background: var(--wg-chip-bg);
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .secret-box-mini {
      font-size: 11px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .user-actions {
      display: flex;
      gap: 6px;
    }
    .action-btn {
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: var(--wg-ink-2);
    }
    .action-btn.edit {
      color: var(--wg-blue);
      border-color: var(--wg-blue-border);
      background: var(--wg-blue-soft);
    }
    .action-btn.delete {
      color: #dc2626;
      border-color: #fca5a5;
      background: #fee2e2;
    }
    .action-btn.warn {
      color: #ea580c;
      border-color: #fdba74;
      background: #fff7ed;
    }
    .select-status-sm {
      padding: 4px 8px;
      font-size: 11.5px;
      font-weight: 600;
      border: 1px solid var(--wg-border-input);
      border-radius: 4px;
      background: #ffffff;
      cursor: pointer;
    }
    .btn-copy-mini {
      padding: 2px 8px;
      font-size: 11px;
      font-weight: 600;
      border: 1px solid var(--wg-blue-border);
      border-radius: 4px;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      cursor: pointer;
    }
    .btn-copy-mini:hover {
      background: var(--wg-blue);
      color: #ffffff;
    }
    .secret-item-card {
      background: #f8fafc;
      border: 1px solid var(--wg-border);
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .secret-header {
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 8px;
      color: var(--wg-ink);
    }
    .secret-field-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
      font-size: 12.5px;
    }
    .secret-field-row .lbl {
      width: 80px;
      color: var(--wg-ink-3);
      font-weight: 600;
    }
    .secret-field-row code {
      background: #ffffff;
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid var(--wg-border);
      font-size: 12px;
      font-weight: 600;
      color: var(--wg-ink);
    }
    .secret-note-box {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      background: #f1f5f9;
      padding: 6px 10px;
      border-radius: 4px;
      margin-top: 6px;
    }

    /* MINI CHART */
    .mini-chart {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 8px;
    }
    .chart-row {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .chart-label {
      width: 160px;
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink-2);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .chart-bar-wrap {
      flex: 1;
      height: 24px;
      background: #f1f5f9;
      border-radius: 999px;
      display: flex;
      align-items: center;
      position: relative;
      overflow: hidden;
    }
    .chart-bar {
      height: 100%;
      background: linear-gradient(90deg, #38bdf8, #0284c7);
      border-radius: 999px;
      transition: width 0.5s ease;
    }
    .chart-val {
      position: absolute;
      right: 12px;
      font-size: 11.5px;
      font-weight: 700;
      color: var(--wg-ink-2);
    }

    /* MODAL STYLES */
    .modal-backdrop-custom {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      z-index: 2500;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-card-custom {
      background: #ffffff;
      border-radius: 16px;
      width: 100%;
      max-width: 680px;
      max-height: 92vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 24px 54px rgba(15, 23, 42, 0.28);
      overflow: hidden;
    }
    .modal-card-custom.modal-lg {
      max-width: 820px;
      width: 94vw;
    }
    .modal-card-custom.modal-xl {
      max-width: 1120px;
      width: 96vw;
    }
    .modal-header-custom {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px 24px;
      background: #f8fafc;
      border-bottom: 1px solid var(--wg-border);
      flex-shrink: 0;
    }
    .modal-header-custom h3 {
      font-size: 17px;
      font-weight: 800;
    }
    .btn-close-custom {
      background: #e2e8f0;
      border: none;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      font-size: 15px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #334155;
      transition: background 0.15s ease;
    }
    .btn-close-custom:hover {
      background: #cbd5e1;
    }
    .modal-body-custom {
      padding: 22px 24px;
      overflow-y: auto;
      flex: 1;
    }
    .modal-body-spacious {
      padding: 22px 26px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      background: #f1f5f9;
    }
    .modal-section-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 18px 20px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }
    .modal-section-title {
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .form-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px 16px;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .form-field.full {
      grid-column: 1 / -1;
    }
    .form-field.span-2 {
      grid-column: span 2;
    }
    .form-field.span-3 {
      grid-column: 1 / -1;
    }
    .form-field label {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--wg-ink-2);
    }
    .form-field input, .form-field select, .form-field textarea {
      padding: 9px 12px;
      border: 1px solid var(--wg-border-input);
      border-radius: 8px;
      font-size: 13.5px;
      background: #ffffff;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .form-field input:focus, .form-field select:focus, .form-field textarea:focus {
      outline: none;
      border-color: var(--wg-blue);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }
    .modal-footer-custom {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 16px 24px;
      background: #f8fafc;
      border-top: 1px solid var(--wg-border);
      flex-shrink: 0;
    }
    .font-emoji {
      font-size: 20px;
    }
    .text-blue {
      color: var(--wg-blue);
    }

    /* MOBILE SIDEBAR */
    .btn-hamburger {
      display: none;
      background: none;
      border: 1px solid var(--wg-border);
      border-radius: 6px;
      padding: 6px 10px;
      font-size: 18px;
      cursor: pointer;
      margin-right: 12px;
    }
    .sidebar-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      z-index: 999;
    }

    /* EMPTY STATE */
    .empty-hint {
      color: var(--wg-ink-3);
      font-size: 13px;
      padding: 16px 0;
      text-align: center;
    }

    /* RESPONSIVE */
    @media (max-width: 1024px) {
      .stats-row {
        grid-template-columns: repeat(2, 1fr);
      }
      .quick-cards-grid {
        grid-template-columns: 1fr;
      }
    }

    /* USER ROLE CHECKBOXES & WALLET MODAL */
    .role-checkbox-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 2px;
    }
    .role-chk {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid var(--wg-border-input);
      background: #f8fafc;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .role-chk.checked {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .wallet-hero-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      padding: 14px 16px;
      background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%);
      border: 1px solid #bfdbfe;
      border-radius: 10px;
      margin-bottom: 14px;
    }
    .wh-lbl {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      font-weight: 600;
    }
    .wh-val {
      font-family: var(--wg-font-display);
      font-size: 22px;
      font-weight: 800;
      color: var(--wg-blue);
    }
    .wh-val.next {
      color: #16a34a;
    }
    .wh-val.neg {
      color: #dc2626;
    }
    .wh-preview {
      text-align: right;
    }
    .wallet-mode-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .wmode-btn {
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink-2);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .wmode-btn.active {
      background: #16a34a;
      border-color: #16a34a;
      color: #ffffff;
    }
    .wmode-btn.warn.active {
      background: #dc2626;
      border-color: #dc2626;
      color: #ffffff;
    }
    .wmode-btn.info.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .quick-amt-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .wallet-tx-section {
      border-top: 1px solid var(--wg-border);
      padding-top: 14px;
    }
    .wtx-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      font-size: 13px;
    }
    .wtx-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 1px solid var(--wg-border);
      border-radius: 8px;
      background: #f8fafc;
      margin-bottom: 6px;
    }
    .wtx-top {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 2px;
    }
    .wtx-date {
      font-size: 11px;
      color: var(--wg-ink-3);
    }
    .wtx-desc {
      font-size: 12px;
      color: var(--wg-ink-2);
    }
    .wtx-right {
      text-align: right;
      white-space: nowrap;
    }
    .wtx-amt {
      font-size: 13px;
      font-weight: 800;
    }
    .wtx-amt.credit { color: #16a34a; }
    .wtx-amt.debit { color: #dc2626; }
    .wtx-after {
      font-size: 11px;
      color: var(--wg-ink-3);
    }

    @media (max-width: 768px) {
      .admin-sidebar {
        position: fixed;
        top: 0;
        left: -270px;
        height: 100vh;
        z-index: 1000;
        transition: left 0.3s ease;
      }
      .admin-sidebar.sidebar-open {
        left: 0;
      }
      .sidebar-overlay {
        display: block;
      }
      .btn-hamburger {
        display: inline-flex;
      }
      .admin-topbar {
        padding: 0 16px;
      }
      .admin-content {
        padding: 16px;
      }
      .topbar-right .btn-pill {
        display: none;
      }
      .topbar-right .btn-pill:last-child {
        display: inline-flex;
      }
      .stats-row {
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }
      .action-bar {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
      }
      .search-filter-group {
        flex-wrap: wrap;
        width: 100%;
      }
      .input-search {
        width: 100%;
      }
      .form-grid {
        grid-template-columns: 1fr;
      }
      .form-field.full {
        grid-column: auto;
      }
    }

    @media (max-width: 480px) {
      .stats-row {
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .stat-box {
        padding: 14px 12px;
      }
      .stat-value {
        font-size: 17px;
      }
      .page-title {
        font-size: 16px;
      }
    }

    /* ─── SETTINGS TAB ─────────────────────────────────── */
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 24px;
      margin-bottom: 8px;
    }
    .settings-card {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-md);
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .settings-card-head {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 18px;
      background: #f8fafc;
      border-bottom: 1px solid var(--wg-border);
    }
    .settings-card-head h3 {
      font-size: 15px;
      font-weight: 700;
      color: var(--wg-ink);
    }
    .settings-icon { font-size: 18px; }
    .settings-body {
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .settings-hint {
      font-size: 12px;
      color: var(--wg-ink-3);
      background: #f1f5f9;
      border-radius: 6px;
      padding: 8px 10px;
    }
    .coupon-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .coupon-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      border: 1px dashed var(--wg-border);
      border-radius: 6px;
    }
    .coupon-item code {
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 700;
    }
    .coupon-item > span:nth-child(2) {
      flex: 1;
      font-size: 12.5px;
      color: var(--wg-ink-2);
    }
    .sys-status-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .sys-status-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--wg-ink-2);
    }
    .sys-status-item > span:nth-child(2) { flex: 1; }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .status-dot.online { background: #22c55e; }
    .status-dot.offline { background: #f59e0b; }
    .status-label {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .status-label.ok { background: #dcfce7; color: #16a34a; }
    .status-label.warn { background: #fff7ed; color: #ea580c; }
    .sys-info {
      margin-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12.5px;
      color: var(--wg-ink-2);
      border-top: 1px solid var(--wg-border);
      padding-top: 10px;
    }
    .settings-footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid var(--wg-border);
    }

    /* IMAGE DROPZONE */
    .image-dropzone {
      border: 2px dashed #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      padding: 18px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s ease;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      min-height: 130px;
    }
    .image-dropzone:hover,
    .image-dropzone.dragging {
      border-color: var(--wg-blue);
      background: #eff6ff;
    }
    .image-dropzone.has-image {
      padding: 12px;
      border-style: solid;
      border-color: #cbd5e1;
      background: #ffffff;
    }
    .dropzone-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      color: var(--wg-ink-2);
      font-size: 13px;
    }
    .dropzone-placeholder small {
      font-size: 11.5px;
      color: var(--wg-ink-3);
    }
    .dropzone-icon {
      font-size: 28px;
    }
    .dropzone-preview {
      max-height: 160px;
      max-width: 100%;
      border-radius: 8px;
      object-fit: cover;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.12);
    }
    .dropzone-actions {
      display: flex;
      gap: 8px;
      margin-top: 4px;
    }

    /* RESOURCE & INVENTORY ACCOUNT EDITOR */
    .resource-editor-box {
      background: #f8fafc;
      border: 1px solid var(--wg-border);
      border-radius: 10px;
      padding: 12px;
      margin-top: 4px;
    }
    .resource-editor-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .resource-preset-btns {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .resource-hint {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      margin-bottom: 10px;
      line-height: 1.45;
    }
    .resource-hint code {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 11px;
    }
    .resource-empty {
      font-size: 12px;
      color: var(--wg-ink-3);
      text-align: center;
      padding: 12px;
      border: 1px dashed #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
    }
    .resource-row {
      display: grid;
      grid-template-columns: 165px 150px 1fr 32px;
      gap: 6px;
      align-items: center;
      margin-bottom: 6px;
    }
    .resource-row.spacious {
      grid-template-columns: 200px 200px 1fr 38px;
      gap: 10px;
      margin-bottom: 10px;
    }
    .resource-row.spacious .res-key-select,
    .resource-row.spacious .res-label-input,
    .resource-row.spacious .res-val-input,
    .acc-cred-grid.spacious .res-val-input {
      height: 38px;
      padding: 0 11px;
      font-size: 13px;
      border-radius: 8px;
    }
    .resource-row.spacious .btn-res-del,
    .acc-cred-grid.spacious .btn-res-del {
      width: 38px;
      height: 38px;
      border-radius: 8px;
    }
    .acc-cred-grid.spacious {
      grid-template-columns: 1fr 1fr 1fr 1fr 38px;
      gap: 10px;
    }

    /* ADMIN VISUAL CHARACTER/WEAPON PICKER & CUSTOM UPLOADER */
    .avp-preview-box {
      margin-top: 14px;
      padding: 14px 16px;
      border-radius: 12px;
      background: #0f172a;
      border: 1px solid rgba(99, 102, 241, 0.3);
      color: #f8fafc;
    }
    .avp-preview-head {
      font-size: 12px;
      font-weight: 700;
      color: #93c5fd;
      margin-bottom: 10px;
    }
    .avp-chip-group {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 8px;
    }
    .avp-chip-group:last-child {
      margin-bottom: 0;
    }
    .avp-group-lbl {
      font-size: 12px;
      font-weight: 700;
      color: #cbd5e1;
      white-space: nowrap;
      padding-top: 8px;
      min-width: 82px;
    }
    .avp-chips-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      flex: 1;
    }
    .avp-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 8px;
      border-radius: 10px;
      background: #1e293b;
      border: 1px solid rgba(148, 163, 184, 0.25);
    }
    .avp-chip.missing {
      border-color: rgba(245, 158, 11, 0.7);
      background: rgba(120, 53, 15, 0.35);
    }
    .avp-chip img {
      width: 36px;
      height: 36px;
      border-radius: 7px;
      object-fit: cover;
      background: #0b1120;
      flex-shrink: 0;
    }
    .avp-chip-info {
      display: flex;
      flex-direction: column;
      line-height: 1.25;
    }
    .avp-chip-info strong {
      font-size: 12.5px;
      color: #f8fafc;
    }
    .avp-chip-info small {
      font-size: 10.5px;
      font-weight: 700;
    }
    .avp-chip-info small.st-auto { color: #38bdf8; }
    .avp-chip-info small.st-custom { color: #4ade80; }
    .avp-chip-info small.st-warn { color: #fbbf24; }
    .avp-chip-upload,
    .avp-chip-remove {
      border: none;
      background: rgba(255, 255, 255, 0.1);
      color: #e2e8f0;
      width: 26px;
      height: 26px;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
    }
    .avp-chip-upload:hover { background: #2563eb; color: #ffffff; }
    .avp-chip-remove:hover { background: #dc2626; color: #ffffff; }

    .avp-picker-shell {
      margin-top: 14px;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      background: #f8fafc;
      overflow: hidden;
    }
    .avp-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 14px;
      background: #eef2ff;
      border-bottom: 1px solid #dbeafe;
    }
    .avp-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .avp-tab-btn {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .avp-tab-btn.active {
      background: #2563eb;
      border-color: #2563eb;
      color: #ffffff;
    }
    .avp-right-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .avp-custom-uploader {
      padding: 14px 16px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
    }
    .avp-cu-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      font-size: 13px;
      color: #0f172a;
    }
    .avp-cu-grid {
      display: grid;
      grid-template-columns: 180px 1fr 1.2fr;
      gap: 12px;
      align-items: start;
    }
    .avp-mini-dropzone {
      border: 2px dashed #94a3b8;
      border-radius: 10px;
      padding: 8px 12px;
      min-height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-size: 12.5px;
      font-weight: 600;
      color: #475569;
      background: #f8fafc;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .avp-mini-dropzone:hover,
    .avp-mini-dropzone.dragging {
      border-color: #2563eb;
      background: #eff6ff;
      color: #1d4ed8;
    }
    .avp-mini-preview {
      width: 34px;
      height: 34px;
      border-radius: 6px;
      object-fit: cover;
    }
    .avp-cu-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 12px;
    }
    .avp-picker-body {
      padding: 12px 14px;
    }
    .avp-search-row {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
    }
    .avp-search-input {
      flex: 1;
      height: 36px;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 13px;
      background: #ffffff;
    }
    .avp-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
      gap: 8px;
      max-height: 280px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .avp-load-more-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      font-size: 12px;
      color: var(--wg-ink-3);
    }
    .avp-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 6px 8px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      text-align: left;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .avp-card:hover {
      border-color: #3b82f6;
      background: #eff6ff;
      transform: translateY(-1px);
    }
    .avp-card.selected {
      border-color: #2563eb;
      background: #dbeafe;
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
    }
    .avp-card img {
      width: 40px;
      height: 40px;
      border-radius: 7px;
      object-fit: cover;
      background: #0f172a;
      flex-shrink: 0;
    }
    .avp-card.skin-card img {
      object-fit: contain;
      padding: 3px;
    }
    .avp-card-name {
      font-size: 12px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .avp-card-tick {
      position: absolute;
      top: 4px;
      right: 5px;
      width: 18px;
      height: 18px;
      border-radius: 999px;
      background: #2563eb;
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    @media (max-width: 900px) {
      .form-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .avp-cu-grid { grid-template-columns: 1fr; }
      .resource-row.spacious { grid-template-columns: 1fr 1fr; }
      .acc-cred-grid.spacious { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 600px) {
      .form-grid-3 { grid-template-columns: 1fr; }
      .form-field.span-2 { grid-column: auto; }
    }
    .res-key-select,
    .res-label-input,
    .res-val-input {
      height: 34px;
      padding: 0 8px;
      border: 1px solid var(--wg-border-input);
      border-radius: 6px;
      font-size: 12px;
      background: #ffffff;
      width: 100%;
    }
    .btn-res-del {
      width: 32px;
      height: 34px;
      border: 1px solid #fca5a5;
      background: #fee2e2;
      color: #dc2626;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .acc-cred-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr 1fr 32px;
      gap: 6px;
      align-items: center;
    }
    .acc-inv-card {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: 10px;
      padding: 12px;
      margin-bottom: 10px;
    }
    .acc-inv-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .acc-inv-secret {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 10px;
      font-family: monospace;
      font-size: 12px;
      color: var(--wg-ink);
      word-break: break-all;
    }
    .acc-cred-display {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 12px;
    }
    .cred-line {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .cred-k {
      color: var(--wg-ink-3);
      font-weight: 600;
      white-space: nowrap;
    }
    .cred-line code {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 1px 6px;
      font-size: 11.5px;
      color: var(--wg-ink);
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* USER ROLE CHECKBOXES & WALLET MODAL */
    .role-checkbox-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 2px;
    }
    .role-chk {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid var(--wg-border-input);
      background: #f8fafc;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .role-chk.checked {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .wallet-hero-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      padding: 14px 16px;
      background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%);
      border: 1px solid #bfdbfe;
      border-radius: 10px;
      margin-bottom: 14px;
    }
    .wh-lbl {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      font-weight: 600;
    }
    .wh-val {
      font-family: var(--wg-font-display);
      font-size: 22px;
      font-weight: 800;
      color: var(--wg-blue);
    }
    .wh-val.next {
      color: #16a34a;
    }
    .wh-val.neg {
      color: #dc2626;
    }
    .wh-preview {
      text-align: right;
    }
    .wallet-mode-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .wmode-btn {
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink-2);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .wmode-btn.active {
      background: #16a34a;
      border-color: #16a34a;
      color: #ffffff;
    }
    .wmode-btn.warn.active {
      background: #dc2626;
      border-color: #dc2626;
      color: #ffffff;
    }
    .wmode-btn.info.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .quick-amt-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .wallet-tx-section {
      border-top: 1px solid var(--wg-border);
      padding-top: 14px;
    }
    .wtx-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      font-size: 13px;
    }
    .wtx-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 1px solid var(--wg-border);
      border-radius: 8px;
      background: #f8fafc;
      margin-bottom: 6px;
    }
    .wtx-top {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 2px;
    }
    .wtx-date {
      font-size: 11px;
      color: var(--wg-ink-3);
    }
    .wtx-desc {
      font-size: 12px;
      color: var(--wg-ink-2);
    }
    .wtx-right {
      text-align: right;
      white-space: nowrap;
    }
    .wtx-amt {
      font-size: 13px;
      font-weight: 800;
    }
    .wtx-amt.credit { color: #16a34a; }
    .wtx-amt.debit { color: #dc2626; }
    .wtx-after {
      font-size: 11px;
      color: var(--wg-ink-3);
    }

    @media (max-width: 768px) {
      .settings-grid { grid-template-columns: 1fr; }
      .resource-row { grid-template-columns: 1fr; }
      .acc-cred-grid { grid-template-columns: 1fr; }
      .acc-cred-display { grid-template-columns: 1fr; }
    }
  `]
})
export class AdminComponent implements OnInit {
  activeTab: AdminTab = 'DASHBOARD';
  sidebarOpen = false;
  backendOnline = false;
  defaultCover = '/images/games/wuthering-waves.png';

  products: ProductResponse[] = [];
  games: GameResponse[] = [];
  categories: CategoryResponse[] = [];
  coupons: CouponResponse[] = [];
  orders: OrderResponse[] = [];
  users: AdminUserResponse[] = [];
  tickets: TicketResponse[] = [];
  ticketFilterStatus = 'ALL';
  stockMap: Record<number, StockResponse> = {};

  // Filter, Sort & Pagination (Products Table)
  productFilterKeyword = '';
  filterGameId?: number;
  productPage = 1;
  readonly productPageSize = 10;
  productSortCol: '' | 'sku' | 'name' | 'game' | 'category' | 'price' | 'stock' | 'status' = '';
  productSortDir: 'asc' | 'desc' = 'asc';
  prodColFilter = {
    sku: '',
    name: '',
    categoryId: undefined as number | undefined,
    priceRange: 'ALL' as 'ALL' | 'UNDER_200K' | '200K_1M' | 'OVER_1M',
    stock: 'ALL' as 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK',
    status: 'ALL' as 'ALL' | 'ACTIVE' | 'DRAFT' | 'HIDDEN'
  };

  // Shared Sort, Pagination & Column Filters (Games, Categories, Orders, Users, Stock)
  tableSort: Record<AdminTableKey, { col: string; dir: 'asc' | 'desc' }> = {
    games: { col: '', dir: 'asc' },
    categories: { col: '', dir: 'asc' },
    orders: { col: '', dir: 'asc' },
    users: { col: '', dir: 'asc' },
    stock: { col: '', dir: 'asc' }
  };
  tablePage: Record<AdminTableKey, number> = {
    games: 1,
    categories: 1,
    orders: 1,
    users: 1,
    stock: 1
  };
  gameColFilter = {
    id: '',
    name: '',
    publisher: '',
    slug: '',
    status: 'ALL' as 'ALL' | 'ACTIVE' | 'HIDDEN'
  };
  catColFilter = {
    id: '',
    name: '',
    slug: '',
    description: ''
  };
  orderColFilter = {
    orderCode: '',
    date: '',
    product: '',
    amountRange: 'ALL' as 'ALL' | 'UNDER_200K' | '200K_1M' | 'OVER_1M',
    note: ''
  };
  userColFilter = {
    id: '',
    fullName: '',
    email: '',
    phone: '',
    wallet: 'ALL' as 'ALL' | 'HAS_BALANCE' | 'ZERO',
    role: 'ALL' as 'ALL' | 'ADMIN' | 'STAFF' | 'CUSTOMER',
    status: 'ALL' as 'ALL' | 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION'
  };

  // User Create/Edit & Wallet Manager Modals
  showUserModal = false;
  editingUserId: number | null = null;
  savingUser = false;
  userForm = {
    fullName: '',
    email: '',
    phone: '',
    password: '',
    userStatus: 'ACTIVE' as 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION',
    roles: ['CUSTOMER'] as string[],
    initialBalance: 0
  };

  showWalletModal = false;
  selectedUserForWallet: AdminUserResponse | null = null;
  savingWallet = false;
  loadingWalletTxs = false;
  userWalletTxs: AdminWalletTransactionResponse[] = [];
  walletAdjustForm = {
    mode: 'ADD' as 'ADD' | 'SUBTRACT' | 'SET',
    amount: 0,
    note: ''
  };
  stockColFilter = {
    sku: '',
    name: '',
    gameId: undefined as number | undefined,
    available: 'ALL' as 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK',
    reserved: 'ALL' as 'ALL' | 'HAS_RESERVED' | 'NO_RESERVED',
    sold: 'ALL' as 'ALL' | 'HAS_SOLD' | 'NO_SOLD',
    status: 'ALL' as 'ALL' | 'OK' | 'LOW'
  };

  // Product Modal Form
  showProductModal = false;
  editingProductId: number | null = null;
  prodForm = {
    name: '',
    slug: '',
    sku: '',
    type: 'ACCOUNT' as 'ACCOUNT' | 'GAME_KEY' | 'ITEM_CODE',
    gameId: 1,
    categoryId: 1,
    price: 50000,
    salePrice: undefined as number | undefined,
    platform: 'PC',
    serverName: 'Asia',
    status: 'ACTIVE' as 'DRAFT' | 'ACTIVE' | 'HIDDEN',
    description: ''
  };
  prodResources: ProductResourceItem[] = [];
  prodInitialAccountsText = '';
  prodInitialAccounts: {
    accountUsername: string;
    accountPassword: string;
    accountEmail: string;
    accountEmailPassword: string;
  }[] = [];

  // Game Modal Form
  showGameModal = false;
  editingGameId: number | null = null;
  newGameName = '';
  newGameSlug = '';
  newGamePublisher = '';
  newGameCover = '';
  newGameDesc = '';
  newGameStatus: 'ACTIVE' | 'HIDDEN' = 'ACTIVE';
  isDraggingImage = false;
  uploadingGameImage = false;

  // Inventory Modal Form (Account / Key Manager)
  showInventoryModal = false;
  selectedProductForInventory: ProductResponse | null = null;
  loadingInventory = false;
  productAccounts: InventoryResponse[] = [];
  editingInventoryId: number | null = null;
  editInvForm = {
    accountUsername: '',
    accountPassword: '',
    accountEmail: '',
    accountEmailPassword: '',
    secretPayload: '',
    displayNote: '',
    inventoryStatus: 'AVAILABLE' as 'AVAILABLE' | 'DISABLED'
  };
  invForm = {
    inventoryCode: '',
    accountUsername: '',
    accountPassword: '',
    accountEmail: '',
    accountEmailPassword: '',
    secretPayload: '',
    displayNote: ''
  };

  // Order Filter & Secrets Modal
  orderFilterKeyword = '';
  orderFilterStatus = 'ALL';
  showSecretsModal = false;
  selectedOrderForSecrets: OrderResponse | null = null;
  sendingEmailOrderId: number | null = null;

  // Category Modal Form
  showCategoryModal = false;
  editingCategoryId: number | null = null;
  catForm = {
    name: '',
    slug: '',
    description: '',
    status: 'ACTIVE' as 'ACTIVE' | 'HIDDEN'
  };

  // Coupon Modal Form
  showCouponModal = false;
  editingCouponId: number | null = null;
  couponForm = {
    couponCode: '',
    description: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FIXED',
    discountValue: 10,
    minimumOrderValue: 0,
    maximumDiscount: undefined as number | undefined,
    usageLimit: undefined as number | undefined,
    perUserLimit: 1,
    startsAt: '',
    expiresAt: '',
    couponStatus: 'ACTIVE' as 'ACTIVE' | 'INACTIVE' | 'EXPIRED'
  };

  // Settings
  private readonly SETTINGS_KEY = 'wg_gamehub_admin_settings';
  settings = {
    shopName: 'WibuGem · GameHub',
    shopSlogan: 'Shop Reroll & Tài Khoản Game Uy Tín Số 1',
    supportUrl: 'https://m.me/wibugem',
    contactEmail: 'support@wibugem.com'
  };

  private defaultSettings() {
    return {
      shopName: 'WibuGem · GameHub',
      shopSlogan: 'Shop Reroll & Tài Khoản Game Uy Tín Số 1',
      supportUrl: 'https://m.me/wibugem',
      contactEmail: 'support@wibugem.com'
    };
  }

  private loadSettings() {
    try {
      const raw = localStorage.getItem('wg_gamehub_admin_settings');
      return raw ? { ...this.defaultSettings(), ...JSON.parse(raw) } : this.defaultSettings();
    } catch {
      return this.defaultSettings();
    }
  }

  saveSettings(): void {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(this.settings));
    this.toast.success('✅ Đã lưu cài đặt hệ thống!');
  }

  resetSettings(): void {
    this.settings = this.defaultSettings();
    localStorage.removeItem(this.SETTINGS_KEY);
    this.toast.info('Đã khôi phục cài đặt mặc định.');
  }

  constructor(
    public authService: AuthApiService,
    private productService: ProductApiService,
    private gameService: GameApiService,
    private catService: CategoryApiService,
    private couponService: CouponApiService,
    private ticketService: TicketApiService,
    private orderService: OrderService,
    private visualAssetService: VisualAssetApiService,
    private toast: ToastService,
    private router: Router
  ) {}

  // Admin Visual Character/Weapon Picker + Custom Image Uploader State
  adminPickerTab: 'character' | 'weapon' = 'character';
  adminPickerSearch = '';
  adminPickerLimit = 60;
  adminPickerLoading = false;
  showAdminVisualPicker = true;
  adminCharSuggestions: FacetVisualInfo[] = [];
  adminWeaponSuggestions: FacetVisualInfo[] = [];
  showCustomVisualForm = false;
  customVisualKind: 'CHARACTER' | 'WEAPON' = 'CHARACTER';
  customVisualName = '';
  customVisualImageUrl = '';
  uploadingCustomVisual = false;
  isDraggingCustomVisual = false;

  ngOnInit(): void {
    this.refreshAllData();
    this.visualAssetService.loadAllCustomAssets().subscribe();
    this.settings = this.loadSettings();
    this.gameService.checkHealth().pipe(catchError(() => of(null))).subscribe(res => {
      this.backendOnline = res?.data?.status === 'UP';
    });
  }

  refreshAllData(): void {
    this.productService.getAdminProducts(undefined, undefined, undefined, undefined, 0, 50)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data?.content) {
          const firstPage = res.data.content;
          const totalPages = res.data.totalPages || 1;
          if (totalPages > 1) {
            const extraCalls = [];
            for (let p = 1; p < totalPages; p++) {
              extraCalls.push(
                this.productService.getAdminProducts(undefined, undefined, undefined, undefined, p, 50)
                  .pipe(catchError(() => of(null)))
              );
            }
            forkJoin(extraCalls).subscribe(morePages => {
              const all = [...firstPage];
              morePages.forEach(mp => {
                if (mp?.data?.content) {
                  all.push(...mp.data.content);
                }
              });
              this.products = all;
              this.loadAllProductStocks();
            });
          } else {
            this.products = firstPage;
            this.loadAllProductStocks();
          }
        }
      });

    this.gameService.getAdminGames(undefined, undefined, 0, 50)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data?.content) {
          this.games = res.data.content;
        }
      });

    this.catService.getAdminCategories()
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data) {
          this.categories = res.data;
        }
      });

    this.couponService.getAdminCoupons()
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data) {
          this.coupons = res.data;
        }
      });

    this.orderService.getAdminOrders(undefined, 0, 50)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data?.content) {
          this.orders = res.data.content;
        }
      });

    this.authService.getAdminUsers(undefined, undefined, 0, 50)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data?.content) {
          this.users = res.data.content;
        }
      });

    this.ticketService.getAdminTickets(undefined, 0, 50)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.data?.content) {
          this.tickets = res.data.content;
        }
      });
  }

  private loadAllProductStocks(): void {
    if (this.products.length === 0) return;
    const reqs = this.products.map(p =>
      this.productService.getProductStock(p.id).pipe(catchError(() => of(null)))
    );
    forkJoin(reqs).subscribe(results => {
      const nextMap: Record<number, StockResponse> = {};
      results.forEach(res => {
        if (res?.success && res.data) {
          nextMap[res.data.productId] = res.data;
        }
      });
      this.stockMap = nextMap;
    });
  }

  getAvailableStock(productId: number): number {
    return this.stockMap[productId]?.availableStock ?? 0;
  }

  getReservedStock(productId: number): number {
    return this.stockMap[productId]?.reservedStock ?? 0;
  }

  getSoldStock(productId: number): number {
    return this.stockMap[productId]?.soldStock ?? 0;
  }

  getTabTitle(): string {
    switch (this.activeTab) {
      case 'DASHBOARD': return 'Tổng quan hệ thống';
      case 'PRODUCTS': return 'Quản lý kho sản phẩm';
      case 'GAMES': return 'Danh mục Game';
      case 'CATEGORIES': return 'Loại sản phẩm';
      case 'COUPONS': return 'Mã giảm giá (Coupon)';
      case 'ORDERS': return 'Đơn hàng & Giao dịch';
      case 'USERS': return 'Người dùng & Phân quyền';
      case 'STOCK': return 'Kiểm kê tồn kho';
      case 'TICKETS': return 'Phiếu hỗ trợ khách hàng';
      case 'SETTINGS': return 'Cài đặt hệ thống';
    }
  }

  calculateTotalRevenue(): number {
    return this.orders.reduce((sum, o) => sum + o.totalAmount, 0);
  }

  calculateTotalStock(): number {
    return this.products.reduce((sum, p) => sum + this.getAvailableStock(p.id), 0);
  }

  getGameStock(gameId: number): number {
    return this.products
      .filter(p => p.game && p.game.id === gameId)
      .reduce((sum, p) => sum + this.getAvailableStock(p.id), 0);
  }

  getGameStockPercent(gameId: number): number {
    const total = this.calculateTotalStock();
    if (total === 0) return 0;
    const stock = this.getGameStock(gameId);
    return Math.min(100, Math.round((stock / total) * 100));
  }

  getLowStockProducts(): ProductResponse[] {
    return this.products.filter(p => this.getAvailableStock(p.id) <= 5);
  }

  toggleTableSort(key: AdminTableKey, col: string): void {
    const cur = this.tableSort[key];
    if (cur.col === col) {
      cur.dir = cur.dir === 'asc' ? 'desc' : 'asc';
    } else {
      cur.col = col;
      cur.dir = 'asc';
    }
    this.tablePage[key] = 1;
  }

  getTableSortIcon(key: AdminTableKey, col: string): string {
    const cur = this.tableSort[key];
    if (cur.col !== col) return '⇅';
    return cur.dir === 'asc' ? '▲' : '▼';
  }

  getTableAriaSort(key: AdminTableKey, col: string): string {
    const cur = this.tableSort[key];
    if (cur.col !== col) return 'none';
    return cur.dir === 'asc' ? 'ascending' : 'descending';
  }

  getTableTotalPages(total: number): number {
    return Math.max(1, Math.ceil(total / this.productPageSize));
  }

  getSafeTablePage(key: AdminTableKey, total: number): number {
    return Math.min(Math.max(1, this.tablePage[key]), this.getTableTotalPages(total));
  }

  setTablePage(key: AdminTableKey, page: number, total: number): void {
    this.tablePage[key] = Math.min(Math.max(1, page), this.getTableTotalPages(total));
  }

  getTablePageNumbers(total: number): number[] {
    return Array.from({ length: this.getTableTotalPages(total) }, (_, i) => i + 1);
  }

  paginateList<T>(items: T[], key: AdminTableKey): T[] {
    const page = this.getSafeTablePage(key, items.length);
    const start = (page - 1) * this.productPageSize;
    return items.slice(start, start + this.productPageSize);
  }

  getTableStart(key: AdminTableKey, total: number): number {
    if (total === 0) return 0;
    return (this.getSafeTablePage(key, total) - 1) * this.productPageSize + 1;
  }

  getTableEnd(key: AdminTableKey, total: number): number {
    return Math.min(this.getSafeTablePage(key, total) * this.productPageSize, total);
  }

  private formatDateForFilter(iso?: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.toLowerCase();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${iso}`.toLowerCase();
  }

  getFilteredGames(): GameResponse[] {
    let result = [...this.games];
    if (this.gameColFilter.id.trim()) {
      const kw = this.gameColFilter.id.trim();
      result = result.filter(g => String(g.id).includes(kw));
    }
    if (this.gameColFilter.name.trim()) {
      const kw = this.gameColFilter.name.toLowerCase().trim();
      result = result.filter(g => g.name.toLowerCase().includes(kw));
    }
    if (this.gameColFilter.publisher.trim()) {
      const kw = this.gameColFilter.publisher.toLowerCase().trim();
      result = result.filter(g => (g.publisher || '').toLowerCase().includes(kw));
    }
    if (this.gameColFilter.slug.trim()) {
      const kw = this.gameColFilter.slug.toLowerCase().trim();
      result = result.filter(g => (g.slug || '').toLowerCase().includes(kw));
    }
    if (this.gameColFilter.status !== 'ALL') {
      result = result.filter(g => g.status === this.gameColFilter.status);
    }
    const { col, dir } = this.tableSort.games;
    if (col) {
      const sign = dir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        switch (col) {
          case 'id': cmp = a.id - b.id; break;
          case 'name': cmp = a.name.localeCompare(b.name, 'vi'); break;
          case 'publisher': cmp = (a.publisher || '').localeCompare(b.publisher || '', 'vi'); break;
          case 'slug': cmp = (a.slug || '').localeCompare(b.slug || '', 'vi'); break;
          case 'status': cmp = (a.status || '').localeCompare(b.status || '', 'vi'); break;
        }
        return cmp * sign;
      });
    }
    return result;
  }

  hasGameColFilters(): boolean {
    return !!(
      this.gameColFilter.id.trim() ||
      this.gameColFilter.name.trim() ||
      this.gameColFilter.publisher.trim() ||
      this.gameColFilter.slug.trim() ||
      this.gameColFilter.status !== 'ALL' ||
      this.tableSort.games.col
    );
  }

  resetGameColFilters(): void {
    this.gameColFilter = { id: '', name: '', publisher: '', slug: '', status: 'ALL' };
    this.tableSort.games = { col: '', dir: 'asc' };
    this.tablePage.games = 1;
  }

  getFilteredCategories(): CategoryResponse[] {
    let result = [...this.categories];
    if (this.catColFilter.id.trim()) {
      const kw = this.catColFilter.id.trim();
      result = result.filter(c => String(c.id).includes(kw));
    }
    if (this.catColFilter.name.trim()) {
      const kw = this.catColFilter.name.toLowerCase().trim();
      result = result.filter(c => c.name.toLowerCase().includes(kw));
    }
    if (this.catColFilter.slug.trim()) {
      const kw = this.catColFilter.slug.toLowerCase().trim();
      result = result.filter(c => (c.slug || '').toLowerCase().includes(kw));
    }
    if (this.catColFilter.description.trim()) {
      const kw = this.catColFilter.description.toLowerCase().trim();
      result = result.filter(c => (c.description || '').toLowerCase().includes(kw));
    }
    const { col, dir } = this.tableSort.categories;
    if (col) {
      const sign = dir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        switch (col) {
          case 'id': cmp = a.id - b.id; break;
          case 'name': cmp = a.name.localeCompare(b.name, 'vi'); break;
          case 'slug': cmp = (a.slug || '').localeCompare(b.slug || '', 'vi'); break;
          case 'description': cmp = (a.description || '').localeCompare(b.description || '', 'vi'); break;
        }
        return cmp * sign;
      });
    }
    return result;
  }

  hasCategoryColFilters(): boolean {
    return !!(
      this.catColFilter.id.trim() ||
      this.catColFilter.name.trim() ||
      this.catColFilter.slug.trim() ||
      this.catColFilter.description.trim() ||
      this.tableSort.categories.col
    );
  }

  resetCategoryColFilters(): void {
    this.catColFilter = { id: '', name: '', slug: '', description: '' };
    this.tableSort.categories = { col: '', dir: 'asc' };
    this.tablePage.categories = 1;
  }

  getFilteredOrders(): OrderResponse[] {
    let result = [...this.orders];
    if (this.orderFilterStatus !== 'ALL') {
      result = result.filter(o => o.orderStatus === this.orderFilterStatus);
    }
    if (this.orderFilterKeyword.trim()) {
      const kw = this.orderFilterKeyword.toLowerCase().trim();
      result = result.filter(o =>
        o.orderCode.toLowerCase().includes(kw) ||
        o.items.some(it => it.productName.toLowerCase().includes(kw))
      );
    }
    if (this.orderColFilter.orderCode.trim()) {
      const kw = this.orderColFilter.orderCode.toLowerCase().trim();
      result = result.filter(o => o.orderCode.toLowerCase().includes(kw));
    }
    if (this.orderColFilter.date.trim()) {
      const kw = this.orderColFilter.date.toLowerCase().trim();
      result = result.filter(o => this.formatDateForFilter(o.createdAt).includes(kw));
    }
    if (this.orderColFilter.product.trim()) {
      const kw = this.orderColFilter.product.toLowerCase().trim();
      result = result.filter(o => o.items.some(it => it.productName.toLowerCase().includes(kw)));
    }
    if (this.orderColFilter.amountRange !== 'ALL') {
      result = result.filter(o => {
        if (this.orderColFilter.amountRange === 'UNDER_200K') return o.totalAmount < 200000;
        if (this.orderColFilter.amountRange === '200K_1M') return o.totalAmount >= 200000 && o.totalAmount <= 1000000;
        return o.totalAmount > 1000000;
      });
    }
    if (this.orderColFilter.note.trim()) {
      const kw = this.orderColFilter.note.toLowerCase().trim();
      result = result.filter(o => (o.customerNote || '').toLowerCase().includes(kw));
    }
    const { col, dir } = this.tableSort.orders;
    if (col) {
      const sign = dir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        switch (col) {
          case 'orderCode': cmp = a.orderCode.localeCompare(b.orderCode, 'vi'); break;
          case 'createdAt': cmp = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(); break;
          case 'items': {
            const aName = a.items.map(i => i.productName).join(', ');
            const bName = b.items.map(i => i.productName).join(', ');
            cmp = aName.localeCompare(bName, 'vi');
            break;
          }
          case 'totalAmount': cmp = a.totalAmount - b.totalAmount; break;
          case 'customerNote': cmp = (a.customerNote || '').localeCompare(b.customerNote || '', 'vi'); break;
          case 'orderStatus': cmp = a.orderStatus.localeCompare(b.orderStatus, 'vi'); break;
        }
        return cmp * sign;
      });
    }
    return result;
  }

  hasOrderColFilters(): boolean {
    return !!(
      this.orderFilterKeyword.trim() ||
      this.orderFilterStatus !== 'ALL' ||
      this.orderColFilter.orderCode.trim() ||
      this.orderColFilter.date.trim() ||
      this.orderColFilter.product.trim() ||
      this.orderColFilter.amountRange !== 'ALL' ||
      this.orderColFilter.note.trim() ||
      this.tableSort.orders.col
    );
  }

  resetOrderColFilters(): void {
    this.orderFilterKeyword = '';
    this.orderFilterStatus = 'ALL';
    this.orderColFilter = { orderCode: '', date: '', product: '', amountRange: 'ALL', note: '' };
    this.tableSort.orders = { col: '', dir: 'asc' };
    this.tablePage.orders = 1;
  }

  getFilteredUsers(): AdminUserResponse[] {
    let result = [...this.users];
    if (this.userColFilter.id.trim()) {
      const kw = this.userColFilter.id.trim();
      result = result.filter(u => String(u.userId).includes(kw));
    }
    if (this.userColFilter.fullName.trim()) {
      const kw = this.userColFilter.fullName.toLowerCase().trim();
      result = result.filter(u => (u.fullName || '').toLowerCase().includes(kw));
    }
    if (this.userColFilter.email.trim()) {
      const kw = this.userColFilter.email.toLowerCase().trim();
      result = result.filter(u => (u.email || '').toLowerCase().includes(kw));
    }
    if (this.userColFilter.phone.trim()) {
      const kw = this.userColFilter.phone.toLowerCase().trim();
      result = result.filter(u => (u.phone || '').toLowerCase().includes(kw));
    }
    if (this.userColFilter.wallet !== 'ALL') {
      result = result.filter(u => {
        const bal = u.walletBalance || 0;
        return this.userColFilter.wallet === 'HAS_BALANCE' ? bal > 0 : bal <= 0;
      });
    }
    if (this.userColFilter.role !== 'ALL') {
      result = result.filter(u => u.roles.includes(this.userColFilter.role));
    }
    if (this.userColFilter.status !== 'ALL') {
      result = result.filter(u => u.userStatus === this.userColFilter.status);
    }
    const { col, dir } = this.tableSort.users;
    if (col) {
      const sign = dir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        switch (col) {
          case 'userId': cmp = a.userId - b.userId; break;
          case 'fullName': cmp = (a.fullName || '').localeCompare(b.fullName || '', 'vi'); break;
          case 'email': cmp = (a.email || '').localeCompare(b.email || '', 'vi'); break;
          case 'phone': cmp = (a.phone || '').localeCompare(b.phone || '', 'vi'); break;
          case 'walletBalance': cmp = (a.walletBalance || 0) - (b.walletBalance || 0); break;
          case 'roles': cmp = a.roles.join(',').localeCompare(b.roles.join(','), 'vi'); break;
          case 'userStatus': cmp = (a.userStatus || '').localeCompare(b.userStatus || '', 'vi'); break;
        }
        return cmp * sign;
      });
    }
    return result;
  }

  hasUserColFilters(): boolean {
    return !!(
      this.userColFilter.id.trim() ||
      this.userColFilter.fullName.trim() ||
      this.userColFilter.email.trim() ||
      this.userColFilter.phone.trim() ||
      this.userColFilter.wallet !== 'ALL' ||
      this.userColFilter.role !== 'ALL' ||
      this.userColFilter.status !== 'ALL' ||
      this.tableSort.users.col
    );
  }

  resetUserColFilters(): void {
    this.userColFilter = { id: '', fullName: '', email: '', phone: '', wallet: 'ALL', role: 'ALL', status: 'ALL' };
    this.tableSort.users = { col: '', dir: 'asc' };
    this.tablePage.users = 1;
  }

  getFilteredStockProducts(): ProductResponse[] {
    let result = [...this.products];
    if (this.stockColFilter.sku.trim()) {
      const kw = this.stockColFilter.sku.toLowerCase().trim();
      result = result.filter(p => p.sku.toLowerCase().includes(kw));
    }
    if (this.stockColFilter.name.trim()) {
      const kw = this.stockColFilter.name.toLowerCase().trim();
      result = result.filter(p => p.name.toLowerCase().includes(kw));
    }
    if (this.stockColFilter.gameId) {
      result = result.filter(p => p.game && p.game.id === this.stockColFilter.gameId);
    }
    if (this.stockColFilter.available !== 'ALL') {
      result = result.filter(p => {
        const s = this.getAvailableStock(p.id);
        if (this.stockColFilter.available === 'IN_STOCK') return s > 0;
        if (this.stockColFilter.available === 'LOW_STOCK') return s <= 5;
        return s === 0;
      });
    }
    if (this.stockColFilter.reserved !== 'ALL') {
      result = result.filter(p => {
        const r = this.getReservedStock(p.id);
        return this.stockColFilter.reserved === 'HAS_RESERVED' ? r > 0 : r === 0;
      });
    }
    if (this.stockColFilter.sold !== 'ALL') {
      result = result.filter(p => {
        const s = this.getSoldStock(p.id);
        return this.stockColFilter.sold === 'HAS_SOLD' ? s > 0 : s === 0;
      });
    }
    if (this.stockColFilter.status !== 'ALL') {
      result = result.filter(p => {
        const ok = this.getAvailableStock(p.id) > 5;
        return this.stockColFilter.status === 'OK' ? ok : !ok;
      });
    }
    const { col, dir } = this.tableSort.stock;
    if (col) {
      const sign = dir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        switch (col) {
          case 'sku': cmp = a.sku.localeCompare(b.sku, 'vi'); break;
          case 'name': cmp = a.name.localeCompare(b.name, 'vi'); break;
          case 'game': cmp = (a.game?.name || '').localeCompare(b.game?.name || '', 'vi'); break;
          case 'available': cmp = this.getAvailableStock(a.id) - this.getAvailableStock(b.id); break;
          case 'reserved': cmp = this.getReservedStock(a.id) - this.getReservedStock(b.id); break;
          case 'sold': cmp = this.getSoldStock(a.id) - this.getSoldStock(b.id); break;
          case 'status': cmp = (this.getAvailableStock(a.id) > 5 ? 1 : 0) - (this.getAvailableStock(b.id) > 5 ? 1 : 0); break;
        }
        return cmp * sign;
      });
    }
    return result;
  }

  hasStockColFilters(): boolean {
    return !!(
      this.stockColFilter.sku.trim() ||
      this.stockColFilter.name.trim() ||
      this.stockColFilter.gameId ||
      this.stockColFilter.available !== 'ALL' ||
      this.stockColFilter.reserved !== 'ALL' ||
      this.stockColFilter.sold !== 'ALL' ||
      this.stockColFilter.status !== 'ALL' ||
      this.tableSort.stock.col
    );
  }

  resetStockColFilters(): void {
    this.stockColFilter = {
      sku: '',
      name: '',
      gameId: undefined,
      available: 'ALL',
      reserved: 'ALL',
      sold: 'ALL',
      status: 'ALL'
    };
    this.tableSort.stock = { col: '', dir: 'asc' };
    this.tablePage.stock = 1;
  }

  toggleProductSort(col: 'sku' | 'name' | 'game' | 'category' | 'price' | 'stock' | 'status'): void {
    if (this.productSortCol === col) {
      this.productSortDir = this.productSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.productSortCol = col;
      this.productSortDir = 'asc';
    }
    this.productPage = 1;
  }

  getProductSortIcon(col: 'sku' | 'name' | 'game' | 'category' | 'price' | 'stock' | 'status'): string {
    if (this.productSortCol !== col) return '⇅';
    return this.productSortDir === 'asc' ? '▲' : '▼';
  }

  getProductAriaSort(col: 'sku' | 'name' | 'game' | 'category' | 'price' | 'stock' | 'status'): string {
    if (this.productSortCol !== col) return 'none';
    return this.productSortDir === 'asc' ? 'ascending' : 'descending';
  }

  hasProductColFilters(): boolean {
    return !!(
      this.productFilterKeyword.trim() ||
      this.filterGameId ||
      this.prodColFilter.sku.trim() ||
      this.prodColFilter.name.trim() ||
      this.prodColFilter.categoryId ||
      this.prodColFilter.priceRange !== 'ALL' ||
      this.prodColFilter.stock !== 'ALL' ||
      this.prodColFilter.status !== 'ALL' ||
      this.productSortCol
    );
  }

  resetProductColFilters(): void {
    this.productFilterKeyword = '';
    this.filterGameId = undefined;
    this.productPage = 1;
    this.productSortCol = '';
    this.productSortDir = 'asc';
    this.prodColFilter = {
      sku: '',
      name: '',
      categoryId: undefined,
      priceRange: 'ALL',
      stock: 'ALL',
      status: 'ALL'
    };
  }

  getProductTotalPages(): number {
    return Math.max(1, Math.ceil(this.getFilteredProducts().length / this.productPageSize));
  }

  getSafeProductPage(): number {
    return Math.min(Math.max(1, this.productPage), this.getProductTotalPages());
  }

  setProductPage(page: number): void {
    this.productPage = Math.min(Math.max(1, page), this.getProductTotalPages());
  }

  getProductPageNumbers(): number[] {
    return Array.from({ length: this.getProductTotalPages() }, (_, i) => i + 1);
  }

  getPaginatedProducts(): ProductResponse[] {
    const filtered = this.getFilteredProducts();
    const page = this.getSafeProductPage();
    const start = (page - 1) * this.productPageSize;
    return filtered.slice(start, start + this.productPageSize);
  }

  getProductPageStart(): number {
    const total = this.getFilteredProducts().length;
    if (total === 0) return 0;
    return (this.getSafeProductPage() - 1) * this.productPageSize + 1;
  }

  getProductPageEnd(): number {
    const total = this.getFilteredProducts().length;
    return Math.min(this.getSafeProductPage() * this.productPageSize, total);
  }

  getFilteredProducts(): ProductResponse[] {
    let result = [...this.products];

    if (this.filterGameId) {
      result = result.filter(p => p.game && p.game.id === this.filterGameId);
    }
    if (this.productFilterKeyword.trim()) {
      const kw = this.productFilterKeyword.toLowerCase().trim();
      result = result.filter(p =>
        p.name.toLowerCase().includes(kw) ||
        p.sku.toLowerCase().includes(kw) ||
        p.game.name.toLowerCase().includes(kw)
      );
    }
    if (this.prodColFilter.sku.trim()) {
      const skuKw = this.prodColFilter.sku.toLowerCase().trim();
      result = result.filter(p => p.sku.toLowerCase().includes(skuKw));
    }
    if (this.prodColFilter.name.trim()) {
      const nameKw = this.prodColFilter.name.toLowerCase().trim();
      result = result.filter(p =>
        p.name.toLowerCase().includes(nameKw) ||
        (p.serverName || '').toLowerCase().includes(nameKw) ||
        (p.region || '').toLowerCase().includes(nameKw)
      );
    }
    if (this.prodColFilter.categoryId) {
      result = result.filter(p => p.category && p.category.id === this.prodColFilter.categoryId);
    }
    if (this.prodColFilter.priceRange !== 'ALL') {
      result = result.filter(p => {
        const eff = p.salePrice || p.price;
        if (this.prodColFilter.priceRange === 'UNDER_200K') return eff < 200000;
        if (this.prodColFilter.priceRange === '200K_1M') return eff >= 200000 && eff <= 1000000;
        return eff > 1000000;
      });
    }
    if (this.prodColFilter.stock !== 'ALL') {
      result = result.filter(p => {
        const s = this.getAvailableStock(p.id);
        if (this.prodColFilter.stock === 'IN_STOCK') return s > 0;
        if (this.prodColFilter.stock === 'LOW_STOCK') return s <= 5;
        return s === 0;
      });
    }
    if (this.prodColFilter.status !== 'ALL') {
      result = result.filter(p => p.status === this.prodColFilter.status);
    }

    if (this.productSortCol) {
      const dir = this.productSortDir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        switch (this.productSortCol) {
          case 'sku':
            cmp = a.sku.localeCompare(b.sku, 'vi');
            break;
          case 'name':
            cmp = a.name.localeCompare(b.name, 'vi');
            break;
          case 'game':
            cmp = (a.game?.name || '').localeCompare(b.game?.name || '', 'vi');
            break;
          case 'category':
            cmp = (a.category?.name || '').localeCompare(b.category?.name || '', 'vi');
            break;
          case 'price':
            cmp = (a.salePrice || a.price) - (b.salePrice || b.price);
            break;
          case 'stock':
            cmp = this.getAvailableStock(a.id) - this.getAvailableStock(b.id);
            break;
          case 'status':
            cmp = a.status.localeCompare(b.status, 'vi');
            break;
        }
        return cmp * dir;
      });
    }

    return result;
  }

  private toSlug(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  }

  openProductCreateModal(): void {
    this.editingProductId = null;
    this.prodForm = {
      name: '',
      slug: '',
      sku: `ACC-${Date.now().toString().slice(-5)}`,
      type: 'ACCOUNT',
      gameId: this.games[0]?.id || 1,
      categoryId: this.categories[0]?.id || 1,
      price: 50000,
      salePrice: undefined,
      platform: 'PC',
      serverName: 'Asia',
      status: 'ACTIVE',
      description: ''
    };
    this.prodResources = [];
    this.prodInitialAccounts = [];
    this.prodInitialAccountsText = '';
    this.adminPickerTab = this.isSelectedProductGameHideCharacters() ? 'weapon' : 'character';
    this.adminPickerSearch = '';
    this.adminPickerLimit = 60;
    this.showCustomVisualForm = false;
    this.showProductModal = true;
    this.loadAdminVisualSuggestions();
  }

  editProduct(p: ProductResponse): void {
    this.editingProductId = p.id;
    this.prodForm = {
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      type: p.type,
      gameId: p.game.id,
      categoryId: p.category.id,
      price: p.price,
      salePrice: p.salePrice,
      platform: p.platform || 'PC',
      serverName: p.serverName || 'Asia',
      status: p.status,
      description: p.description || ''
    };
    this.prodResources = (p.resources || []).map(r => ({
      key: r.key,
      label: r.label,
      value: r.value,
      numericValue: r.numericValue,
      sortOrder: r.sortOrder
    }));
    this.prodInitialAccounts = [];
    this.prodInitialAccountsText = '';
    this.adminPickerTab = this.isSelectedProductGameHideCharacters() ? 'weapon' : 'character';
    this.adminPickerSearch = '';
    this.adminPickerLimit = 60;
    this.showCustomVisualForm = false;
    this.showProductModal = true;
    this.loadAdminVisualSuggestions();
  }

  getSelectedProductGameSlug(): string {
    return this.games.find(g => g.id === this.prodForm.gameId)?.slug || '';
  }

  isSelectedProductGameHideWeapons(): boolean {
    return !!getGameFilterMeta(this.getSelectedProductGameSlug()).hideWeapons;
  }

  isSelectedProductGameHideCharacters(): boolean {
    return !!getGameFilterMeta(this.getSelectedProductGameSlug()).hideCharacters;
  }

  onProductGameChange(): void {
    if (this.isSelectedProductGameHideCharacters()) {
      this.adminPickerTab = 'weapon';
    } else if (this.isSelectedProductGameHideWeapons()) {
      this.adminPickerTab = 'character';
    }
    this.adminPickerSearch = '';
    this.adminPickerLimit = 60;
    this.loadAdminVisualSuggestions();
  }

  loadAdminVisualSuggestions(): void {
    const targetGameId = this.prodForm.gameId;
    const slug = this.getSelectedProductGameSlug();
    if (!targetGameId || !slug) {
      this.adminCharSuggestions = [];
      this.adminWeaponSuggestions = [];
      return;
    }
    this.adminPickerLoading = true;

    const dbFacetsPromise = new Promise<{ characters: string[]; weapons: string[] }>(resolve => {
      this.productService.getResourceFacets(targetGameId)
        .pipe(catchError(() => of(null)))
        .subscribe(res => resolve({
          characters: res?.data?.characters || [],
          weapons: res?.data?.weapons || []
        }));
    });

    const mergeWithDbFirst = (
      dbNames: string[],
      catalogItems: FacetVisualInfo[],
      kind: 'character' | 'weapon'
    ): FacetVisualInfo[] => {
      const seen = new Set<string>();
      const merged: FacetVisualInfo[] = [];

      // 1. Nhân vật / Vũ khí đã có trong Database của game này (ưu tiên lên đầu)
      for (const rawName of dbNames) {
        const name = (rawName || '').trim();
        const k = normalizeVisualKey(name);
        if (!name || !k || seen.has(k)) continue;
        seen.add(k);
        merged.push(resolveFacetVisual(name, kind, slug));
      }

      // 2. Bổ sung từ kho ảnh tùy chỉnh DB + CDN chuẩn + Live API của game
      for (const item of catalogItems) {
        const k = normalizeVisualKey(item.name);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        merged.push(item);
      }
      return merged;
    };

    Promise.all([
      dbFacetsPromise,
      loadCatalogSuggestionsForGame(slug, 'character'),
      loadCatalogSuggestionsForGame(slug, 'weapon')
    ]).then(([dbFacets, catalogChars, catalogWeapons]) => {
      if (this.prodForm.gameId !== targetGameId) return;
      const hideWeapons = this.isSelectedProductGameHideWeapons();
      const hideChars = this.isSelectedProductGameHideCharacters();
      this.adminCharSuggestions = hideChars
        ? []
        : mergeWithDbFirst(dbFacets.characters, catalogChars, 'character');
      this.adminWeaponSuggestions = hideWeapons
        ? []
        : mergeWithDbFirst(dbFacets.weapons, catalogWeapons, 'weapon');
      this.adminPickerLoading = false;
    }).catch(() => {
      if (this.prodForm.gameId !== targetGameId) return;
      this.adminPickerLoading = false;
    });
  }

  private getAdminFilteredSuggestionList(kind: 'character' | 'weapon'): FacetVisualInfo[] {
    const list = kind === 'character' ? this.adminCharSuggestions : this.adminWeaponSuggestions;
    const kw = this.adminPickerSearch.trim().toLowerCase();
    if (!kw) return list;
    return list.filter(i => i.name.toLowerCase().includes(kw));
  }

  getAdminFilteredSuggestionCount(kind: 'character' | 'weapon'): number {
    return this.getAdminFilteredSuggestionList(kind).length;
  }

  getAdminSuggestions(kind: 'character' | 'weapon'): FacetVisualInfo[] {
    const filtered = this.getAdminFilteredSuggestionList(kind);
    return filtered.slice(0, this.adminPickerLimit);
  }

  getProductResourceTokens(kind: 'character' | 'weapon'): FacetVisualInfo[] {
    const targetKey = kind === 'character' ? 'characters' : 'weapons';
    const slug = this.getSelectedProductGameSlug();
    const seen = new Set<string>();
    const out: FacetVisualInfo[] = [];
    for (const r of this.prodResources) {
      if (r.key !== targetKey || !r.value) continue;
      const parts = r.value.split(/[,;|]/).map(s => s.trim()).filter(Boolean);
      for (const token of parts) {
        const k = token.toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(resolveFacetVisual(token, kind, slug));
      }
    }
    return out;
  }

  isTokenInProductResource(kind: 'character' | 'weapon', name: string): boolean {
    const targetKey = kind === 'character' ? 'characters' : 'weapons';
    const targetNorm = normalizeVisualKey(name);
    for (const r of this.prodResources) {
      if (r.key !== targetKey || !r.value) continue;
      const parts = r.value.split(/[,;|]/).map(s => s.trim()).filter(Boolean);
      if (parts.some(p => normalizeVisualKey(p) === targetNorm || p.toLowerCase() === name.toLowerCase())) {
        return true;
      }
    }
    return false;
  }

  toggleSuggestionInProductResource(kind: 'character' | 'weapon', name: string): void {
    const targetKey = kind === 'character' ? 'characters' : 'weapons';
    let row = this.prodResources.find(r => r.key === targetKey);
    if (!row) {
      row = {
        key: targetKey,
        label: kind === 'character' ? 'Nhân vật 5 sao' : 'Vũ khí / Kiếm 5 sao',
        value: '',
        sortOrder: this.prodResources.length + 1
      };
      this.prodResources.unshift(row);
    }

    const parts = (row.value || '').split(/[,;|]/).map(s => s.trim()).filter(Boolean);
    const targetNorm = normalizeVisualKey(name);
    const idx = parts.findIndex(p => normalizeVisualKey(p) === targetNorm || p.toLowerCase() === name.toLowerCase());
    if (idx >= 0) {
      parts.splice(idx, 1);
    } else {
      parts.push(name);
    }
    row.value = parts.join(', ');
  }

  openCustomVisualUploader(kind: 'CHARACTER' | 'WEAPON', prefillName = ''): void {
    this.customVisualKind = kind;
    this.customVisualName = prefillName;
    this.customVisualImageUrl = '';
    this.isDraggingCustomVisual = false;
    this.uploadingCustomVisual = false;
    this.showCustomVisualForm = true;
  }

  onCustomVisualDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingCustomVisual = true;
  }

  onCustomVisualDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingCustomVisual = false;
  }

  onCustomVisualDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingCustomVisual = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) this.handleCustomVisualFile(file);
  }

  onCustomVisualFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.handleCustomVisualFile(file);
    input.value = '';
  }

  private handleCustomVisualFile(file: File): void {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      this.toast.error('Chỉ hỗ trợ ảnh định dạng PNG, JPG, WEBP hoặc GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Kích thước ảnh không được vượt quá 5MB.');
      return;
    }
    this.uploadingCustomVisual = true;
    this.gameService.uploadGameImage(file).subscribe({
      next: res => {
        this.uploadingCustomVisual = false;
        this.customVisualImageUrl = res.data.url;
        this.toast.success('Đã tải ảnh lên! Bấm "Lưu ảnh & Gắn vào kho" để áp dụng.');
      },
      error: err => {
        this.uploadingCustomVisual = false;
        this.toast.error(err?.message || 'Lỗi khi tải ảnh lên máy chủ.');
      }
    });
  }

  saveCustomVisualAsset(): void {
    const slug = this.getSelectedProductGameSlug();
    const itemName = this.customVisualName.trim();
    if (!slug) {
      this.toast.error('Vui lòng chọn Game trước khi lưu ảnh.');
      return;
    }
    if (!itemName || !this.customVisualImageUrl) {
      this.toast.error('Vui lòng nhập tên nhân vật/vũ khí và tải ảnh lên.');
      return;
    }
    this.visualAssetService.upsertAsset({
      gameSlug: slug,
      assetKind: this.customVisualKind,
      itemName,
      imageUrl: this.customVisualImageUrl
    }).subscribe({
      next: () => {
        this.toast.success(`Đã lưu ảnh riêng cho "${itemName}"!`);
        const kindLower = this.customVisualKind === 'WEAPON' ? 'weapon' : 'character';
        if (!this.isTokenInProductResource(kindLower, itemName)) {
          this.toggleSuggestionInProductResource(kindLower, itemName);
        }
        this.showCustomVisualForm = false;
        this.customVisualName = '';
        this.customVisualImageUrl = '';
        this.loadAdminVisualSuggestions();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể lưu ảnh tùy chỉnh.');
      }
    });
  }

  onAdminVisualImgError(event: Event, fallbackUrl: string): void {
    const img = event.target as HTMLImageElement | null;
    if (img && img.src !== fallbackUrl) {
      img.src = fallbackUrl;
    }
  }

  getAdminGameCover(g: GameResponse): string {
    return resolveGameCoverUrl(g.slug, g.coverUrl, this.defaultCover);
  }

  onAdminGameCoverError(event: Event, slug?: string): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;
    const fallback = getGameCoverFallback(slug, this.defaultCover);
    if (img.src !== fallback && !img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }

  applyResourcePreset(preset: 'REROLL' | 'ENDGAME'): void {
    if (preset === 'REROLL') {
      this.prodResources = [
        { key: 'gems', label: 'Gems / Nguyên Thạch', value: '45,000', sortOrder: 1 },
        { key: 'pulls', label: 'Vé quay (Pulls)', value: '120', sortOrder: 2 },
        { key: 'level', label: 'Cấp độ (AR / UL)', value: 'AR 10', sortOrder: 3 },
        { key: 'pity', label: 'Pity / Bảo hiểm', value: 'Chưa mở bảo hiểm (0/80)', sortOrder: 4 }
      ];
    } else {
      this.prodResources = [
        { key: 'characters', label: 'Nhân vật 5 sao', value: '', sortOrder: 1 },
        { key: 'weapons', label: 'Vũ khí / Kiếm 5 sao', value: '', sortOrder: 2 },
        { key: 'level', label: 'Cấp độ (AR / UL)', value: 'AR 58', sortOrder: 3 },
        { key: 'map_progress', label: 'Tiến trình Map', value: '85%', sortOrder: 4 },
        { key: 'gems', label: 'Gems / Nguyên Thạch', value: '10,000', sortOrder: 5 }
      ];
    }
  }

  addResourceRow(): void {
    this.prodResources.push({
      key: 'gems',
      label: 'Gems / Nguyên Thạch',
      value: '',
      sortOrder: this.prodResources.length + 1
    });
  }

  removeResourceRow(index: number): void {
    this.prodResources.splice(index, 1);
  }

  onResourceKeyChange(r: ProductResourceItem): void {
    const defaultLabels: Record<string, string> = {
      gems: 'Gems / Nguyên Thạch',
      pulls: 'Vé quay (Pulls)',
      characters: 'Nhân vật 5 sao',
      weapons: 'Vũ khí / Kiếm 5 sao',
      map_progress: 'Tiến trình Map',
      level: 'Cấp độ (AR / UL)',
      pity: 'Pity / Bảo hiểm',
      custom: 'Thông tin thêm'
    };
    r.label = defaultLabels[r.key] || 'Thông tin thêm';
  }

  getResourcePlaceholder(key: string): string {
    switch (key) {
      case 'gems': return 'VD: 45,000 Nguyên Thạch';
      case 'pulls': return 'VD: 120 Intertwined Fate';
      case 'characters': return 'VD: Ayaka C2, Raiden Shogun, Furina';
      case 'weapons': return 'VD: Ánh Sáng Đêm Sương Mù, Trượng Hộ Ma';
      case 'map_progress': return 'VD: 92% (Full Mondstadt & Liyue)';
      case 'level': return 'VD: AR 58 hoặc UL 70';
      case 'pity': return 'VD: 65/80 có bảo hiểm';
      default: return 'Nhập giá trị tài nguyên...';
    }
  }

  addInitialAccountRow(): void {
    this.prodInitialAccounts.push({
      accountUsername: '',
      accountPassword: '',
      accountEmail: '',
      accountEmailPassword: ''
    });
  }

  removeInitialAccountRow(index: number): void {
    this.prodInitialAccounts.splice(index, 1);
  }

  saveProduct(): void {
    if (!this.prodForm.name.trim() || !this.prodForm.sku.trim()) {
      this.toast.error('Vui lòng nhập tên và mã SKU.');
      return;
    }

    const resources = this.prodResources
      .filter(r => r.key && r.label.trim() && r.value.trim())
      .map((r, idx) => ({
        key: r.key,
        label: r.label.trim(),
        value: r.value.trim(),
        sortOrder: idx + 1
      }));

    const slug = this.prodForm.slug.trim() || this.toSlug(this.prodForm.name);
    const req = {
      gameId: this.prodForm.gameId,
      categoryId: this.prodForm.categoryId,
      sku: this.prodForm.sku.trim(),
      productName: this.prodForm.name.trim(),
      slug,
      productType: this.prodForm.type,
      platform: this.prodForm.platform,
      region: 'ASIA',
      serverName: this.prodForm.serverName,
      description: this.prodForm.description,
      price: this.prodForm.price,
      salePrice: this.prodForm.salePrice || undefined,
      productStatus: this.prodForm.status,
      resources
    };

    const isCreating = !this.editingProductId;
    const obs$ = this.editingProductId
      ? this.productService.updateProduct(this.editingProductId, req)
      : this.productService.createProduct(req);

    obs$.subscribe({
      next: res => {
        const createdId = res?.data?.id;
        if (isCreating && createdId) {
          if (this.prodForm.type === 'ACCOUNT') {
            const validAccounts = this.prodInitialAccounts.filter(
              a => a.accountUsername.trim() && a.accountPassword.trim()
            );
            if (validAccounts.length > 0) {
              const calls = validAccounts.map(a =>
                this.productService.addInventory({
                  productId: createdId,
                  accountUsername: a.accountUsername.trim(),
                  accountPassword: a.accountPassword.trim(),
                  accountEmail: a.accountEmail.trim() || undefined,
                  accountEmailPassword: a.accountEmailPassword.trim() || undefined
                }).pipe(catchError(() => of(null)))
              );
              forkJoin(calls).subscribe(results => {
                const okCount = results.filter(Boolean).length;
                this.toast.success(`Đã tạo sản phẩm và nhập ${okCount}/${validAccounts.length} tài khoản vào kho!`);
                this.showProductModal = false;
                this.refreshAllData();
              });
              return;
            }
          } else {
            const lines = this.prodInitialAccountsText
              .split(/\r?\n/)
              .map(l => l.trim())
              .filter(Boolean);
            if (lines.length > 0) {
              this.productService.bulkAddInventory({
                productId: createdId,
                secretPayloads: lines
              }).subscribe({
                next: () => {
                  this.toast.success(`Đã tạo sản phẩm và nhập ${lines.length} mã vào kho!`);
                  this.showProductModal = false;
                  this.refreshAllData();
                },
                error: () => {
                  this.toast.info('Đã tạo sản phẩm, nhưng lỗi khi nhập sẵn mã kho. Bạn có thể thêm trong mục QL Acc.');
                  this.showProductModal = false;
                  this.refreshAllData();
                }
              });
              return;
            }
          }
        }

        this.toast.success('Đã lưu sản phẩm thành công!');
        this.showProductModal = false;
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Lỗi khi lưu sản phẩm.');
      }
    });
  }

  toggleProductStatus(p: ProductResponse): void {
    const nextStatus = p.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE';
    this.productService.updateProductStatus(p.id, nextStatus).subscribe({
      next: () => {
        this.toast.info(`Đã đổi trạng thái sản phẩm sang ${nextStatus}.`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể đổi trạng thái.');
      }
    });
  }

  // ─── ACCOUNT / INVENTORY MANAGER MODAL ─────────────────────────────────
  openInventoryModal(p: ProductResponse): void {
    this.selectedProductForInventory = p;
    this.editingInventoryId = null;
    this.invForm = {
      inventoryCode: `${p.sku}-${Date.now().toString().slice(-4)}`,
      accountUsername: '',
      accountPassword: '',
      accountEmail: '',
      accountEmailPassword: '',
      secretPayload: '',
      displayNote: ''
    };
    this.showInventoryModal = true;
    this.loadProductAccounts(p.id);
  }

  closeInventoryModal(): void {
    this.showInventoryModal = false;
    this.editingInventoryId = null;
    this.selectedProductForInventory = null;
    this.productAccounts = [];
  }

  loadProductAccounts(productId: number): void {
    this.loadingInventory = true;
    this.productService.getInventoryByProduct(productId, 0, 100)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        this.loadingInventory = false;
        this.productAccounts = res?.data?.content || [];
      });
  }

  submitInventory(): void {
    if (!this.selectedProductForInventory) return;
    const product = this.selectedProductForInventory;

    if (product.type === 'ACCOUNT') {
      if (!this.invForm.accountUsername.trim() || !this.invForm.accountPassword.trim()) {
        this.toast.error('Vui lòng nhập đầy đủ Tài khoản và Mật khẩu.');
        return;
      }

      this.loadingInventory = true;
      this.productService.addInventory({
        productId: product.id,
        accountUsername: this.invForm.accountUsername.trim(),
        accountPassword: this.invForm.accountPassword.trim(),
        accountEmail: this.invForm.accountEmail.trim() || undefined,
        accountEmailPassword: this.invForm.accountEmailPassword.trim() || undefined,
        displayNote: this.invForm.displayNote.trim() || undefined
      }).subscribe({
        next: () => {
          this.toast.success('Đã thêm tài khoản vào kho!');
          this.invForm = {
            inventoryCode: `${product.sku}-${Date.now().toString().slice(-4)}`,
            accountUsername: '',
            accountPassword: '',
            accountEmail: '',
            accountEmailPassword: '',
            secretPayload: '',
            displayNote: ''
          };
          this.loadProductAccounts(product.id);
          this.loadAllProductStocks();
        },
        error: err => {
          this.loadingInventory = false;
          this.toast.error(err?.error?.message || err?.message || 'Lỗi khi thêm tài khoản.');
        }
      });
      return;
    }

    const lines = this.invForm.secretPayload
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      this.toast.error('Vui lòng nhập ít nhất 1 mã kích hoạt / Key.');
      return;
    }

    this.loadingInventory = true;
    const onSuccess = () => {
      this.toast.success(`Đã nhập ${lines.length} mã vào kho thành công!`);
      this.invForm.secretPayload = '';
      this.invForm.displayNote = '';
      this.loadProductAccounts(product.id);
      this.loadAllProductStocks();
    };
    const onError = (err: any) => {
      this.loadingInventory = false;
      this.toast.error(err?.error?.message || err?.message || 'Lỗi khi nhập kho.');
    };

    if (lines.length > 1) {
      this.productService.bulkAddInventory({
        productId: product.id,
        secretPayloads: lines,
        displayNote: this.invForm.displayNote.trim() || undefined
      }).subscribe({ next: onSuccess, error: onError });
    } else {
      this.productService.addInventory({
        productId: product.id,
        secretPayload: lines[0],
        displayNote: this.invForm.displayNote.trim() || undefined
      }).subscribe({ next: onSuccess, error: onError });
    }
  }

  startEditInventory(acc: InventoryResponse): void {
    this.editingInventoryId = acc.inventoryId;
    let username = acc.accountUsername || '';
    let password = acc.accountPassword || '';
    let email = acc.accountEmail || '';
    let emailPassword = acc.accountEmailPassword || '';

    if (!username && acc.secretPayload && this.selectedProductForInventory?.type === 'ACCOUNT') {
      const parsed = parseSecretFields(acc.secretPayload);
      for (const f of parsed) {
        const lbl = f.label.toLowerCase();
        if (!username && (lbl.includes('tài khoản') || lbl.includes('riot'))) username = f.value;
        else if (!password && lbl === 'mật khẩu') password = f.value;
        else if (!email && lbl.includes('email') && !lbl.includes('mật khẩu')) email = f.value;
        else if (!emailPassword && lbl.includes('mật khẩu email')) emailPassword = f.value;
      }
    }

    this.editInvForm = {
      accountUsername: username,
      accountPassword: password,
      accountEmail: email,
      accountEmailPassword: emailPassword,
      secretPayload: acc.secretPayload || '',
      displayNote: acc.displayNote || '',
      inventoryStatus: acc.inventoryStatus === 'DISABLED' ? 'DISABLED' : 'AVAILABLE'
    };
  }

  saveEditInventory(acc: InventoryResponse): void {
    if (!this.selectedProductForInventory) return;
    const isAccountMode = this.selectedProductForInventory.type === 'ACCOUNT' || !!acc.accountUsername;

    if (isAccountMode) {
      if (!this.editInvForm.accountUsername.trim() || !this.editInvForm.accountPassword.trim()) {
        this.toast.error('Tài khoản và Mật khẩu không được để trống.');
        return;
      }
    } else if (!this.editInvForm.secretPayload.trim()) {
      this.toast.error('Nội dung mã kích hoạt / Key không được để trống.');
      return;
    }

    const req = isAccountMode
      ? {
          accountUsername: this.editInvForm.accountUsername.trim(),
          accountPassword: this.editInvForm.accountPassword.trim(),
          accountEmail: this.editInvForm.accountEmail.trim(),
          accountEmailPassword: this.editInvForm.accountEmailPassword.trim(),
          displayNote: this.editInvForm.displayNote.trim(),
          inventoryStatus: acc.inventoryStatus === 'SOLD' ? undefined : this.editInvForm.inventoryStatus
        }
      : {
          secretPayload: this.editInvForm.secretPayload.trim(),
          displayNote: this.editInvForm.displayNote.trim(),
          inventoryStatus: acc.inventoryStatus === 'SOLD' ? undefined : this.editInvForm.inventoryStatus
        };

    this.productService.updateInventory(acc.inventoryId, req).subscribe({
      next: () => {
        this.toast.success('Đã cập nhật thông tin tài khoản!');
        this.editingInventoryId = null;
        if (this.selectedProductForInventory) {
          this.loadProductAccounts(this.selectedProductForInventory.id);
        }
        this.loadAllProductStocks();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể cập nhật tài khoản.');
      }
    });
  }

  deleteInventoryItem(acc: InventoryResponse): void {
    if (!confirm(`Bạn có chắc chắn muốn xóa tài khoản ${acc.inventoryCode || '#' + acc.inventoryId}?`)) {
      return;
    }
    this.productService.deleteInventory(acc.inventoryId).subscribe({
      next: () => {
        this.toast.info('Đã xóa tài khoản khỏi kho.');
        if (this.selectedProductForInventory) {
          this.loadProductAccounts(this.selectedProductForInventory.id);
        }
        this.loadAllProductStocks();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể xóa tài khoản.');
      }
    });
  }

  // ─── GAME MANAGEMENT ───────────────────────────────────────────────────
  openGameCreateModal(): void {
    this.editingGameId = null;
    this.newGameName = '';
    this.newGameSlug = '';
    this.newGamePublisher = '';
    this.newGameCover = '';
    this.newGameDesc = '';
    this.newGameStatus = 'ACTIVE';
    this.isDraggingImage = false;
    this.uploadingGameImage = false;
    this.showGameModal = true;
  }

  editGame(g: GameResponse): void {
    this.editingGameId = g.id;
    this.newGameName = g.name;
    this.newGameSlug = g.slug;
    this.newGamePublisher = g.publisher || '';
    this.newGameCover = g.coverUrl || '';
    this.newGameDesc = g.description || '';
    this.newGameStatus = g.status;
    this.isDraggingImage = false;
    this.uploadingGameImage = false;
    this.showGameModal = true;
  }

  onGameImageDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingImage = true;
  }

  onGameImageDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingImage = false;
  }

  onGameImageDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingImage = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleGameImageFile(file);
    }
  }

  onGameImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleGameImageFile(file);
    }
    input.value = '';
  }

  handleGameImageFile(file: File): void {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      this.toast.error('Chỉ hỗ trợ ảnh định dạng PNG, JPG, WEBP hoặc GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Kích thước ảnh không được vượt quá 5MB.');
      return;
    }

    this.uploadingGameImage = true;
    this.gameService.uploadGameImage(file).subscribe({
      next: res => {
        this.uploadingGameImage = false;
        this.newGameCover = res.data.url;
        this.toast.success('Đã tải ảnh bìa lên máy chủ!');
      },
      error: err => {
        this.uploadingGameImage = false;
        this.toast.error(err?.message || 'Lỗi khi tải ảnh lên máy chủ.');
      }
    });
  }

  clearGameCover(): void {
    this.newGameCover = '';
  }

  deleteGame(gameId: number): void {
    if (confirm('Bạn có chắc chắn muốn xóa / ẩn game này?')) {
      this.gameService.deleteGame(gameId).subscribe({
        next: () => {
          this.toast.info('Đã xóa / ẩn game khỏi hệ thống.');
          this.refreshAllData();
        },
        error: err => {
          this.toast.error(err?.error?.message || err?.message || 'Không thể xóa game.');
        }
      });
    }
  }

  toggleGameStatus(g: GameResponse): void {
    const nextStatus = g.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE';
    this.gameService.updateGame(g.id, {
      gameName: g.name,
      slug: g.slug,
      publisher: g.publisher,
      description: g.description,
      coverUrl: g.coverUrl,
      gameStatus: nextStatus
    }).subscribe({
      next: () => {
        this.toast.info(`Đã đổi trạng thái game thành ${nextStatus}`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể đổi trạng thái game.');
      }
    });
  }

  saveGame(): void {
    if (this.uploadingGameImage) {
      this.toast.info('Đang tải ảnh lên, vui lòng đợi trong giây lát...');
      return;
    }
    if (!this.newGameName.trim()) {
      this.toast.error('Vui lòng nhập tên game.');
      return;
    }

    const slug = this.newGameSlug.trim() || this.toSlug(this.newGameName);
    const req = {
      gameName: this.newGameName.trim(),
      slug,
      publisher: this.newGamePublisher || 'Developer',
      coverUrl: this.newGameCover || undefined,
      description: this.newGameDesc,
      gameStatus: this.newGameStatus
    };

    const obs$ = this.editingGameId
      ? this.gameService.updateGame(this.editingGameId, req)
      : this.gameService.createGame(req);

    obs$.subscribe({
      next: () => {
        this.toast.success(this.editingGameId ? 'Đã cập nhật thông tin game!' : 'Đã thêm game mới!');
        this.showGameModal = false;
        this.editingGameId = null;
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Lỗi khi lưu game.');
      }
    });
  }

  // ─── ORDER MANAGEMENT ───────────────────────────────────────────────────
  viewOrderSecrets(o: OrderResponse): void {
    this.selectedOrderForSecrets = o;
    this.showSecretsModal = true;
  }

  sendOrderEmail(o: OrderResponse): void {
    if (this.sendingEmailOrderId === o.orderId) return;
    this.sendingEmailOrderId = o.orderId;
    this.orderService.sendAdminOrderEmail(o.orderId).subscribe({
      next: res => {
        this.sendingEmailOrderId = null;
        const email = res?.data?.email ? ` (${res.data.email})` : '';
        this.toast.success(`📧 Đã gửi thông tin Key / TK đơn #${o.orderCode} qua email${email}!`);
      },
      error: err => {
        this.sendingEmailOrderId = null;
        this.toast.error(err?.error?.message || err?.message || 'Không thể gửi email bàn giao.');
      }
    });
  }

  changeOrderStatus(o: OrderResponse, newStatus: string): void {
    this.orderService.updateOrderStatus(o.orderId, newStatus).subscribe({
      next: () => {
        this.toast.success(`Đã cập nhật trạng thái đơn #${o.orderCode} thành ${newStatus}`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể cập nhật trạng thái đơn.');
      }
    });
  }

  copyText(text: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      this.toast.success('Đã sao chép: ' + text);
    }).catch(() => {
      this.toast.info('Nội dung: ' + text);
    });
  }

  toggleRole(user: AdminUserResponse, role: string): void {
    let roles: string[] = [...(user.roles || [])];
    if (roles.includes(role)) {
      if (roles.length <= 1) {
        this.toast.error('Người dùng phải có ít nhất một vai trò.');
        return;
      }
      roles = roles.filter(r => r !== role);
    } else {
      roles.push(role);
    }
    this.authService.updateUserRoles(user.userId, roles).subscribe({
      next: () => {
        this.toast.success(`Đã cập nhật vai trò cho ${user.fullName}`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err.message || 'Không thể cập nhật vai trò.');
      }
    });
  }

  toggleStatus(user: AdminUserResponse): void {
    const nextStatus = user.userStatus === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    this.authService.updateUserStatus(user.userId, nextStatus).subscribe({
      next: () => {
        this.toast.info(`Đã chuyển trạng thái tài khoản ${user.fullName} thành ${nextStatus}`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err.message || 'Không thể thay đổi trạng thái tài khoản.');
      }
    });
  }

  // ─── USER CRUD & WALLET BALANCE MANAGER ────────────────────────────────
  openUserCreateModal(): void {
    this.editingUserId = null;
    this.userForm = {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      userStatus: 'ACTIVE',
      roles: ['CUSTOMER'],
      initialBalance: 0
    };
    this.showUserModal = true;
  }

  editUser(u: AdminUserResponse): void {
    this.editingUserId = u.userId;
    this.userForm = {
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      userStatus: u.userStatus,
      roles: u.roles && u.roles.length > 0 ? [...u.roles] : ['CUSTOMER'],
      initialBalance: u.walletBalance || 0
    };
    this.showUserModal = true;
  }

  toggleUserFormRole(role: string): void {
    const idx = this.userForm.roles.indexOf(role);
    if (idx >= 0) {
      if (this.userForm.roles.length <= 1) {
        this.toast.error('Tài khoản phải có ít nhất 1 vai trò.');
        return;
      }
      this.userForm.roles = this.userForm.roles.filter(r => r !== role);
    } else {
      this.userForm.roles = [...this.userForm.roles, role];
    }
  }

  saveUser(): void {
    if (!this.userForm.fullName.trim() || !this.userForm.email.trim()) {
      this.toast.error('Vui lòng nhập đầy đủ Họ tên và Email.');
      return;
    }
    if (!this.editingUserId && (!this.userForm.password || this.userForm.password.length < 6)) {
      this.toast.error('Mật khẩu tài khoản mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (this.editingUserId && this.userForm.password && this.userForm.password.length < 6) {
      this.toast.error('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    this.savingUser = true;
    if (this.editingUserId) {
      this.authService.updateAdminUser(this.editingUserId, {
        fullName: this.userForm.fullName.trim(),
        email: this.userForm.email.trim(),
        phone: this.userForm.phone.trim() || undefined,
        newPassword: this.userForm.password.trim() || undefined,
        userStatus: this.userForm.userStatus,
        roles: this.userForm.roles
      }).subscribe({
        next: () => {
          this.savingUser = false;
          this.showUserModal = false;
          this.toast.success('Đã cập nhật thông tin tài khoản!');
          this.refreshAllData();
        },
        error: err => {
          this.savingUser = false;
          this.toast.error(err?.message || 'Không thể cập nhật tài khoản.');
        }
      });
    } else {
      this.authService.createAdminUser({
        fullName: this.userForm.fullName.trim(),
        email: this.userForm.email.trim(),
        password: this.userForm.password,
        phone: this.userForm.phone.trim() || undefined,
        userStatus: this.userForm.userStatus,
        roles: this.userForm.roles,
        initialBalance: Number(this.userForm.initialBalance) || 0
      }).subscribe({
        next: () => {
          this.savingUser = false;
          this.showUserModal = false;
          this.toast.success('Đã tạo tài khoản mới thành công!');
          this.refreshAllData();
        },
        error: err => {
          this.savingUser = false;
          this.toast.error(err?.message || 'Không thể tạo tài khoản mới.');
        }
      });
    }
  }

  deleteUser(u: AdminUserResponse): void {
    if (!confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản "${u.fullName}" (${u.email})?`)) {
      return;
    }
    this.authService.deleteAdminUser(u.userId).subscribe({
      next: () => {
        this.toast.info(`Đã xóa tài khoản ${u.email}.`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.message || 'Không thể xóa tài khoản này.');
      }
    });
  }

  openWalletModal(u: AdminUserResponse): void {
    this.selectedUserForWallet = u;
    this.walletAdjustForm = {
      mode: 'ADD',
      amount: 100000,
      note: ''
    };
    this.userWalletTxs = [];
    this.showWalletModal = true;
    this.loadUserWalletTxs(u.userId);
  }

  closeWalletModal(): void {
    this.showWalletModal = false;
    this.selectedUserForWallet = null;
    this.userWalletTxs = [];
  }

  loadUserWalletTxs(userId: number): void {
    this.loadingWalletTxs = true;
    this.authService.getAdminUserWalletTransactions(userId, 0, 15)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        this.loadingWalletTxs = false;
        this.userWalletTxs = res?.data?.content || [];
      });
  }

  setQuickWalletAmount(val: number): void {
    this.walletAdjustForm.amount = val;
  }

  getPreviewWalletBalance(): number {
    const current = this.selectedUserForWallet?.walletBalance || 0;
    const amt = Number(this.walletAdjustForm.amount) || 0;
    if (this.walletAdjustForm.mode === 'ADD') return current + amt;
    if (this.walletAdjustForm.mode === 'SUBTRACT') return current - amt;
    return amt;
  }

  submitWalletAdjust(): void {
    if (!this.selectedUserForWallet) return;
    const amt = Number(this.walletAdjustForm.amount);
    if (Number.isNaN(amt) || amt < 0) {
      this.toast.error('Số tiền không hợp lệ.');
      return;
    }
    if ((this.walletAdjustForm.mode === 'ADD' || this.walletAdjustForm.mode === 'SUBTRACT') && amt <= 0) {
      this.toast.error('Số tiền cộng/trừ phải lớn hơn 0.');
      return;
    }
    if (this.walletAdjustForm.mode === 'SUBTRACT' && this.getPreviewWalletBalance() < 0) {
      this.toast.error('Số dư hiện tại không đủ để trừ số tiền này.');
      return;
    }

    this.savingWallet = true;
    this.authService.adjustAdminUserWallet(this.selectedUserForWallet.userId, {
      mode: this.walletAdjustForm.mode,
      amount: amt,
      note: this.walletAdjustForm.note.trim() || undefined
    }).subscribe({
      next: res => {
        this.savingWallet = false;
        if (res?.data && this.selectedUserForWallet) {
          this.selectedUserForWallet = res.data;
          this.users = this.users.map(item => item.userId === res.data.userId ? res.data : item);
        }
        this.walletAdjustForm.note = '';
        this.toast.success('Đã cập nhật số dư ví thành công!');
        if (this.selectedUserForWallet) {
          this.loadUserWalletTxs(this.selectedUserForWallet.userId);
        }
      },
      error: err => {
        this.savingWallet = false;
        this.toast.error(err?.message || 'Không thể cập nhật số dư ví.');
      }
    });
  }

  getInitials(name: string): string {
    if (!name) return 'A';
    const parts = name.trim().split(/\s+/);
    return parts[parts.length - 1][0].toUpperCase();
  }

  goToShop(): void {
    this.router.navigate(['/']);
  }

  logout(): void {
    this.authService.logout();
    this.toast.info('Đã đăng xuất.');
    this.router.navigate(['/']);
  }

  // ─── CATEGORY CRUD ───────────────────────────────────────────────────────
  openCategoryCreateModal(): void {
    this.editingCategoryId = null;
    this.catForm = { name: '', slug: '', description: '', status: 'ACTIVE' };
    this.showCategoryModal = true;
  }

  editCategory(c: CategoryResponse): void {
    this.editingCategoryId = c.id;
    this.catForm = {
      name: c.name,
      slug: c.slug || '',
      description: c.description || '',
      status: 'ACTIVE'
    };
    this.showCategoryModal = true;
  }

  saveCategory(): void {
    if (!this.catForm.name.trim()) {
      this.toast.error('Vui lòng nhập tên danh mục.');
      return;
    }

    const slug = this.catForm.slug.trim() || this.toSlug(this.catForm.name);
    const req = {
      categoryName: this.catForm.name.trim(),
      slug,
      description: this.catForm.description,
      categoryStatus: this.catForm.status
    };

    const obs$ = this.editingCategoryId
      ? this.catService.updateCategory(this.editingCategoryId, req)
      : this.catService.createCategory(req);

    obs$.subscribe({
      next: () => {
        this.toast.success(this.editingCategoryId ? 'Đã cập nhật danh mục!' : 'Đã thêm danh mục mới!');
        this.showCategoryModal = false;
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Lỗi khi lưu danh mục.');
      }
    });
  }

  deleteCategory(id: number): void {
    if (confirm('Bạn có chắc chắn muốn xóa / ẩn danh mục này?')) {
      this.catService.deleteCategory(id).subscribe({
        next: () => {
          this.toast.info('Đã xóa / ẩn danh mục.');
          this.refreshAllData();
        },
        error: err => {
          this.toast.error(err?.error?.message || err?.message || 'Không thể xóa danh mục.');
        }
      });
    }
  }

  // ─── COUPON CRUD ─────────────────────────────────────────────────────────
  openCouponCreateModal(): void {
    this.editingCouponId = null;
    this.couponForm = {
      couponCode: '',
      description: '',
      discountType: 'PERCENT',
      discountValue: 10,
      minimumOrderValue: 0,
      maximumDiscount: undefined,
      usageLimit: undefined,
      perUserLimit: 1,
      startsAt: '',
      expiresAt: '',
      couponStatus: 'ACTIVE'
    };
    this.showCouponModal = true;
  }

  editCoupon(cp: CouponResponse): void {
    this.editingCouponId = cp.couponId;
    this.couponForm = {
      couponCode: cp.couponCode,
      description: cp.description || '',
      discountType: cp.discountType,
      discountValue: cp.discountValue,
      minimumOrderValue: cp.minimumOrderValue || 0,
      maximumDiscount: cp.maximumDiscount ?? undefined,
      usageLimit: cp.usageLimit ?? undefined,
      perUserLimit: cp.perUserLimit || 1,
      startsAt: cp.startsAt ? cp.startsAt.slice(0, 16) : '',
      expiresAt: cp.expiresAt ? cp.expiresAt.slice(0, 16) : '',
      couponStatus: cp.couponStatus
    };
    this.showCouponModal = true;
  }

  private normalizeDateTimeLocal(val?: string): string | null {
    if (!val || !val.trim()) return null;
    const trimmed = val.trim();
    return trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  }

  saveCoupon(): void {
    const code = this.couponForm.couponCode.trim().toUpperCase();
    if (!code) {
      this.toast.error('Vui lòng nhập mã Coupon.');
      return;
    }
    if (!this.couponForm.discountValue || this.couponForm.discountValue <= 0) {
      this.toast.error('Mức giảm giá phải lớn hơn 0.');
      return;
    }
    if (this.couponForm.discountType === 'PERCENT' && this.couponForm.discountValue > 100) {
      this.toast.error('Mức giảm theo phần trăm không được vượt quá 100%.');
      return;
    }

    const req: CouponRequest = {
      couponCode: code,
      description: this.couponForm.description.trim() || undefined,
      discountType: this.couponForm.discountType,
      discountValue: Number(this.couponForm.discountValue),
      minimumOrderValue: Number(this.couponForm.minimumOrderValue) || 0,
      maximumDiscount:
        this.couponForm.discountType === 'PERCENT' && this.couponForm.maximumDiscount
          ? Number(this.couponForm.maximumDiscount)
          : null,
      usageLimit: this.couponForm.usageLimit ? Number(this.couponForm.usageLimit) : null,
      perUserLimit: Number(this.couponForm.perUserLimit) || 1,
      startsAt: this.normalizeDateTimeLocal(this.couponForm.startsAt),
      expiresAt: this.normalizeDateTimeLocal(this.couponForm.expiresAt),
      couponStatus: this.couponForm.couponStatus
    };

    const obs$ = this.editingCouponId
      ? this.couponService.updateCoupon(this.editingCouponId, req)
      : this.couponService.createCoupon(req);

    obs$.subscribe({
      next: () => {
        this.toast.success(this.editingCouponId ? `Đã cập nhật mã ${code}!` : `Đã tạo mã giảm giá ${code}!`);
        this.showCouponModal = false;
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Lỗi khi lưu mã giảm giá.');
      }
    });
  }

  toggleCouponStatus(cp: CouponResponse): void {
    const nextStatus = cp.couponStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.couponService.updateCouponStatus(cp.couponId, nextStatus).subscribe({
      next: () => {
        this.toast.info(`Đã chuyển trạng thái mã ${cp.couponCode} thành ${nextStatus}.`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Không thể đổi trạng thái mã giảm giá.');
      }
    });
  }

  deleteCoupon(cp: CouponResponse): void {
    if (confirm(`Bạn có chắc chắn muốn xóa mã giảm giá ${cp.couponCode}?`)) {
      this.couponService.deleteCoupon(cp.couponId).subscribe({
        next: () => {
          this.toast.info(`Đã xóa mã giảm giá ${cp.couponCode}.`);
          this.refreshAllData();
        },
        error: err => {
          this.toast.error(err?.error?.message || err?.message || 'Không thể xóa mã giảm giá.');
        }
      });
    }
  }

  // ─── SUPPORT TICKETS MANAGEMENT ──────────────────────────────────────────
  getOpenTicketCount(): number {
    return this.tickets.filter(t => t.ticketStatus === 'OPEN' || t.ticketStatus === 'IN_PROGRESS').length;
  }

  getFilteredTickets(): TicketResponse[] {
    if (this.ticketFilterStatus === 'ALL') return this.tickets;
    return this.tickets.filter(t => t.ticketStatus === this.ticketFilterStatus);
  }

  changeTicketStatus(tk: TicketResponse, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'): void {
    this.ticketService.updateAdminTicketStatus(tk.ticketId, status).subscribe({
      next: () => {
        this.toast.success(`Đã cập nhật phiếu ${tk.ticketCode} sang ${status}.`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.message || 'Không thể cập nhật trạng thái phiếu.');
      }
    });
  }

  addAdminTicketNote(tk: TicketResponse): void {
    const note = prompt(`Nhập ghi chú sau khi liên hệ khách (${tk.ticketCode}):`);
    if (!note || !note.trim()) return;
    this.ticketService.replyAdminTicket(tk.ticketId, note.trim(), false).subscribe({
      next: () => {
        this.toast.success(`Đã lưu ghi chú cho phiếu ${tk.ticketCode}.`);
        this.refreshAllData();
      },
      error: err => {
        this.toast.error(err?.message || 'Không thể lưu ghi chú.');
      }
    });
  }
}
