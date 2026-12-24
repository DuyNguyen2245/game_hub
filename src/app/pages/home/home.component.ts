import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { GameApiService } from '../../core/services/game-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { VisualAssetApiService } from '../../core/services/visual-asset-api.service';
import { GameResponse, CategoryResponse } from '../../core/models/catalog.model';
import { ProductResourceFacets, ProductResourceItem, ProductResponse, ProductSortOption } from '../../core/models/product.model';
import { enrichGameFacetVisuals, FacetVisualInfo, GameFilterMeta, getGameCoverFallback, getGameFilterMeta, resolveFacetVisual, resolveGameCoverUrl } from '../../core/utils/gacha-visual-catalog.util';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="home-main">
      <!-- 1. HERO PROMO BANNER SECTION -->
      <section class="hero-section">
        <div class="wg-container">
          <div class="hero-banner">
            <div class="hero-content">
              <div class="hero-badge">
                <span class="pulse-dot"></span>
                <span>HỆ THỐNG GIAO DỊCH TÀI KHOẢN TỰ ĐỘNG 24/7</span>
              </div>
              <h1 class="hero-title">
                Shop Reroll & Tài Khoản Game <span class="gradient-text">Uy Tín Số 1</span>
              </h1>
              <p class="hero-desc">
                Cung cấp tài khoản Wuthering Waves, Genshin Impact, Honkai Star Rail, ZZZ với giá rẻ nhất thị trường.
                Bảo hành trọn đời, đổi mới 1 - 1 ngay lập tức.
              </p>

              <!-- Quick Search in Hero -->
              <div class="hero-search-box">
                <span class="search-icon">🔍</span>
                <input 
                  type="text" 
                  [(ngModel)]="productKeyword" 
                  (keyup.enter)="loadProducts()"
                  placeholder="Hôm nay bạn muốn tìm tài khoản tướng nào..." />
                <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="loadProducts()">
                  Tìm kiếm
                </button>
              </div>

              <!-- Key Value Props -->
              <div class="hero-features">
                <div class="feat-badge">⚡ Nhận tài khoản sau 3 giây</div>
                <div class="feat-badge">🛡️ Bảo hành 100% trọn đời</div>
                <div class="feat-badge">💎 Nạp chiết khấu tới 25%</div>
              </div>
            </div>

            <!-- Hero Graphic Showcase (Interactive Gacha Banner Carousel) -->
            <div class="hero-visual">
              <div
                class="visual-card gacha-showcase"
                [style.--banner-accent]="activeHeroBanner.accent"
                (click)="selectBannerGame(activeHeroBanner.slug)">
                <!-- Blurred atmospheric gacha backdrop -->
                <img [src]="activeHeroBanner.image" [alt]="activeHeroBanner.game" class="visual-bg-blur" />

                <!-- Framed crisp Gacha Key Art -->
                <div class="gacha-art-stage">
                  <div class="gacha-rarity-tag">★★★★★ SSR · {{ activeHeroBanner.tag }}</div>
                  <div class="gacha-portrait-frame">
                    <img [src]="activeHeroBanner.image" [alt]="activeHeroBanner.game" class="gacha-portrait-img" />
                    <div class="gacha-holo-sweep"></div>
                  </div>
                </div>

                <!-- Overlay Info -->
                <div class="visual-overlay">
                  <div class="visual-top-row">
                    <span class="badge-pill badge-hot">🔥 {{ activeHeroBanner.badge }}</span>
                    <button
                      type="button"
                      class="autoplay-toggle-btn"
                      [class.paused]="!heroAutoPlay"
                      (click)="toggleHeroAutoPlay($event)"
                      [title]="heroAutoPlay ? 'Tạm dừng tự chuyển banner' : 'Bật tự chuyển banner'">
                      {{ heroAutoPlay ? '⏸ Auto' : '▶ Auto' }}
                    </button>
                  </div>
                  <div class="visual-game-title">{{ activeHeroBanner.title }}</div>
                  <div class="visual-game-price">
                    Giá chỉ từ: <strong>{{ activeHeroBanner.priceText }}</strong>
                    <span class="visual-cta-hint">· Bấm xem kho acc →</span>
                  </div>
                </div>
              </div>

              <!-- Tactile Gacha Banner Switcher Toggle Pills -->
              <div class="hero-banner-switcher">
                <button
                  type="button"
                  *ngFor="let b of heroBanners; let idx = index"
                  class="banner-pill"
                  [class.active]="activeHeroIndex === idx"
                  (click)="switchHeroBanner(idx)">
                  <img [src]="b.image" [alt]="b.shortName" class="bp-thumb" />
                  <span>{{ b.shortName }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. SYSTEM NOTICE TICKER -->
      <section class="notice-ticker-section">
        <div class="wg-container">
          <div class="notice-ticker-bar" (click)="openAnnouncement.emit()">
            <div class="ticker-left">
              <span class="ticker-icon">📢</span>
              <strong class="ticker-label">THÔNG BÁO:</strong>
              <span class="ticker-text">Hệ thống mở cổng nạp VietQR tự động 24/7 · Giảm ngay 10% khi nhập mã WIBUGEM · Bấm để xem chi tiết</span>
            </div>
            <span class="ticker-btn">Xem thông báo →</span>
          </div>
        </div>
      </section>

      <!-- 3. GAME CATALOG SECTION (DANH SÁCH GAME) -->
      <section id="games-section" class="games-section">
        <div class="wg-container">
          <!-- Section Heading -->
          <div class="section-heading-box">
            <div class="heading-left">
              <h2 class="section-title">DANH SÁCH GAME</h2>
              <div class="title-underline"></div>
            </div>

            <!-- Game Toolbar -->
            <div class="game-toolbar">
              <label class="wg-switch purple" title="Chỉ hiển thị các tựa game Gacha Anime">
                <input type="checkbox" [(ngModel)]="onlyGachaGames" (ngModelChange)="filterGames()" />
                <span class="wg-switch-track"><span class="wg-switch-thumb"></span></span>
                <span>✨ Chỉ Game Gacha</span>
              </label>

              <button
                type="button"
                class="toggle-drawer-btn"
                [class.active]="showAlphabetBar"
                (click)="showAlphabetBar = !showAlphabetBar">
                <span>🔤 A–Z</span>
                <span class="wg-chevron" [class.rotated]="showAlphabetBar">▾</span>
              </button>

              <div class="search-pill">
                <span class="icon">🔍</span>
                <input 
                  type="text" 
                  [(ngModel)]="gameSearchKeyword" 
                  (input)="filterGames()"
                  placeholder="Tìm game theo tên..." />
              </div>

              <select [(ngModel)]="gameSort" (change)="sortGames()" class="select-pill">
                <option value="DEFAULT">Mặc định</option>
                <option value="NAME_ASC">Tên: A - Z</option>
                <option value="NAME_DESC">Tên: Z - A</option>
              </select>
            </div>
          </div>

          <!-- Collapsible Alphabet Ribbon Filter -->
          <div class="wg-collapse" [class.open]="showAlphabetBar">
            <div class="wg-collapse-inner">
              <div class="alphabet-ribbon">
                <button 
                  type="button" 
                  class="alpha-btn" 
                  [class.active]="selectedAlpha === 'ALL'"
                  (click)="selectAlpha('ALL')">
                  # Tất cả
                </button>
                <button 
                  type="button" 
                  *ngFor="let char of alphabet" 
                  class="alpha-btn"
                  [class.active]="selectedAlpha === char"
                  (click)="selectAlpha(char)">
                  {{ char }}
                </button>
              </div>
            </div>
          </div>

          <!-- Game Cards Grid -->
          <div class="game-grid">
            <div 
              *ngFor="let g of filteredGames" 
              class="game-card" 
              [class.active]="selectedGameId === g.id"
              (click)="selectGame(g.id)">
              <!-- Thumbnail with 45deg shine sweep reflection -->
              <div class="game-card-thumb">
                <img
                  [src]="getGameCover(g.slug, g.coverUrl)"
                  [alt]="g.name"
                  referrerpolicy="no-referrer"
                  (error)="onGameCoverError($event, g.slug)" />
                <div class="game-card-shine"></div>
              </div>

              <!-- Body -->
              <div class="game-card-body">
                <div class="game-name-row">
                  <span class="game-name">{{ g.name }}</span>
                </div>
                <div class="game-meta">
                  <span>{{ g.publisher || 'GameHub' }}</span>
                </div>
              </div>

              <!-- Indicator -->
              <div *ngIf="selectedGameId === g.id" class="selected-check">✓</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. PRODUCTS CATALOG SECTION (SẢN PHẨM / TÀI KHOẢN) -->
      <section id="products-section" class="products-section">
        <div class="wg-container">
          <!-- Section Heading -->
          <div class="section-heading-box">
            <div class="heading-left">
              <h2 class="section-title">KHO TÀI KHOẢN & SẢN PHẨM</h2>
              <div class="title-underline"></div>
            </div>

            <!-- Active Game Filter Tag if any -->
            <div *ngIf="selectedGameId" class="active-filter-badge">
              <span>Đang lọc theo game: <strong>{{ getSelectedGameName() }}</strong></span>
              <button type="button" class="btn-clear-filter" (click)="clearGameFilter()">✕ Bỏ lọc</button>
            </div>
          </div>

          <!-- Category Filter Tabs & Sort -->
          <div class="filter-controls-row">
            <!-- Category Pills -->
            <div class="category-tabs">
              <button 
                type="button" 
                class="btn-cat-pill" 
                [class.active]="!selectedCategoryId"
                (click)="selectCategory(undefined)">
                Tất cả sản phẩm
              </button>
              <button 
                type="button" 
                *ngFor="let c of categories" 
                class="btn-cat-pill"
                [class.active]="selectedCategoryId === c.id"
                (click)="selectCategory(c.id)">
                🎮 {{ c.name }}
              </button>
            </div>

            <!-- Sort By & Interactive View/Filter Toggles -->
            <div class="sort-box">
              <!-- Sliding Segmented View Toggle (Grid / List) -->
              <div class="view-mode-toggle" role="group" aria-label="Chế độ hiển thị">
                <span class="vmt-slider" [class.list-pos]="productViewMode === 'list'"></span>
                <button
                  type="button"
                  class="vmt-btn"
                  [class.active]="productViewMode === 'grid'"
                  (click)="productViewMode = 'grid'"
                  title="Hiển thị dạng lưới">
                  ⊞ Lưới
                </button>
                <button
                  type="button"
                  class="vmt-btn"
                  [class.active]="productViewMode === 'list'"
                  (click)="productViewMode = 'list'"
                  title="Hiển thị dạng danh sách">
                  ☰ Danh sách
                </button>
              </div>

              <select [(ngModel)]="productSort" (change)="currentPage = 0; loadProducts()" class="select-pill">
                <option value="latest">Mới nhất</option>
                <option value="price-asc">Giá: Thấp đến cao</option>
                <option value="price-desc">Giá: Cao đến thấp</option>
                <option value="gems-desc">💎 Gems: Nhiều nhất</option>
                <option value="pulls-desc">🎫 Vé quay: Nhiều nhất</option>
                <option value="chars-desc">⭐ Nhân vật: Nhiều nhất</option>
                <option value="weapons-desc">⚔️ Vũ khí / Kiếm: Nhiều nhất</option>
                <option value="map-desc">🗺️ Tiến trình Map: Cao nhất</option>
                <option value="level-desc">📈 Cấp độ AR/UL: Cao nhất</option>
                <option value="name">Tên: A - Z</option>
              </select>
            </div>
          </div>

          <!-- Interactive Quick Toggle Switches & Collapsible Resource Filter Trigger -->
          <div class="quick-toggles-bar">
            <div class="qt-switches">
              <label class="wg-switch amber">
                <input type="checkbox" [(ngModel)]="onlySaleProducts" />
                <span class="wg-switch-track"><span class="wg-switch-thumb"></span></span>
                <span>🔥 Chỉ hiện Đang Sale</span>
              </label>

              <label class="wg-switch">
                <input type="checkbox" [(ngModel)]="showCardResources" />
                <span class="wg-switch-track"><span class="wg-switch-thumb"></span></span>
                <span>💎 Hiện tài nguyên trên thẻ</span>
              </label>
            </div>

            <button
              *ngIf="selectedGameId; else pickGameHint"
              type="button"
              class="toggle-drawer-btn accent"
              [class.active]="showResourceDrawer"
              (click)="showResourceDrawer = !showResourceDrawer">
              <span>⚔️ Lọc {{ getSelectedGameName() }}</span>
              <span *ngIf="getActiveResourceFilterCount() > 0" class="drawer-count-badge">
                {{ getActiveResourceFilterCount() }}
              </span>
              <span class="wg-chevron" [class.rotated]="showResourceDrawer">▾</span>
            </button>
            <ng-template #pickGameHint>
              <button type="button" class="pick-game-hint-btn" (click)="scrollToGames()">
                ✨ Chọn 1 game ở trên để lọc Nhân vật & Vũ khí có ảnh trực quan ↑
              </button>
            </ng-template>
          </div>

          <!-- Game-Scoped Visual Character & Weapon Picker (Opens when a game is selected) -->
          <div *ngIf="selectedGameId" class="wg-collapse" [class.open]="showResourceDrawer">
            <div class="wg-collapse-inner">
              <div class="gacha-picker-panel">
                <!-- Top Search Bar + Selected Counter -->
                <div class="gp-top-bar">
                  <div class="gp-search-wrap">
                    <input
                      type="text"
                      [(ngModel)]="facetSearchKeyword"
                      [placeholder]="getActiveGameMeta().placeholder"
                      class="gp-search-input" />
                    <button
                      *ngIf="facetSearchKeyword"
                      type="button"
                      class="gp-search-clear"
                      (click)="facetSearchKeyword = ''">
                      ✕
                    </button>
                  </div>
                  <div class="gp-top-counter">
                    Đã chọn <strong>{{ selectedFacetTerms.length }}/{{ maxFacetSelections }}</strong>
                  </div>
                </div>

                <!-- Loading Facets -->
                <div *ngIf="loadingFacets" class="gp-empty-note">
                  Đang tải danh sách nhân vật & vũ khí của {{ getSelectedGameName() }}...
                </div>

                <!-- Characters Visual Grid -->
                <div *ngIf="!loadingFacets && getFilteredCharacterVisuals().length > 0" class="gp-section">
                  <div class="gp-section-title">{{ getActiveGameMeta().charTitle }}</div>
                  <div class="gp-grid">
                    <button
                      type="button"
                      *ngFor="let ch of getFilteredCharacterVisuals()"
                      class="gp-card"
                      [class.selected]="isFacetSelected(ch.name)"
                      [style.--item-accent]="ch.accent"
                      (click)="toggleFacetTerm(ch.name)"
                      [title]="ch.name">
                      <div class="gp-thumb-frame">
                        <img
                          [src]="ch.imageUrl"
                          [alt]="ch.name"
                          loading="lazy"
                          referrerpolicy="no-referrer"
                          (error)="onFacetImgError($event, ch.fallbackUrl)" />
                        <span class="gp-rarity-bar"></span>
                      </div>
                      <span class="gp-item-name">{{ ch.name }}</span>
                      <span *ngIf="isFacetSelected(ch.name)" class="gp-selected-tick">✓</span>
                    </button>
                  </div>
                </div>

                <!-- Weapons Visual Grid -->
                <div *ngIf="!loadingFacets && getFilteredWeaponVisuals().length > 0" class="gp-section">
                  <div class="gp-section-title">{{ getActiveGameMeta().weaponTitle }}</div>
                  <div class="gp-grid">
                    <button
                      type="button"
                      *ngFor="let wp of getFilteredWeaponVisuals()"
                      class="gp-card weapon-card"
                      [class.selected]="isFacetSelected(wp.name)"
                      [style.--item-accent]="wp.accent"
                      (click)="toggleFacetTerm(wp.name)"
                      [title]="wp.name">
                      <div class="gp-thumb-frame">
                        <img
                          [src]="wp.imageUrl"
                          [alt]="wp.name"
                          loading="lazy"
                          referrerpolicy="no-referrer"
                          (error)="onFacetImgError($event, wp.fallbackUrl)" />
                        <span class="gp-rarity-bar weapon"></span>
                      </div>
                      <span class="gp-item-name">{{ wp.name }}</span>
                      <span *ngIf="isFacetSelected(wp.name)" class="gp-selected-tick">✓</span>
                    </button>
                  </div>
                </div>

                <!-- No facets match search or game has none -->
                <div
                  *ngIf="!loadingFacets && getFilteredCharacterVisuals().length === 0 && getFilteredWeaponVisuals().length === 0"
                  class="gp-empty-note">
                  {{ facetSearchKeyword
                    ? 'Không tìm thấy nhân vật hoặc vũ khí nào khớp với "' + facetSearchKeyword + '".'
                    : 'Tựa game này hiện chỉ lọc theo danh mục, giá hoặc ' + getActiveGameMeta().gemsLabel + '.' }}
                </div>

                <!-- Selected Chips Preview (if any) -->
                <div *ngIf="selectedFacetTerms.length > 0" class="gp-selected-strip">
                  <span class="gps-lbl">Đã chọn:</span>
                  <button
                    type="button"
                    *ngFor="let term of selectedFacetTerms"
                    class="gps-tag"
                    (click)="toggleFacetTerm(term)"
                    title="Bấm để bỏ chọn">
                    {{ term }} <span>✕</span>
                  </button>
                </div>

                <!-- Bottom Footer Bar (Matches Reference UI) -->
                <div class="gp-footer">
                  <div class="gp-foot-left">
                    <div class="gp-foot-count">
                      Đang chọn <strong>{{ selectedFacetTerms.length }}/{{ maxFacetSelections }}</strong>
                    </div>
                    <div class="gp-foot-hint">
                      {{ getActiveGameMeta().hideCharacters
                        ? 'Bấm vào ảnh bên trên để chọn skin súng / dao'
                        : (getActiveGameMeta().hideWeapons ? 'Bấm vào ảnh bên trên để chọn nhân vật' : 'Bấm vào ảnh bên trên để chọn nhân vật / vũ khí') }}
                    </div>
                  </div>

                  <div class="gp-foot-actions">
                    <select [(ngModel)]="minGems" class="gp-gems-select" [attr.aria-label]="'Lọc theo ' + getActiveGameMeta().gemsLabel">
                      <option [ngValue]="undefined">💎 {{ getActiveGameMeta().gemsLabel }}: Tất cả</option>
                      <option [ngValue]="10000">💎 ≥ 10,000</option>
                      <option [ngValue]="20000">💎 ≥ 20,000</option>
                      <option [ngValue]="50000">💎 ≥ 50,000</option>
                      <option [ngValue]="100000">💎 ≥ 100,000</option>
                    </select>

                    <button
                      type="button"
                      class="gp-btn-clear"
                      [disabled]="selectedFacetTerms.length === 0 && !minGems && !facetSearchKeyword"
                      (click)="clearResourceFilters()">
                      Bỏ chọn hết
                    </button>

                    <button
                      type="button"
                      class="gp-btn-search"
                      (click)="applyVisualPickerSearch()">
                      Tìm acc
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div id="products-grid-anchor"></div>

          <!-- Product Cards Grid -->
          <div *ngIf="loadingProducts" class="loading-box">
            <div class="spinner"></div>
            <p>Đang tải danh sách sản phẩm...</p>
          </div>

          <!-- Empty products -->
          <div *ngIf="!loadingProducts && getDisplayedProducts().length === 0" class="empty-products">
            <div class="empty-icon">🔍</div>
            <h3>Không tìm thấy sản phẩm phù hợp</h3>
            <p>Hãy thử tìm với từ khóa khác hoặc bỏ chọn bộ lọc game/danh mục/sale.</p>
            <button type="button" class="btn-pill btn-pill-primary" (click)="resetAllFilters()">
              Xem tất cả sản phẩm
            </button>
          </div>

          <!-- Products Grid / List -->
          <div *ngIf="!loadingProducts && getDisplayedProducts().length > 0" class="product-grid" [class.list-view]="productViewMode === 'list'">
            <div *ngFor="let p of getDisplayedProducts()" class="wg-acc-card" (click)="openDetail.emit(p)">
              <!-- Thumbnail preview with zoom & gacha shine -->
              <div class="wg-acc-thumb">
                <img
                  [src]="getGameCover(p.game.slug, p.game.coverUrl)"
                  [alt]="p.name"
                  referrerpolicy="no-referrer"
                  (error)="onGameCoverError($event, p.game.slug)" />
                <div class="acc-holo-shine"></div>
                <div class="thumb-badges">
                  <span class="badge-pill badge-server">{{ p.serverName || p.region || 'Asia' }}</span>
                  <span *ngIf="p.salePrice" class="badge-pill badge-hot">
                    -{{ getDiscountPercent(p.price, p.salePrice) }}%
                  </span>
                </div>
                <div class="thumb-instant">⚡ Giao tự động 24/7</div>
              </div>

              <!-- Body -->
              <div class="wg-acc-body">
                <div class="game-tag">{{ p.game.name }}</div>
                <h3 class="prod-title" [title]="p.name">{{ p.name }}</h3>

                <!-- Specs row -->
                <div class="specs-preview">
                  <span class="spec-tag">{{ p.type }}</span>
                  <span *ngIf="p.platform" class="spec-tag highlight">{{ p.platform }}</span>
                  <span *ngIf="p.region" class="spec-tag">{{ p.region }}</span>
                </div>

                <!-- Smoothly Toggleable Account Resources Preview List -->
                <div *ngIf="p.resources?.length" class="wg-collapse" [class.open]="showCardResources">
                  <div class="wg-collapse-inner">
                    <ul class="card-resource-list">
                      <li *ngFor="let r of getCardResources(p)" class="card-res-row" [title]="r.label + ': ' + r.value">
                        <span class="cr-label">{{ getResourceIcon(r.key) }} {{ r.label }}:</span>
                        <strong class="cr-val" [class.cr-gems]="r.key === 'gems'" [class.cr-char]="r.key === 'characters'" [class.cr-weapon]="r.key === 'weapons'">
                          {{ formatCardResource(r) }}
                        </strong>
                      </li>
                      <li *ngIf="(p.resources?.length || 0) > 3" class="card-res-more">
                        + {{ (p.resources?.length || 0) - 3 }} mục tài nguyên khác...
                      </li>
                    </ul>
                  </div>
                </div>

                <!-- Footer: Stock & Price -->
                <div class="wg-acc-foot">
                  <div class="price-container">
                    <div class="price-main">
                      {{ (p.salePrice || p.price) | number:'1.0-0' }}đ
                    </div>
                    <div *ngIf="p.salePrice" class="price-old">
                      {{ p.price | number:'1.0-0' }}đ
                    </div>
                  </div>

                  <!-- Quick Add Cart button -->
                  <button 
                    type="button" 
                    class="btn-cart-quick" 
                    (click)="quickAddToCart($event, p)"
                    title="Thêm vào giỏ">
                    🛒
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Pagination -->
          <div *ngIf="totalPages > 1" class="pagination-bar">
            <button 
              type="button" 
              class="page-btn" 
              [disabled]="currentPage === 0"
              (click)="changePage(currentPage - 1)">
              ← Trang trước
            </button>
            <span class="page-info">
              Trang <strong>{{ currentPage + 1 }}</strong> / {{ totalPages }}
            </span>
            <button 
              type="button" 
              class="page-btn" 
              [disabled]="currentPage >= totalPages - 1"
              (click)="changePage(currentPage + 1)">
              Trang sau →
            </button>
          </div>
        </div>
      </section>
    </main>
  `,
  styles: [`
    .home-main {
      min-height: 80vh;
    }

    /* 1. Hero Section */
    .hero-section {
      padding: 30px 0 20px;
    }
    .hero-banner {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-xl);
      padding: 36px 32px;
      display: grid;
      grid-template-columns: 1fr;
      gap: 32px;
      box-shadow: var(--wg-shadow-card);
      position: relative;
      overflow: hidden;
    }
    @media (min-width: 900px) {
      .hero-banner {
        grid-template-columns: 1.2fr 0.8fr;
        padding: 44px 40px;
        align-items: center;
      }
    }
    .hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      border-radius: var(--wg-radius-pill);
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.5px;
      margin-bottom: 14px;
      border: 1px solid var(--wg-blue-border);
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.3);
      animation: pulse 1.8s infinite;
    }
    @keyframes pulse {
      0% { transform: scale(0.9); opacity: 0.8; }
      50% { transform: scale(1.3); opacity: 1; }
      100% { transform: scale(0.9); opacity: 0.8; }
    }
    .hero-title {
      font-family: var(--wg-font-display);
      font-size: 28px;
      font-weight: 800;
      line-height: 1.3;
      color: var(--wg-ink);
      margin-bottom: 12px;
    }
    @media (min-width: 768px) {
      .hero-title {
        font-size: 36px;
      }
    }
    .gradient-text {
      background: var(--wg-gradient-blue);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hero-desc {
      font-size: 14px;
      color: var(--wg-ink-3);
      line-height: 1.6;
      margin-bottom: 22px;
      max-width: 540px;
    }
    .hero-search-box {
      display: flex;
      align-items: center;
      background: #f8fafc;
      border: 1.5px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      padding: 4px 6px 4px 16px;
      max-width: 480px;
      margin-bottom: 20px;
      transition: var(--wg-transition);
    }
    .hero-search-box:focus-within {
      border-color: var(--wg-blue);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(22, 104, 255, 0.12);
    }
    .hero-search-box input {
      flex: 1;
      height: 38px;
      border: none;
      background: transparent;
      outline: none;
      font-size: 13.5px;
      color: var(--wg-ink);
      padding: 0 8px;
    }
    .hero-features {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .feat-badge {
      font-size: 12px;
      font-weight: 600;
      color: var(--wg-ink-2);
      background: var(--wg-chip-bg);
      padding: 4px 10px;
      border-radius: var(--wg-radius-pill);
    }
    .visual-card {
      position: relative;
      border-radius: var(--wg-radius-lg);
      overflow: hidden;
      box-shadow: 0 18px 42px -12px rgba(22, 104, 255, 0.35);
      aspect-ratio: 16/10;
      background: #0b1120;
      cursor: pointer;
      border: 1.5px solid rgba(56, 189, 248, 0.28);
      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease;
    }
    .visual-card:hover {
      transform: translateY(-4px) scale(1.01);
      box-shadow: 0 24px 48px -12px rgba(99, 102, 241, 0.45);
    }
    .visual-bg-blur {
      position: absolute;
      inset: -12px;
      width: calc(100% + 24px);
      height: calc(100% + 24px);
      object-fit: cover;
      filter: blur(18px) saturate(1.5) brightness(0.55);
      transform: scale(1.1);
      transition: opacity 0.4s ease;
    }
    .gacha-art-stage {
      position: relative;
      z-index: 2;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      justify-content: flex-start;
      padding: 14px 18px;
    }
    .gacha-rarity-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.7px;
      padding: 3px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, rgba(251, 191, 36, 0.25), rgba(245, 158, 11, 0.45));
      border: 1px solid rgba(251, 191, 36, 0.7);
      color: #fef08a;
      backdrop-filter: blur(6px);
      margin-bottom: 8px;
    }
    .gacha-portrait-frame {
      position: relative;
      width: 122px;
      height: 122px;
      border-radius: 18px;
      overflow: hidden;
      border: 2px solid rgba(255, 255, 255, 0.45);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45), 0 0 24px var(--banner-accent, rgba(56, 189, 248, 0.5));
      animation: gachaFloat 3.6s ease-in-out infinite;
    }
    .gacha-portrait-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.45s ease;
    }
    .visual-card:hover .gacha-portrait-img {
      transform: scale(1.08);
    }
    .gacha-holo-sweep {
      position: absolute;
      top: 0;
      left: -120%;
      width: 60%;
      height: 100%;
      background: linear-gradient(110deg, transparent 0%, rgba(255, 255, 255, 0.55) 50%, transparent 100%);
      transform: skewX(-20deg);
      transition: left 0.75s ease;
    }
    .visual-card:hover .gacha-holo-sweep {
      left: 160%;
    }
    .visual-overlay {
      position: absolute;
      z-index: 3;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 18px 20px;
      background: linear-gradient(to top, rgba(7, 11, 23, 0.96) 20%, rgba(7, 11, 23, 0.6) 70%, transparent 100%);
      color: #ffffff;
    }
    .visual-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .autoplay-toggle-btn {
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.3);
      background: rgba(15, 23, 42, 0.65);
      color: #e2e8f0;
      font-size: 10.5px;
      font-weight: 700;
      cursor: pointer;
      backdrop-filter: blur(4px);
      transition: all 0.2s ease;
    }
    .autoplay-toggle-btn:hover {
      background: rgba(56, 189, 248, 0.3);
      border-color: #38bdf8;
    }
    .autoplay-toggle-btn.paused {
      background: rgba(245, 158, 11, 0.25);
      border-color: rgba(251, 191, 36, 0.6);
      color: #fde68a;
    }
    .visual-game-title {
      font-family: var(--wg-font-display);
      font-size: 16px;
      font-weight: 700;
      margin-top: 6px;
    }
    .visual-game-price {
      font-size: 12.5px;
      color: #cbd5e1;
      margin-top: 2px;
    }
    .visual-game-price strong {
      color: #38bdf8;
      font-size: 15px;
    }
    .visual-cta-hint {
      color: #93c5fd;
      font-weight: 600;
      margin-left: 4px;
    }
    .hero-banner-switcher {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-top: 10px;
    }
    .banner-pill {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 6px 8px;
      border-radius: 10px;
      border: 1.5px solid var(--wg-border);
      background: var(--wg-card-bg);
      color: var(--wg-ink-2);
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .banner-pill:hover {
      border-color: var(--wg-blue-border);
      transform: translateY(-2px);
    }
    .banner-pill.active {
      background: var(--wg-gradient-blue);
      border-color: transparent;
      color: #ffffff;
      box-shadow: 0 6px 14px -4px rgba(22, 104, 255, 0.45);
      transform: translateY(-2px);
    }
    .bp-thumb {
      width: 20px;
      height: 20px;
      border-radius: 6px;
      object-fit: cover;
      flex-shrink: 0;
    }

    /* Interactive Toggle Controls */
    .toggle-drawer-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 36px;
      padding: 0 14px;
      border-radius: var(--wg-radius-pill);
      border: 1.5px solid var(--wg-border-input);
      background: var(--wg-card-bg);
      color: var(--wg-ink-2);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.22s ease;
    }
    .toggle-drawer-btn:hover {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .toggle-drawer-btn.active {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .toggle-drawer-btn.accent.active {
      background: var(--wg-gradient-blue);
      border-color: transparent;
      color: #ffffff;
      box-shadow: 0 4px 14px rgba(22, 104, 255, 0.35);
    }
    .drawer-count-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: #ef4444;
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 800;
    }

    /* Sliding Segmented View Mode Toggle */
    .view-mode-toggle {
      position: relative;
      display: inline-grid;
      grid-template-columns: 1fr 1fr;
      padding: 3px;
      border-radius: var(--wg-radius-pill);
      background: var(--wg-chip-bg);
      border: 1px solid var(--wg-border-input);
    }
    .vmt-slider {
      position: absolute;
      top: 3px;
      left: 3px;
      width: calc(50% - 3px);
      height: calc(100% - 6px);
      border-radius: var(--wg-radius-pill);
      background: var(--wg-gradient-blue);
      box-shadow: 0 2px 8px rgba(22, 104, 255, 0.35);
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .vmt-slider.list-pos {
      transform: translateX(100%);
    }
    .vmt-btn {
      position: relative;
      z-index: 1;
      border: none;
      background: transparent;
      padding: 5px 12px;
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-ink-2);
      cursor: pointer;
      white-space: nowrap;
      transition: color 0.2s ease;
    }
    .vmt-btn.active {
      color: #ffffff;
    }

    .quick-toggles-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 14px;
      padding: 10px 14px;
      border-radius: var(--wg-radius);
      background: var(--wg-blue-surface);
      border: 1px solid var(--wg-blue-border-soft);
    }
    .qt-switches {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }

    /* Product List View Mode */
    .product-grid.list-view {
      grid-template-columns: 1fr;
    }
    @media (min-width: 768px) {
      .product-grid.list-view .wg-acc-card {
        flex-direction: row;
        align-items: stretch;
      }
      .product-grid.list-view .wg-acc-thumb {
        width: 240px;
        flex-shrink: 0;
        aspect-ratio: auto;
        min-height: 175px;
      }
      .product-grid.list-view .prod-title {
        min-height: auto;
      }
    }
    .acc-holo-shine {
      position: absolute;
      top: 0;
      left: -120%;
      width: 55%;
      height: 100%;
      background: linear-gradient(105deg, transparent 0%, rgba(255, 255, 255, 0.45) 50%, transparent 100%);
      transform: skewX(-22deg);
      pointer-events: none;
    }
    .wg-acc-card:hover .acc-holo-shine {
      left: 160%;
      transition: left 0.75s ease;
    }
    .wg-acc-card {
      animation: cardFadeSlide 0.28s ease both;
    }

    /* 2. Notice Ticker */
    .notice-ticker-section {
      margin-bottom: 24px;
    }
    .notice-ticker-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--wg-blue-surface);
      border: 1px solid var(--wg-blue-border);
      border-radius: var(--wg-radius-pill);
      padding: 10px 20px;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .notice-ticker-bar:hover {
      background: var(--wg-blue-soft);
      transform: translateY(-1px);
    }
    .ticker-left {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .ticker-label {
      color: var(--wg-blue);
      flex-shrink: 0;
    }
    .ticker-text {
      color: var(--wg-ink-2);
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ticker-btn {
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-blue);
      flex-shrink: 0;
      margin-left: 12px;
    }

    /* 3. Game Section */
    .games-section {
      padding: 30px 0;
    }
    .section-heading-box {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-bottom: 20px;
    }
    @media (min-width: 768px) {
      .section-heading-box {
        flex-direction: row;
        justify-content: space-between;
        align-items: flex-end;
      }
    }
    .section-title {
      font-family: var(--wg-font-display);
      font-size: 22px;
      font-weight: 800;
      color: var(--wg-blue);
      letter-spacing: -0.5px;
    }
    .title-underline {
      width: 48px;
      height: 3px;
      background: var(--wg-blue);
      border-radius: 2px;
      margin-top: 4px;
    }
    .game-toolbar {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .search-pill {
      display: flex;
      align-items: center;
      background: #ffffff;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      padding: 0 14px;
      height: 38px;
    }
    .search-pill input {
      border: none;
      outline: none;
      font-size: 13px;
      padding-left: 8px;
      width: 160px;
    }
    .select-pill {
      height: 38px;
      padding: 0 14px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      font-size: 13px;
      color: var(--wg-ink);
      cursor: pointer;
    }

    /* Alphabet Ribbon */
    .alphabet-ribbon {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .alpha-btn {
      padding: 4px 12px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border);
      background: #ffffff;
      font-size: 12px;
      font-weight: 600;
      color: var(--wg-ink-3);
      cursor: pointer;
      white-space: nowrap;
      transition: var(--wg-transition);
    }
    .alpha-btn:hover {
      border-color: var(--wg-blue-border);
      color: var(--wg-blue);
    }
    .alpha-btn.active {
      background: var(--wg-blue);
      color: #ffffff;
      border-color: var(--wg-blue);
    }

    /* Game Card Grid (WibuGem style with shine sweep reflection) */
    .game-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 14px;
    }
    @media (min-width: 480px) {
      .game-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (min-width: 768px) {
      .game-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    @media (min-width: 1024px) {
      .game-grid {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .game-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: var(--wg-radius-md);
      background: #ffffff;
      border: 1px solid var(--wg-card-border);
      box-shadow: var(--wg-shadow-card);
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .game-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--wg-shadow-hover);
      border-color: var(--wg-blue-border);
    }
    .game-card.active {
      border-color: var(--wg-blue);
      background: var(--wg-blue-surface);
    }

    /* 64x64px thumb with 45deg shine sweep reflection */
    .game-card-thumb {
      position: relative;
      width: 64px;
      height: 64px;
      border-radius: 12px;
      overflow: hidden;
      flex-shrink: 0;
      background: #e2e8f0;
    }
    .game-card-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .game-card-shine {
      position: absolute;
      top: 0;
      left: -100%;
      width: 50%;
      height: 100%;
      background: linear-gradient(
        to right,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0.6) 50%,
        rgba(255, 255, 255, 0) 100%
      );
      transform: skewX(-25deg);
      transition: none;
    }
    .game-card:hover .game-card-shine {
      left: 150%;
      transition: left 0.75s ease-in-out;
    }
    .game-card-body {
      flex: 1;
      min-width: 0;
    }
    .game-name-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 3px;
    }
    .game-name {
      font-size: 14px;
      font-weight: 700;
      color: var(--wg-ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .game-meta {
      font-size: 12px;
      color: var(--wg-ink-3);
    }
    .selected-check {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--wg-blue);
      color: #ffffff;
      font-size: 11px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* 4. Products Section */
    .products-section {
      padding: 40px 0;
    }
    .active-filter-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--wg-blue);
      background: var(--wg-blue-soft);
      padding: 6px 12px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-blue-border);
    }
    .btn-clear-filter {
      background: none;
      border: none;
      color: var(--wg-danger);
      font-weight: 700;
      cursor: pointer;
      font-size: 12px;
    }
    .filter-controls-row {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-bottom: 24px;
    }
    @media (min-width: 768px) {
      .filter-controls-row {
        flex-direction: row;
        justify-content: space-between;
        align-items: center;
      }
    }
    .category-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .btn-cat-pill {
      padding: 8px 16px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border);
      background: #ffffff;
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink-2);
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .btn-cat-pill:hover {
      background: var(--wg-chip-bg);
      border-color: var(--wg-border-hover);
    }
    .btn-cat-pill.active {
      background: var(--wg-blue);
      color: #ffffff;
      border-color: var(--wg-blue);
      box-shadow: 0 4px 12px rgba(22, 104, 255, 0.28);
    }
    .sort-box {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }
    .sort-label {
      color: var(--wg-ink-3);
    }

    /* Product Grid */
    .product-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 18px;
    }
    @media (min-width: 560px) {
      .product-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (min-width: 860px) {
      .product-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    @media (min-width: 1140px) {
      .product-grid {
        grid-template-columns: repeat(4, 1fr);
      }
    }

    /* Product Card (.wg-acc-card) */
    .wg-acc-card {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-lg);
      overflow: hidden;
      box-shadow: 0 2px 12px -8px rgba(30, 40, 80, 0.18);
      display: flex;
      flex-direction: column;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .wg-acc-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 28px -12px rgba(22, 104, 255, 0.28);
      border-color: var(--wg-blue-border);
    }
    .wg-acc-thumb {
      position: relative;
      aspect-ratio: 16/10;
      background: #e2e8f0;
      overflow: hidden;
    }
    .wg-acc-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .wg-acc-card:hover .wg-acc-thumb img {
      transform: scale(1.06);
    }
    .thumb-badges {
      position: absolute;
      top: 8px;
      left: 8px;
      display: flex;
      gap: 6px;
    }
    .thumb-instant {
      position: absolute;
      bottom: 8px;
      left: 8px;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(4px);
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
    }
    .wg-acc-body {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .game-tag {
      font-size: 11px;
      font-weight: 700;
      color: var(--wg-ink-3);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    .prod-title {
      font-family: var(--wg-font-display);
      font-size: 14px;
      font-weight: 700;
      color: var(--wg-ink);
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin-bottom: 10px;
      min-height: 38px;
    }
    .specs-preview {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .spec-tag {
      font-size: 11px;
      background: var(--wg-chip-bg);
      color: var(--wg-ink-2);
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
    }
    .spec-tag.highlight {
      background: var(--wg-cyan-light);
      color: #0e7490;
    }
    .wg-acc-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: auto;
      padding-top: 10px;
      border-top: 1px dashed var(--wg-border);
    }
    .price-container {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }
    .price-main {
      font-size: 17px;
      font-weight: 800;
      color: var(--wg-blue);
      font-family: var(--wg-font-display);
    }
    .price-old {
      font-size: 11px;
      color: var(--wg-ink-muted);
      text-decoration: line-through;
    }
    .btn-cart-quick {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid var(--wg-border);
      background: var(--wg-blue-surface);
      color: var(--wg-blue);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      transition: var(--wg-transition);
    }
    .btn-cart-quick:hover {
      background: var(--wg-blue);
      color: #ffffff;
      transform: scale(1.08);
    }

    /* Loading & Empty */
    .loading-box, .empty-products {
      text-align: center;
      padding: 50px 20px;
    }
    .spinner {
      width: 36px;
      height: 36px;
      border: 3px solid var(--wg-border);
      border-top-color: var(--wg-blue);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 12px;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .empty-icon {
      font-size: 48px;
      margin-bottom: 12px;
    }
    .empty-products h3 {
      font-size: 18px;
      color: var(--wg-ink);
      margin-bottom: 6px;
    }
    .empty-products p {
      font-size: 14px;
      color: var(--wg-ink-3);
      margin-bottom: 18px;
    }

    /* Pagination */
    .pagination-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin-top: 36px;
    }
    .page-btn {
      padding: 8px 18px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border);
      background: #ffffff;
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink);
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .page-btn:hover:not(:disabled) {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .page-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .page-info {
      font-size: 13px;
      color: var(--wg-ink-3);
    }
    .resource-filter-panel {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      padding: 14px 16px;
      margin-bottom: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .rf-top-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .rf-search-wrap {
      flex: 1;
      min-width: 240px;
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f8fafc;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-pill);
      padding: 0 14px;
      height: 38px;
    }
    .rf-search-wrap input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: 13px;
      color: var(--wg-ink);
    }
    .rf-gems-select {
      height: 38px;
    }
    .btn-clear-rf {
      border: 1px solid #fecaca;
      background: #fef2f2;
      color: #dc2626;
      border-radius: var(--wg-radius-pill);
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .rf-facets-wrap {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px dashed #e2e8f0;
    }
    .rf-facet-group {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      flex-wrap: wrap;
    }
    .rf-facet-label {
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-ink-2);
      padding-top: 4px;
      white-space: nowrap;
    }
    .rf-facet-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      flex: 1;
    }
    .rf-chip {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: var(--wg-ink-2);
      border-radius: var(--wg-radius-pill);
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .rf-chip:hover {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .rf-chip.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .rf-chip.weapon.active {
      background: #7c3aed;
      border-color: #7c3aed;
      color: #ffffff;
    }
    .card-resource-list {
      list-style: none;
      margin: 8px 0 10px;
      padding: 8px 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .card-res-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      line-height: 1.35;
    }
    .cr-label {
      color: var(--wg-ink-3);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .cr-val {
      color: var(--wg-ink);
      font-weight: 700;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: right;
    }
    .cr-val.cr-gems { color: #1d4ed8; }
    .cr-val.cr-char { color: #b45309; }
    .cr-val.cr-weapon { color: #6d28d9; }
    .card-res-more {
      font-size: 10px;
      color: var(--wg-blue);
      font-weight: 600;
      text-align: right;
      margin-top: 2px;
    }

    /* GAME-SCOPED VISUAL CHARACTER & WEAPON PICKER (WibuGem Style) */
    .pick-game-hint-btn {
      border: 1px dashed var(--wg-blue-border);
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      padding: 6px 14px;
      border-radius: var(--wg-radius-pill);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .pick-game-hint-btn:hover {
      background: var(--wg-blue);
      color: #ffffff;
      border-style: solid;
    }
    .gacha-picker-panel {
      background: #12151d;
      color: #f1f5f9;
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 16px;
      padding: 18px 20px;
      margin-bottom: 22px;
      box-shadow: 0 18px 42px -16px rgba(15, 23, 42, 0.55);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .gp-top-bar {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .gp-search-wrap {
      position: relative;
      flex: 1;
      min-width: 240px;
    }
    .gp-search-input {
      width: 100%;
      height: 44px;
      padding: 0 36px 0 16px;
      border-radius: 10px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: #232730;
      color: #f8fafc !important;
      font-size: 13.5px;
      outline: none;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .gp-search-input::placeholder {
      color: #8b95a7;
    }
    .gp-search-input:focus {
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
    }
    .gp-search-clear {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      border: none;
      background: none;
      color: #94a3b8;
      cursor: pointer;
      font-size: 13px;
    }
    .gp-top-counter {
      font-size: 13px;
      color: #94a3b8;
      white-space: nowrap;
    }
    .gp-top-counter strong {
      color: #f8fafc;
    }

    .gp-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .gp-section-title {
      font-family: var(--wg-font-display);
      font-size: 14px;
      font-weight: 800;
      color: #f8fafc;
      letter-spacing: 0.2px;
    }
    .gp-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(158px, 1fr));
      gap: 8px;
    }
    .gp-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 10px 6px 7px;
      border-radius: 10px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      background: #1a1e28;
      color: #e2e8f0;
      text-align: left;
      cursor: pointer;
      transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
    }
    .gp-card:hover {
      background: #232938;
      border-color: var(--item-accent, #60a5fa);
      transform: translateY(-2px);
    }
    .gp-card.selected {
      background: rgba(37, 99, 235, 0.22);
      border-color: #3b82f6;
      box-shadow: 0 0 0 1px #3b82f6, 0 6px 18px -6px rgba(59, 130, 246, 0.55);
      color: #ffffff;
    }
    .gp-thumb-frame {
      position: relative;
      width: 44px;
      height: 44px;
      border-radius: 8px;
      overflow: hidden;
      flex-shrink: 0;
      background: linear-gradient(145deg, #2d3446, #181c26);
      border: 1.5px solid rgba(250, 204, 21, 0.55);
    }
    .gp-thumb-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .gp-card.weapon-card .gp-thumb-frame img {
      object-fit: contain;
      padding: 3px;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, rgba(15, 23, 42, 0.9) 100%);
    }
    .gp-rarity-bar {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 4px;
      background: linear-gradient(90deg, #f59e0b, #fde047, #f59e0b);
    }
    .gp-rarity-bar.weapon {
      background: linear-gradient(90deg, #a855f7, #38bdf8, #a855f7);
    }
    .gp-item-name {
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.28;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      flex: 1;
    }
    .gp-selected-tick {
      position: absolute;
      top: -5px;
      right: -5px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #2563eb;
      color: #ffffff;
      font-size: 10px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #12151d;
    }
    .gp-empty-note {
      font-size: 13px;
      color: #94a3b8;
      text-align: center;
      padding: 18px 12px;
      border: 1px dashed rgba(148, 163, 184, 0.22);
      border-radius: 10px;
    }
    .gp-selected-strip {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      padding-top: 8px;
      border-top: 1px dashed rgba(148, 163, 184, 0.18);
    }
    .gps-lbl {
      font-size: 11.5px;
      color: #94a3b8;
      font-weight: 600;
    }
    .gps-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid rgba(59, 130, 246, 0.5);
      background: rgba(37, 99, 235, 0.2);
      color: #93c5fd;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .gps-tag:hover {
      background: rgba(239, 68, 68, 0.25);
      border-color: rgba(239, 68, 68, 0.5);
      color: #fca5a5;
    }
    .gp-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-top: 12px;
      border-top: 1px solid rgba(148, 163, 184, 0.16);
    }
    .gp-foot-left {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .gp-foot-count {
      font-size: 13px;
      color: #cbd5e1;
    }
    .gp-foot-count strong {
      color: #ffffff;
    }
    .gp-foot-hint {
      font-size: 11.5px;
      color: #64748b;
    }
    .gp-foot-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
    .gp-gems-select {
      height: 38px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: #1f2430;
      color: #e2e8f0 !important;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .gp-btn-clear {
      height: 38px;
      padding: 0 16px;
      border-radius: 9px;
      border: 1px solid rgba(148, 163, 184, 0.3);
      background: #1e232f;
      color: #e2e8f0;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .gp-btn-clear:hover:not(:disabled) {
      border-color: #f87171;
      color: #fca5a5;
    }
    .gp-btn-clear:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .gp-btn-search {
      height: 38px;
      padding: 0 22px;
      border-radius: 9px;
      border: none;
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 6px 18px -4px rgba(37, 99, 235, 0.55);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .gp-btn-search:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 22px -4px rgba(59, 130, 246, 0.7);
    }
  `]
})
export class HomeComponent implements OnInit, OnDestroy {
  @Output() openDetail = new EventEmitter<ProductResponse>();
  @Output() openAnnouncement = new EventEmitter<void>();

  // Interactive Gacha Hero Banners
  readonly heroBanners = [
    {
      slug: 'wuthering-waves',
      game: 'Wuthering Waves',
      shortName: 'WuWa',
      tag: 'RESONANCE 4.0',
      badge: 'HOT TRENDING',
      title: 'Wuthering Waves · Jiyan & Yinlin UL50',
      priceText: '45.000đ',
      image: '/images/games/wuthering-waves.png',
      accent: 'rgba(6, 182, 212, 0.65)'
    },
    {
      slug: 'genshin-impact',
      game: 'Genshin Impact',
      shortName: 'Genshin',
      tag: 'ELECTRO ARCHON',
      badge: 'ENDGAME VIP',
      title: 'Genshin Impact · AR58 C2 Raiden + Furina',
      priceText: '680.000đ',
      image: '/images/games/genshin-impact.png',
      accent: 'rgba(168, 85, 247, 0.65)'
    },
    {
      slug: 'honkai-star-rail',
      game: 'Honkai: Star Rail',
      shortName: 'Star Rail',
      tag: 'ASTRAL EXPRESS',
      badge: 'FULL META',
      title: 'Honkai: Star Rail · TB65 Clear MoC 12',
      priceText: '1.490.000đ',
      image: '/images/games/honkai-star-rail.png',
      accent: 'rgba(236, 72, 153, 0.65)'
    },
    {
      slug: 'zenless-zone-zero',
      game: 'Zenless Zone Zero',
      shortName: 'ZZZ',
      tag: 'NEW ERIDU',
      badge: 'REROLL S-RANK',
      title: 'Zenless Zone Zero · Acc Starter S-Rank',
      priceText: '99.000đ',
      image: '/images/games/zenless-zone-zero.png',
      accent: 'rgba(245, 158, 11, 0.65)'
    }
  ];
  activeHeroIndex = 0;
  heroAutoPlay = true;
  private heroTimer?: ReturnType<typeof setInterval>;

  private readonly gachaSlugs = new Set([
    'genshin-impact',
    'wuthering-waves',
    'honkai-star-rail',
    'zenless-zone-zero',
    'arknights-endfield',
    'blue-archive',
    'honkai-impact-3rd',
    'punishing-gray-raven',
    'fate-grand-order',
    'arknights',
    'azur-lane'
  ]);

  // Interactive UI Toggles
  onlyGachaGames = false;
  showAlphabetBar = false;
  showResourceDrawer = false;
  onlySaleProducts = false;
  showCardResources = true;
  productViewMode: 'grid' | 'list' = 'grid';

  // Data
  games: GameResponse[] = [];
  filteredGames: GameResponse[] = [];
  categories: CategoryResponse[] = [];
  products: ProductResponse[] = [];

  // Filters & State
  gameSearchKeyword = '';
  gameSort = 'DEFAULT';
  selectedAlpha = 'ALL';
  selectedGameId?: number;
  selectedCategoryId?: number;
  productKeyword = '';
  resourceTermsInput = '';
  facetSearchKeyword = '';
  selectedFacetTerms: string[] = [];
  readonly maxFacetSelections = 10;
  minGems?: number;
  resourceFacets: ProductResourceFacets = { characters: [], weapons: [] };
  characterVisuals: FacetVisualInfo[] = [];
  weaponVisuals: FacetVisualInfo[] = [];
  loadingFacets = false;
  productSort: ProductSortOption = 'latest';

  // Pagination
  currentPage = 0;
  pageSize = 12;
  totalElements = 0;
  totalPages = 1;
  loadingProducts = false;

  alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  defaultCover = '/images/games/wuthering-waves.png';

  get activeHeroBanner() {
    return this.heroBanners[this.activeHeroIndex] || this.heroBanners[0];
  }

  constructor(
    private gameService: GameApiService,
    private catService: CategoryApiService,
    private productService: ProductApiService,
    private cartService: CartService,
    private toast: ToastService,
    private visualAssetService: VisualAssetApiService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.startHeroAutoPlay();
    this.visualAssetService.loadAllCustomAssets().subscribe(() => {
      if (this.selectedGameId && (this.characterVisuals.length > 0 || this.weaponVisuals.length > 0)) {
        this.rebuildVisualFacetsFromCurrent();
      }
    });
    this.loadGames();
    this.loadCategories();
    this.route.queryParams.subscribe(params => {
      const gameIdParam = params['gameId'];
      const qParam = params['q'];

      if (gameIdParam !== undefined) {
        const parsedId = Number(gameIdParam);
        this.selectedGameId = Number.isNaN(parsedId) ? undefined : parsedId;
        this.showResourceDrawer = !!this.selectedGameId;
      }
      if (qParam !== undefined) {
        this.productKeyword = qParam;
      }

      this.currentPage = 0;
      this.loadResourceFacets();
      this.loadProducts();

      if (gameIdParam !== undefined || qParam !== undefined) {
        setTimeout(() => {
          const el = document.getElementById('products-section');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }, 120);
      }
    });
  }

  loadGames(): void {
    this.gameService.getActiveGames('', 0, 50).subscribe({
      next: res => {
        this.games = res.data?.content || [];
        this.filterGames();
      },
      error: err => {
        this.toast.error(err.message || 'Không thể tải danh sách game.');
      }
    });
  }

  loadCategories(): void {
    this.catService.getActiveCategories().subscribe({
      next: res => {
        this.categories = res.data || [];
      },
      error: err => {
        this.toast.error(err.message || 'Không thể tải danh mục.');
      }
    });
  }

  loadResourceFacets(): void {
    if (!this.selectedGameId) {
      this.resourceFacets = { characters: [], weapons: [] };
      this.characterVisuals = [];
      this.weaponVisuals = [];
      this.loadingFacets = false;
      return;
    }
    this.loadingFacets = true;
    this.productService.getResourceFacets(this.selectedGameId).subscribe({
      next: res => {
        this.loadingFacets = false;
        this.resourceFacets = res.data || { characters: [], weapons: [] };
        this.rebuildVisualFacetsFromCurrent();
      },
      error: () => {
        this.loadingFacets = false;
        this.resourceFacets = { characters: [], weapons: [] };
        this.characterVisuals = [];
        this.weaponVisuals = [];
      }
    });
  }

  private rebuildVisualFacetsFromCurrent(): void {
    const activeGame = this.games.find(g => g.id === this.selectedGameId);
    const activeMeta = getGameFilterMeta(activeGame?.slug, activeGame?.name);
    this.characterVisuals = activeMeta.hideCharacters
      ? []
      : (this.resourceFacets.characters || []).map(name =>
          resolveFacetVisual(name, 'character', activeGame?.slug)
        );
    this.weaponVisuals = activeMeta.hideWeapons
      ? []
      : (this.resourceFacets.weapons || []).map(name =>
          resolveFacetVisual(name, 'weapon', activeGame?.slug)
        );
    enrichGameFacetVisuals(activeGame?.slug, this.characterVisuals, this.weaponVisuals);
  }

  getActiveGameMeta(): GameFilterMeta {
    const game = this.games.find(g => g.id === this.selectedGameId);
    return getGameFilterMeta(game?.slug, game?.name);
  }

  getFilteredCharacterVisuals(): FacetVisualInfo[] {
    if (this.getActiveGameMeta().hideCharacters) return [];
    const kw = this.facetSearchKeyword.trim().toLowerCase();
    if (!kw) return this.characterVisuals;
    return this.characterVisuals.filter(c => c.name.toLowerCase().includes(kw));
  }

  getFilteredWeaponVisuals(): FacetVisualInfo[] {
    if (this.getActiveGameMeta().hideWeapons) return [];
    const kw = this.facetSearchKeyword.trim().toLowerCase();
    if (!kw) return this.weaponVisuals;
    return this.weaponVisuals.filter(w => w.name.toLowerCase().includes(kw));
  }

  getGameCover(slug?: string, coverUrl?: string): string {
    return resolveGameCoverUrl(slug, coverUrl, this.defaultCover);
  }

  onGameCoverError(event: Event, slug?: string): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;
    const fallback = getGameCoverFallback(slug, this.defaultCover);
    if (img.src !== fallback && !img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }

  onFacetImgError(event: Event, fallbackUrl: string): void {
    const img = event.target as HTMLImageElement | null;
    if (img && img.src !== fallbackUrl) {
      img.src = fallbackUrl;
    }
  }

  scrollToGames(): void {
    const el = document.getElementById('games-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  applyVisualPickerSearch(): void {
    this.currentPage = 0;
    this.loadProducts();
    const el = document.getElementById('products-grid-anchor');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private getCombinedResourceTerms(): string | undefined {
    const manual = this.resourceTermsInput
      .split(/[,;|]/)
      .map(s => s.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...manual, ...this.selectedFacetTerms]));
    return merged.length > 0 ? merged.join(', ') : undefined;
  }

  loadProducts(): void {
    this.loadingProducts = true;
    this.productService.getActiveProducts(
      this.selectedGameId,
      this.selectedCategoryId,
      this.productKeyword,
      this.currentPage,
      this.pageSize,
      this.productSort,
      this.getCombinedResourceTerms(),
      this.minGems
    ).subscribe({
      next: res => {
        this.loadingProducts = false;
        this.products = res.data?.content || [];
        this.currentPage = res.data?.page || 0;
        this.totalElements = res.data?.totalElements || 0;
        this.totalPages = res.data?.totalPages || 1;
      },
      error: err => {
        this.loadingProducts = false;
        this.products = [];
        this.toast.error(err.message || 'Không thể tải danh sách sản phẩm.');
      }
    });
  }

  ngOnDestroy(): void {
    this.stopHeroAutoPlay();
  }

  private startHeroAutoPlay(): void {
    this.stopHeroAutoPlay();
    if (!this.heroAutoPlay) return;
    this.heroTimer = setInterval(() => {
      this.activeHeroIndex = (this.activeHeroIndex + 1) % this.heroBanners.length;
    }, 4500);
  }

  private stopHeroAutoPlay(): void {
    if (this.heroTimer) {
      clearInterval(this.heroTimer);
      this.heroTimer = undefined;
    }
  }

  switchHeroBanner(index: number): void {
    this.activeHeroIndex = index;
    if (this.heroAutoPlay) {
      this.startHeroAutoPlay();
    }
  }

  toggleHeroAutoPlay(event: Event): void {
    event.stopPropagation();
    this.heroAutoPlay = !this.heroAutoPlay;
    if (this.heroAutoPlay) {
      this.startHeroAutoPlay();
    } else {
      this.stopHeroAutoPlay();
    }
  }

  selectBannerGame(slug: string): void {
    const matched = this.games.find(g => g.slug === slug);
    if (matched) {
      this.selectedGameId = matched.id;
      this.selectedFacetTerms = [];
      this.facetSearchKeyword = '';
      this.showResourceDrawer = true;
      this.currentPage = 0;
      this.loadResourceFacets();
      this.loadProducts();
    }
    const el = document.getElementById('products-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  getDisplayedProducts(): ProductResponse[] {
    if (!this.onlySaleProducts) return this.products;
    return this.products.filter(p => !!p.salePrice && p.salePrice < p.price);
  }

  getActiveResourceFilterCount(): number {
    let count = this.selectedFacetTerms.length;
    if (this.resourceTermsInput.trim()) count += 1;
    if (this.minGems) count += 1;
    return count;
  }

  filterGames(): void {
    let result = [...this.games];

    if (this.onlyGachaGames) {
      result = result.filter(g => this.gachaSlugs.has(g.slug));
    }

    if (this.gameSearchKeyword.trim()) {
      const kw = this.gameSearchKeyword.toLowerCase().trim();
      result = result.filter(g => g.name.toLowerCase().includes(kw));
    }

    if (this.selectedAlpha !== 'ALL') {
      result = result.filter(g => g.name.toUpperCase().startsWith(this.selectedAlpha));
    }

    this.filteredGames = result;
    this.sortGames();
  }

  sortGames(): void {
    switch (this.gameSort) {
      case 'NAME_ASC':
        this.filteredGames.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'NAME_DESC':
        this.filteredGames.sort((a, b) => b.name.localeCompare(a.name));
        break;
      default:
        break;
    }
  }

  selectAlpha(char: string): void {
    this.selectedAlpha = char;
    this.filterGames();
  }

  selectGame(gameId: number): void {
    if (this.selectedGameId === gameId) {
      this.selectedGameId = undefined; // toggle off
      this.showResourceDrawer = false;
    } else {
      this.selectedGameId = gameId;
      this.showResourceDrawer = true;
    }
    this.selectedFacetTerms = [];
    this.facetSearchKeyword = '';
    this.minGems = undefined;
    this.currentPage = 0;
    this.loadResourceFacets();
    this.loadProducts();

    // Smooth scroll down to products section
    const el = document.getElementById('products-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  clearGameFilter(): void {
    this.selectedGameId = undefined;
    this.showResourceDrawer = false;
    this.selectedFacetTerms = [];
    this.facetSearchKeyword = '';
    this.minGems = undefined;
    this.currentPage = 0;
    this.loadResourceFacets();
    this.loadProducts();
  }

  applyResourceFilter(): void {
    this.currentPage = 0;
    this.loadProducts();
  }

  toggleFacetTerm(term: string): void {
    const idx = this.selectedFacetTerms.findIndex(t => t.toLowerCase() === term.toLowerCase());
    if (idx >= 0) {
      this.selectedFacetTerms.splice(idx, 1);
    } else {
      if (this.selectedFacetTerms.length >= this.maxFacetSelections) {
        this.toast.info(`Bạn chỉ có thể chọn tối đa ${this.maxFacetSelections} nhân vật / vũ khí cùng lúc.`);
        return;
      }
      this.selectedFacetTerms.push(term);
    }
    this.currentPage = 0;
    this.loadProducts();
  }

  isFacetSelected(term: string): boolean {
    return this.selectedFacetTerms.some(t => t.toLowerCase() === term.toLowerCase());
  }

  hasActiveResourceFilters(): boolean {
    return !!(this.resourceTermsInput.trim() || this.selectedFacetTerms.length > 0 || this.minGems);
  }

  clearResourceFilters(): void {
    this.resourceTermsInput = '';
    this.facetSearchKeyword = '';
    this.selectedFacetTerms = [];
    this.minGems = undefined;
    this.currentPage = 0;
    this.loadProducts();
  }

  getCardResources(product: ProductResponse): ProductResourceItem[] {
    return (product.resources || []).slice(0, 3);
  }

  getResourceIcon(key: string): string {
    switch (key) {
      case 'gems': return '💎';
      case 'pulls': return '🎫';
      case 'characters': return '⭐';
      case 'weapons': return '⚔️';
      case 'map_progress': return '🗺️';
      case 'level': return '📈';
      case 'pity': return '🎯';
      default: return '🔖';
    }
  }

  formatCardResource(r: ProductResourceItem): string {
    return r.value.length > 34 ? r.value.slice(0, 34) + '…' : r.value;
  }

  getSelectedGameName(): string {
    const found = this.games.find(g => g.id === this.selectedGameId);
    return found ? found.name : '';
  }

  selectCategory(catId?: number): void {
    this.selectedCategoryId = catId;
    this.currentPage = 0;
    this.loadProducts();
  }

  resetAllFilters(): void {
    this.selectedGameId = undefined;
    this.showResourceDrawer = false;
    this.selectedCategoryId = undefined;
    this.productKeyword = '';
    this.resourceTermsInput = '';
    this.facetSearchKeyword = '';
    this.selectedFacetTerms = [];
    this.minGems = undefined;
    this.onlySaleProducts = false;
    this.productSort = 'latest';
    this.currentPage = 0;
    this.loadResourceFacets();
    this.loadProducts();
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.loadProducts();
  }

  getDiscountPercent(price: number, salePrice?: number): number {
    if (!salePrice || salePrice >= price) return 0;
    return Math.round(((price - salePrice) / price) * 100);
  }

  quickAddToCart(event: Event, product: ProductResponse): void {
    event.stopPropagation();
    this.cartService.addToCart(product.id, product.name, 1);
  }
}
