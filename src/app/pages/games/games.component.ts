import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { GameApiService } from '../../core/services/game-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { ToastService } from '../../core/services/toast.service';
import { CategoryResponse, GameResponse } from '../../core/models/catalog.model';
import { ProductResponse } from '../../core/models/product.model';
import { getGameCoverFallback, resolveGameCoverUrl } from '../../core/utils/gacha-visual-catalog.util';

@Component({
  selector: 'app-games',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="games-page">
      <div class="wg-container">
        <!-- Breadcrumb -->
        <nav class="breadcrumb-bar" aria-label="Breadcrumb">
          <a routerLink="/" class="crumb-link">Trang chủ</a>
          <span class="crumb-sep">/</span>
          <span class="crumb-current">Danh mục game</span>
        </nav>

        <!-- Page Hero / Search Header -->
        <section class="games-hero">
          <div class="games-hero-top">
            <div>
              <div class="hero-pill">
                <span>🎮 KHO GAME WIBUGEM</span>
                <span class="dot-sep">•</span>
                <span>{{ games.length }} TỰA GAME ĐANG HOẠT ĐỘNG</span>
              </div>
              <h1 class="page-title">Danh Mục Tất Cả Game</h1>
              <p class="page-subtitle">
                Khám phá toàn bộ các tựa game đang có tại WibuGem. Tìm kiếm nhanh hoặc lọc theo nhà phát hành, danh mục sản phẩm và bảng chữ cái.
              </p>
            </div>
          </div>

          <!-- Search & Sort Controls -->
          <div class="search-sort-bar">
            <div class="search-input-wrap">
              <span class="search-icon">🔍</span>
              <input
                type="text"
                [(ngModel)]="searchKeyword"
                (input)="applyFilters()"
                placeholder="Tìm kiếm game theo tên, nhà phát hành, mô tả..."
                class="search-input" />
              <button
                *ngIf="searchKeyword"
                type="button"
                class="btn-clear"
                (click)="clearSearch()"
                aria-label="Xóa tìm kiếm">
                ✕
              </button>
            </div>

            <div class="sort-wrap">
              <label class="wg-switch purple">
                <input type="checkbox" [(ngModel)]="onlyGacha" (ngModelChange)="applyFilters()" />
                <span class="wg-switch-track"><span class="wg-switch-thumb"></span></span>
                <span>✨ Chỉ Game Gacha</span>
              </label>

              <button
                type="button"
                class="games-filter-toggle-btn"
                [class.active]="showFilterPanel"
                (click)="showFilterPanel = !showFilterPanel">
                <span>🎛️ Bộ lọc nâng cao</span>
                <span class="wg-chevron" [class.rotated]="showFilterPanel">▾</span>
              </button>

              <div class="g-view-toggle">
                <span class="gvt-slider" [class.list-pos]="viewMode === 'list'"></span>
                <button type="button" class="gvt-btn" [class.active]="viewMode === 'grid'" (click)="viewMode = 'grid'">⊞ Lưới</button>
                <button type="button" class="gvt-btn" [class.active]="viewMode === 'list'" (click)="viewMode = 'list'">☰ Danh sách</button>
              </div>

              <select [(ngModel)]="sortBy" (change)="applyFilters()" class="select-pill">
                <option value="DEFAULT">Mặc định</option>
                <option value="NAME_ASC">Tên: A - Z</option>
                <option value="NAME_DESC">Tên: Z - A</option>
              </select>
            </div>
          </div>
        </section>

        <!-- Collapsible Classification / Filter Panel (Database-driven) -->
        <div class="wg-collapse" [class.open]="showFilterPanel">
          <div class="wg-collapse-inner">
            <section class="filter-panel">
          <!-- Category Classification (product_categories) -->
          <div class="filter-group" *ngIf="categories.length > 0">
            <div class="filter-group-label">🗂️ Danh mục sản phẩm</div>
            <div class="filter-pills">
              <button
                type="button"
                class="filter-pill"
                [class.active]="!selectedCategoryId"
                (click)="selectCategory(undefined)">
                Tất cả ({{ games.length }})
              </button>
              <button
                type="button"
                *ngFor="let cat of categories"
                class="filter-pill"
                [class.active]="selectedCategoryId === cat.id"
                (click)="selectCategory(cat.id)">
                {{ cat.name }} ({{ getCategoryGameCount(cat.id) }})
              </button>
            </div>
          </div>

          <!-- Product Type Classification (products.product_type) -->
          <div class="filter-group" *ngIf="productTypes.length > 0">
            <div class="filter-group-label">🏷️ Loại hình</div>
            <div class="filter-pills">
              <button
                type="button"
                class="filter-pill"
                [class.active]="selectedType === 'ALL'"
                (click)="selectType('ALL')">
                Tất cả
              </button>
              <button
                type="button"
                *ngFor="let t of productTypes"
                class="filter-pill"
                [class.active]="selectedType === t.code"
                (click)="selectType(t.code)">
                {{ t.label }} ({{ t.count }})
              </button>
            </div>
          </div>

          <!-- Publisher Classification (games.publisher) -->
          <div class="filter-group" *ngIf="publishers.length > 0">
            <div class="filter-group-label">🏢 Nhà phát hành</div>
            <div class="filter-pills">
              <button
                type="button"
                class="filter-pill"
                [class.active]="selectedPublisher === 'ALL'"
                (click)="selectPublisher('ALL')">
                Tất cả ({{ games.length }})
              </button>
              <button
                type="button"
                *ngFor="let pub of publishers"
                class="filter-pill"
                [class.active]="selectedPublisher === pub.name"
                (click)="selectPublisher(pub.name)">
                {{ pub.name }} ({{ pub.count }})
              </button>
            </div>
          </div>

          <!-- Platform Classification (products.platform) -->
          <div class="filter-group" *ngIf="platforms.length > 0">
            <div class="filter-group-label">💻 Nền tảng</div>
            <div class="filter-pills">
              <button
                type="button"
                class="filter-pill"
                [class.active]="selectedPlatform === 'ALL'"
                (click)="selectPlatform('ALL')">
                Tất cả
              </button>
              <button
                type="button"
                *ngFor="let pf of platforms"
                class="filter-pill"
                [class.active]="selectedPlatform === pf.name"
                (click)="selectPlatform(pf.name)">
                {{ pf.name }} ({{ pf.count }})
              </button>
            </div>
          </div>

          <!-- Alphabet Ribbon -->
          <div class="filter-group">
            <div class="filter-group-label">🔤 Lọc theo chữ cái</div>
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
        </section>
          </div>
        </div>

        <!-- Result Summary Bar -->
        <div class="result-bar">
          <div class="result-count">
            Hiển thị <strong>{{ filteredGames.length }}</strong> / {{ games.length }} tựa game
          </div>
          <button
            *ngIf="hasActiveFilters()"
            type="button"
            class="btn-reset"
            (click)="resetFilters()">
            ↺ Đặt lại bộ lọc
          </button>
        </div>

        <!-- Loading State -->
        <div *ngIf="loading" class="loading-box">
          <div class="spinner"></div>
          <p>Đang tải danh sách tất cả game...</p>
        </div>

        <!-- Empty State -->
        <div *ngIf="!loading && filteredGames.length === 0" class="empty-box">
          <div class="empty-icon">🎮</div>
          <h3>Không tìm thấy tựa game phù hợp</h3>
          <p>Hãy thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ danh sách game đang có.</p>
          <button type="button" class="btn-pill btn-pill-primary" (click)="resetFilters()">
            Xem tất cả game
          </button>
        </div>

        <!-- Games Grid / List -->
        <div *ngIf="!loading && filteredGames.length > 0" class="all-games-grid" [class.list-view]="viewMode === 'list'">
          <article
            *ngFor="let g of filteredGames"
            class="game-catalog-card"
            (click)="openGameProducts(g)">
            <div class="card-thumb">
              <img
                [src]="getGameCover(g)"
                [alt]="g.name"
                loading="lazy"
                referrerpolicy="no-referrer"
                (error)="onGameCoverError($event, g.slug)" />
              <div class="card-shine"></div>
              <span class="publisher-badge">{{ g.publisher || 'GameHub' }}</span>
            </div>

            <div class="card-body">
              <h2 class="game-title" [title]="g.name">{{ g.name }}</h2>
              <p class="game-desc">
                {{ g.description || 'Khám phá tài khoản reroll, acc VIP và dịch vụ nạp game giá tốt.' }}
              </p>

              <div class="card-footer">
                <span class="product-count" *ngIf="getProductCount(g.id) > 0; else exploreLabel">
                  📦 {{ getProductCount(g.id) }} sản phẩm
                </span>
                <ng-template #exploreLabel>
                  <span class="product-count muted">✨ Sẵn sàng</span>
                </ng-template>
                <span class="cta-link">Xem tài khoản →</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </main>
  `,
  styles: [`
    .games-page {
      padding: 24px 0 60px;
      min-height: 80vh;
    }

    /* Breadcrumb */
    .breadcrumb-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--wg-ink-3);
      margin-bottom: 16px;
    }
    .crumb-link {
      color: var(--wg-ink-2);
      font-weight: 500;
      transition: var(--wg-transition);
    }
    .crumb-link:hover {
      color: var(--wg-blue);
    }
    .crumb-current {
      color: var(--wg-blue);
      font-weight: 600;
    }

    /* Hero / Search Header */
    .games-hero {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-xl);
      padding: 28px 28px 24px;
      box-shadow: var(--wg-shadow-card);
      margin-bottom: 20px;
    }
    .hero-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      border-radius: var(--wg-radius-pill);
      background: var(--wg-blue-soft);
      border: 1px solid var(--wg-blue-border);
      color: var(--wg-blue);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.4px;
      margin-bottom: 12px;
    }
    .page-title {
      font-family: var(--wg-font-display);
      font-size: 28px;
      font-weight: 800;
      color: var(--wg-ink);
      margin-bottom: 8px;
    }
    .page-subtitle {
      font-size: 14px;
      color: var(--wg-ink-3);
      max-width: 680px;
      margin-bottom: 20px;
    }

    .search-sort-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .search-input-wrap {
      flex: 1;
      min-width: 260px;
      display: flex;
      align-items: center;
      background: #f8fafc;
      border: 1.5px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      padding: 0 14px;
      height: 44px;
      transition: var(--wg-transition);
    }
    .search-input-wrap:focus-within {
      background: #ffffff;
      border-color: var(--wg-blue);
      box-shadow: 0 0 0 3px rgba(22, 104, 255, 0.12);
    }
    .search-icon {
      font-size: 15px;
      margin-right: 10px;
    }
    .search-input {
      flex: 1;
      border: none;
      background: transparent;
      outline: none;
      font-size: 14px;
      color: var(--wg-ink);
    }
    .btn-clear {
      border: none;
      background: var(--wg-chip-bg);
      color: var(--wg-ink-3);
      width: 22px;
      height: 22px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .btn-clear:hover {
      background: var(--wg-chip-hover);
      color: var(--wg-ink);
    }

    .sort-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .sort-label {
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink-3);
    }
    .select-pill {
      height: 44px;
      padding: 0 16px;
      border-radius: var(--wg-radius-pill);
      border: 1.5px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink);
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      outline: none;
    }
    .select-pill:focus {
      border-color: var(--wg-blue);
    }

    /* Filter Panel */
    .filter-panel {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-lg);
      padding: 20px 24px;
      margin-bottom: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .filter-group-label {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--wg-ink-2);
      margin-bottom: 10px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .filter-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .filter-pill {
      padding: 7px 14px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border-input);
      background: #f8fafc;
      color: var(--wg-ink-2);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .filter-pill:hover {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
      background: var(--wg-blue-surface);
    }
    .filter-pill.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
      box-shadow: 0 4px 12px -4px rgba(22, 104, 255, 0.45);
    }

    .alphabet-ribbon {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .alpha-btn {
      min-width: 34px;
      height: 32px;
      padding: 0 10px;
      border-radius: var(--wg-radius-sm);
      border: 1px solid var(--wg-border);
      background: #ffffff;
      color: var(--wg-ink-2);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .alpha-btn:hover {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .alpha-btn.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }

    /* Result Bar */
    .result-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 18px;
      font-size: 13.5px;
      color: var(--wg-ink-3);
    }
    .result-count strong {
      color: var(--wg-ink);
    }
    .btn-reset {
      border: 1px solid var(--wg-blue-border);
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      padding: 6px 14px;
      border-radius: var(--wg-radius-pill);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .btn-reset:hover {
      background: var(--wg-blue);
      color: #ffffff;
    }

    /* Games Grid */
    .all-games-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }
    .game-catalog-card {
      background: #ffffff;
      border: 1px solid var(--wg-card-border);
      border-radius: var(--wg-radius-lg);
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      box-shadow: var(--wg-shadow-card);
      transition: var(--wg-transition);
    }
    .game-catalog-card:hover {
      transform: translateY(-4px);
      border-color: var(--wg-blue-border);
      box-shadow: var(--wg-shadow-hover);
    }
    .card-thumb {
      position: relative;
      aspect-ratio: 16 / 9;
      background: #0f172a;
      overflow: hidden;
    }
    .card-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.35s ease;
    }
    .game-catalog-card:hover .card-thumb img {
      transform: scale(1.06);
    }
    .card-shine {
      position: absolute;
      inset: 0;
      background: linear-gradient(125deg, transparent 35%, rgba(255, 255, 255, 0.25) 50%, transparent 65%);
      transform: translateX(-100%);
      transition: transform 0.6s ease;
      pointer-events: none;
    }
    .game-catalog-card:hover .card-shine {
      transform: translateX(100%);
    }
    .publisher-badge {
      position: absolute;
      top: 10px;
      left: 10px;
      padding: 4px 10px;
      border-radius: var(--wg-radius-pill);
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(6px);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
    }
    .card-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .game-title {
      font-family: var(--wg-font-display);
      font-size: 16.5px;
      font-weight: 700;
      color: var(--wg-ink);
      margin-bottom: 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .game-desc {
      font-size: 13px;
      color: var(--wg-ink-3);
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin-bottom: 14px;
      flex: 1;
    }
    .card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 12px;
      border-top: 1px solid var(--wg-border);
      font-size: 12.5px;
    }
    .product-count {
      font-weight: 600;
      color: var(--wg-ink-2);
    }
    .product-count.muted {
      color: var(--wg-ink-3);
    }
    .cta-link {
      font-weight: 700;
      color: var(--wg-blue);
    }

    /* Loading & Empty */
    .loading-box, .empty-box {
      text-align: center;
      padding: 56px 20px;
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-lg);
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
    .empty-box h3 {
      font-size: 18px;
      color: var(--wg-ink);
      margin-bottom: 6px;
    }
    .empty-box p {
      font-size: 14px;
      color: var(--wg-ink-3);
      margin-bottom: 18px;
    }

    .games-filter-toggle-btn {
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
    .games-filter-toggle-btn:hover {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .games-filter-toggle-btn.active {
      background: var(--wg-gradient-blue);
      border-color: transparent;
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(22, 104, 255, 0.3);
    }
    .g-view-toggle {
      position: relative;
      display: inline-grid;
      grid-template-columns: 1fr 1fr;
      padding: 3px;
      border-radius: var(--wg-radius-pill);
      background: var(--wg-chip-bg);
      border: 1px solid var(--wg-border-input);
    }
    .gvt-slider {
      position: absolute;
      top: 3px;
      left: 3px;
      width: calc(50% - 3px);
      height: calc(100% - 6px);
      border-radius: var(--wg-radius-pill);
      background: var(--wg-gradient-blue);
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gvt-slider.list-pos {
      transform: translateX(100%);
    }
    .gvt-btn {
      position: relative;
      z-index: 1;
      border: none;
      background: transparent;
      padding: 5px 11px;
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-ink-2);
      cursor: pointer;
      white-space: nowrap;
    }
    .gvt-btn.active {
      color: #ffffff;
    }
    .all-games-grid.list-view {
      grid-template-columns: 1fr;
    }
    @media (min-width: 680px) {
      .all-games-grid.list-view .game-catalog-card {
        flex-direction: row;
        align-items: stretch;
      }
      .all-games-grid.list-view .card-thumb {
        width: 220px;
        flex-shrink: 0;
        aspect-ratio: auto;
        min-height: 150px;
      }
    }

    @media (max-width: 640px) {
      .games-hero {
        padding: 20px 16px;
      }
      .page-title {
        font-size: 22px;
      }
      .filter-panel {
        padding: 16px;
      }
    }
  `]
})
export class GamesComponent implements OnInit {
  games: GameResponse[] = [];
  filteredGames: GameResponse[] = [];
  categories: CategoryResponse[] = [];
  publishers: { name: string; count: number }[] = [];
  productTypes: { code: string; label: string; count: number }[] = [];
  platforms: { name: string; count: number }[] = [];

  // Maps gameId -> Set of categoryIds / types / platforms & product count from DB
  private gameCategoryMap = new Map<number, Set<number>>();
  private gameTypeMap = new Map<number, Set<string>>();
  private gamePlatformMap = new Map<number, Set<string>>();
  private gameProductCountMap = new Map<number, number>();
  private categoryGameCountMap = new Map<number, number>();

  searchKeyword = '';
  sortBy: 'DEFAULT' | 'NAME_ASC' | 'NAME_DESC' = 'DEFAULT';
  selectedPublisher = 'ALL';
  selectedCategoryId?: number;
  selectedType = 'ALL';
  selectedPlatform = 'ALL';
  selectedAlpha = 'ALL';
  onlyGacha = false;
  showFilterPanel = true;
  viewMode: 'grid' | 'list' = 'grid';
  loading = false;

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

  alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  defaultCover = '/images/games/wuthering-waves.png';

  constructor(
    private gameService: GameApiService,
    private categoryService: CategoryApiService,
    private productService: ProductApiService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadAllData();
  }

  private loadAllData(): void {
    this.loading = true;

    const allGames$ = this.gameService.getActiveGames('', 0, 50).pipe(
      switchMap(firstPage => {
        const firstItems = firstPage.data?.content || [];
        const totalPages = firstPage.data?.totalPages || 1;
        if (totalPages <= 1) {
          return of(firstItems);
        }
        const restCalls = [];
        for (let p = 1; p < totalPages; p++) {
          restCalls.push(
            this.gameService.getActiveGames('', p, 50).pipe(
              catchError(() => of(null))
            )
          );
        }
        return forkJoin(restCalls).pipe(
          switchMap(pages => {
            const combined = [...firstItems];
            for (const pg of pages) {
              if (pg?.data?.content) {
                combined.push(...pg.data.content);
              }
            }
            return of(combined);
          })
        );
      })
    );

    const categories$ = this.categoryService.getActiveCategories().pipe(
      catchError(() => of({ success: true, message: '', data: [] as CategoryResponse[] }))
    );

    const products$ = this.productService.getActiveProducts(undefined, undefined, undefined, 0, 50).pipe(
      switchMap(firstPage => {
        const firstItems = firstPage.data?.content || [];
        const totalPages = firstPage.data?.totalPages || 1;
        if (totalPages <= 1) {
          return of(firstItems);
        }
        const restCalls = [];
        for (let p = 1; p < Math.min(totalPages, 5); p++) {
          restCalls.push(
            this.productService.getActiveProducts(undefined, undefined, undefined, p, 50).pipe(
              catchError(() => of(null))
            )
          );
        }
        return forkJoin(restCalls).pipe(
          switchMap(pages => {
            const combined = [...firstItems];
            for (const pg of pages) {
              if (pg?.data?.content) {
                combined.push(...pg.data.content);
              }
            }
            return of(combined);
          })
        );
      }),
      catchError(() => of([] as ProductResponse[]))
    );

    forkJoin({
      games: allGames$,
      categories: categories$,
      products: products$
    }).subscribe({
      next: ({ games, categories, products }) => {
        this.loading = false;
        this.games = games;
        this.categories = categories.data || [];
        this.buildPublishers();
        this.buildProductIndex(products);
        this.applyFilters();
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.message || 'Không thể tải danh sách game.');
      }
    });
  }

  private buildPublishers(): void {
    const counts = new Map<string, number>();
    for (const g of this.games) {
      const pub = (g.publisher || 'Khác').trim();
      counts.set(pub, (counts.get(pub) || 0) + 1);
    }
    this.publishers = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  private buildProductIndex(products: ProductResponse[]): void {
    this.gameCategoryMap.clear();
    this.gameTypeMap.clear();
    this.gamePlatformMap.clear();
    this.gameProductCountMap.clear();
    this.categoryGameCountMap.clear();

    const typeGames = new Map<string, Set<number>>();
    const platformGames = new Map<string, Set<number>>();
    const categoryGames = new Map<number, Set<number>>();

    for (const p of products) {
      const gameId = p.game?.id;
      const catId = p.category?.id;
      if (!gameId) continue;

      this.gameProductCountMap.set(gameId, (this.gameProductCountMap.get(gameId) || 0) + 1);

      if (catId) {
        if (!this.gameCategoryMap.has(gameId)) {
          this.gameCategoryMap.set(gameId, new Set<number>());
        }
        this.gameCategoryMap.get(gameId)!.add(catId);

        if (!categoryGames.has(catId)) {
          categoryGames.set(catId, new Set<number>());
        }
        categoryGames.get(catId)!.add(gameId);
      }

      if (p.type) {
        if (!this.gameTypeMap.has(gameId)) {
          this.gameTypeMap.set(gameId, new Set<string>());
        }
        this.gameTypeMap.get(gameId)!.add(p.type);

        if (!typeGames.has(p.type)) {
          typeGames.set(p.type, new Set<number>());
        }
        typeGames.get(p.type)!.add(gameId);
      }

      if (p.platform && p.platform.trim()) {
        const pf = p.platform.trim();
        if (!this.gamePlatformMap.has(gameId)) {
          this.gamePlatformMap.set(gameId, new Set<string>());
        }
        this.gamePlatformMap.get(gameId)!.add(pf);

        if (!platformGames.has(pf)) {
          platformGames.set(pf, new Set<number>());
        }
        platformGames.get(pf)!.add(gameId);
      }
    }

    categoryGames.forEach((gSet, catId) => {
      this.categoryGameCountMap.set(catId, gSet.size);
    });

    const typeLabels: Record<string, string> = {
      ACCOUNT: 'Tài khoản (ACCOUNT)',
      GAME_KEY: 'Mã kích hoạt (GAME_KEY)',
      ITEM_CODE: 'Vật phẩm / Code (ITEM_CODE)'
    };
    this.productTypes = Array.from(typeGames.entries()).map(([code, gSet]) => ({
      code,
      label: typeLabels[code] || code,
      count: gSet.size
    }));

    this.platforms = Array.from(platformGames.entries())
      .map(([name, gSet]) => ({ name, count: gSet.size }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  getCategoryGameCount(catId: number): number {
    return this.categoryGameCountMap.get(catId) || 0;
  }

  getProductCount(gameId: number): number {
    return this.gameProductCountMap.get(gameId) || 0;
  }

  selectPublisher(pub: string): void {
    this.selectedPublisher = pub;
    this.applyFilters();
  }

  selectCategory(catId?: number): void {
    this.selectedCategoryId = catId;
    this.applyFilters();
  }

  selectType(typeCode: string): void {
    this.selectedType = typeCode;
    this.applyFilters();
  }

  selectPlatform(platform: string): void {
    this.selectedPlatform = platform;
    this.applyFilters();
  }

  selectAlpha(char: string): void {
    this.selectedAlpha = char;
    this.applyFilters();
  }

  clearSearch(): void {
    this.searchKeyword = '';
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return (
      this.searchKeyword.trim().length > 0 ||
      this.onlyGacha ||
      this.selectedPublisher !== 'ALL' ||
      this.selectedCategoryId !== undefined ||
      this.selectedType !== 'ALL' ||
      this.selectedPlatform !== 'ALL' ||
      this.selectedAlpha !== 'ALL' ||
      this.sortBy !== 'DEFAULT'
    );
  }

  resetFilters(): void {
    this.searchKeyword = '';
    this.onlyGacha = false;
    this.selectedPublisher = 'ALL';
    this.selectedCategoryId = undefined;
    this.selectedType = 'ALL';
    this.selectedPlatform = 'ALL';
    this.selectedAlpha = 'ALL';
    this.sortBy = 'DEFAULT';
    this.applyFilters();
  }

  applyFilters(): void {
    let result = [...this.games];

    if (this.onlyGacha) {
      result = result.filter(g => this.gachaSlugs.has(g.slug));
    }

    const kw = this.searchKeyword.trim().toLowerCase();
    if (kw) {
      result = result.filter(g =>
        g.name.toLowerCase().includes(kw) ||
        (g.publisher && g.publisher.toLowerCase().includes(kw)) ||
        (g.description && g.description.toLowerCase().includes(kw))
      );
    }

    if (this.selectedPublisher !== 'ALL') {
      result = result.filter(g => (g.publisher || 'Khác').trim() === this.selectedPublisher);
    }

    if (this.selectedCategoryId !== undefined) {
      result = result.filter(g => this.gameCategoryMap.get(g.id)?.has(this.selectedCategoryId!));
    }

    if (this.selectedType !== 'ALL') {
      result = result.filter(g => this.gameTypeMap.get(g.id)?.has(this.selectedType));
    }

    if (this.selectedPlatform !== 'ALL') {
      result = result.filter(g => this.gamePlatformMap.get(g.id)?.has(this.selectedPlatform));
    }

    if (this.selectedAlpha !== 'ALL') {
      result = result.filter(g => g.name.toUpperCase().startsWith(this.selectedAlpha));
    }

    if (this.sortBy === 'NAME_ASC') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (this.sortBy === 'NAME_DESC') {
      result.sort((a, b) => b.name.localeCompare(a.name));
    }

    this.filteredGames = result;
  }

  getGameCover(game: GameResponse): string {
    return resolveGameCoverUrl(game.slug, game.coverUrl, this.defaultCover);
  }

  onGameCoverError(event: Event, slug?: string): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;
    const fallback = getGameCoverFallback(slug, this.defaultCover);
    if (img.src !== fallback && !img.src.endsWith(fallback)) {
      img.src = fallback;
    }
  }

  openGameProducts(game: GameResponse): void {
    this.router.navigate(['/'], { queryParams: { gameId: game.id } });
  }
}
