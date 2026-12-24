import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_CONFIG } from '../../core/config/api.config';
import { ProductImageItem, ProductResourceItem, ProductResponse, StockResponse } from '../../core/models/product.model';
import { CartService } from '../../core/services/cart.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { formatProductAttributes, FormattedAttribute, getStockUnitLabel } from '../../core/utils/product-attributes.util';

@Component({
  selector: 'app-product-detail-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="isOpen && detail"
      class="wg-modal-overlay dark-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prod-detail-title"
      (click)="close()">
      <div class="wg-modal-card detail-card" (click)="$event.stopPropagation()">
        <button
          #closeBtn
          type="button"
          class="btn-close"
          (click)="close()"
          aria-label="Đóng">
          ✕
        </button>

        <div class="detail-scroll">
          <div class="detail-grid">
            <!-- LEFT COLUMN: Image & Basic Info -->
            <div class="gallery-col">
              <div class="main-img-box">
                <img
                  [src]="activeImage"
                  [alt]="detail.name"
                  class="main-img"
                  (error)="onImgError($event)" />
                <span class="auto-badge">⚡ GIAO TỰ ĐỘNG 24/7</span>
              </div>

              <div *ngIf="galleryImages.length > 1" class="thumb-row">
                <button
                  type="button"
                  *ngFor="let img of galleryImages; let idx = index"
                  class="thumb-btn"
                  [class.active]="activeImage === resolveImgUrl(img.imageUrl)"
                  [attr.aria-label]="'Xem ảnh ' + (idx + 1)"
                  (click)="selectImage(img)">
                  <img
                    [src]="resolveImgUrl(img.imageUrl)"
                    [alt]="detail.name + ' - ' + (idx + 1)"
                    class="thumb-item"
                    (error)="onImgError($event)" />
                </button>
              </div>

              <!-- Basic Info Card -->
              <div class="basic-info-card">
                <div class="basic-info-title">📋 THÔNG TIN CHUNG</div>
                <ul class="basic-spec-list">
                  <li>
                    <span class="bs-k">🎮 Tựa game</span>
                    <strong class="bs-v">{{ detail.game.name }}</strong>
                  </li>
                  <li>
                    <span class="bs-k">🏷️ Phân loại</span>
                    <strong class="bs-v">{{ detail.category.name }}</strong>
                  </li>
                  <li *ngIf="detail.serverName">
                    <span class="bs-k">🌐 Máy chủ</span>
                    <strong class="bs-v">{{ detail.serverName }}</strong>
                  </li>
                  <li *ngIf="detail.region">
                    <span class="bs-k">🗺️ Khu vực</span>
                    <strong class="bs-v">{{ detail.region }}</strong>
                  </li>
                  <li *ngIf="detail.platform">
                    <span class="bs-k">💻 Nền tảng</span>
                    <strong class="bs-v">{{ detail.platform }}</strong>
                  </li>
                  <li>
                    <span class="bs-k">📦 Tình trạng kho</span>
                    <strong
                      class="bs-v"
                      [class.text-out]="isOutOfStock()">
                      {{ stock !== null ? (stock.availableStock > 0 ? ('Còn ' + stock.availableStock + ' ' + getStockUnit()) : 'Hết hàng') : 'Đang kiểm tra...' }}
                    </strong>
                  </li>
                </ul>
              </div>
            </div>

            <!-- RIGHT COLUMN: Meta, Title, Price, Resources/Attributes, Shop Note & Actions -->
            <div class="info-col">
              <div class="game-meta">
                <span class="meta-pill pill-game">{{ detail.game.name }}</span>
                <span class="meta-pill pill-cat">{{ detail.category.name }}</span>
                <span class="meta-pill pill-sku">SKU: {{ detail.sku }}</span>
              </div>

              <h2 id="prod-detail-title" class="prod-title">{{ detail.name }}</h2>

              <!-- Price Box -->
              <div class="price-box">
                <div class="current-price">
                  {{ (detail.salePrice || detail.price) | number:'1.0-0' }}đ
                </div>
                <div *ngIf="detail.salePrice && detail.salePrice < detail.price" class="old-price">
                  {{ detail.price | number:'1.0-0' }}đ
                </div>
                <span *ngIf="detail.salePrice && detail.salePrice < detail.price" class="discount-badge">
                  -{{ getDiscountPercent(detail.price, detail.salePrice) }}%
                </span>
              </div>

              <!-- Structured Account Resources (product_resources) -->
              <div class="resources-box" *ngIf="detail.resources?.length">
                <div class="resources-heading">
                  <span>💎 CHI TIẾT TÀI NGUYÊN TRONG TÀI KHOẢN</span>
                  <span class="res-count-pill">{{ detail.resources?.length }} mục</span>
                </div>

                <!-- 1. Stat Rows -->
                <ul class="acc-info-list" *ngIf="getStatResources().length > 0">
                  <li *ngFor="let r of getStatResources()" class="acc-list-row">
                    <span class="acc-list-left">
                      <span class="acc-list-icon">{{ getResourceIcon(r.key) }}</span>
                      <span class="acc-list-label">{{ r.label }}</span>
                    </span>
                    <strong class="acc-list-value">{{ r.value }}</strong>
                  </li>
                </ul>

                <!-- 2. Characters & Weapons Checklists -->
                <div *ngFor="let listRes of getTagListResources()" class="checklist-section">
                  <div class="checklist-header">
                    <span>{{ getResourceIcon(listRes.key) }} {{ listRes.label }}</span>
                    <span class="checklist-count" [class.weapon-count]="listRes.key === 'weapons'">
                      {{ splitResourceTags(listRes.value).length }} món
                    </span>
                  </div>
                  <ul class="acc-checklist">
                    <li
                      *ngFor="let tag of splitResourceTags(listRes.value); let idx = index"
                      class="acc-check-item"
                      [class.weapon-item]="listRes.key === 'weapons'">
                      <span class="check-num">{{ idx + 1 }}</span>
                      <span class="check-name">{{ tag }}</span>
                    </li>
                  </ul>
                </div>
              </div>

              <!-- Fallback JSON Attributes for GAME_KEY / ITEM_CODE (when no product_resources) -->
              <div class="resources-box" *ngIf="!detail.resources?.length && formattedAttributes.length > 0">
                <div class="resources-heading">
                  <span>⚙️ THÔNG SỐ CHI TIẾT SẢN PHẨM</span>
                  <span class="res-count-pill">{{ formattedAttributes.length }} mục</span>
                </div>
                <ul class="acc-info-list">
                  <li *ngFor="let attr of formattedAttributes" class="acc-list-row">
                    <span class="acc-list-left">
                      <span class="acc-list-icon">{{ attr.icon }}</span>
                      <span class="acc-list-label">{{ attr.label }}</span>
                    </span>
                    <strong class="acc-list-value">{{ attr.displayValue }}</strong>
                  </li>
                </ul>
              </div>

              <!-- Shop Note / Description -->
              <div class="desc-box" *ngIf="detail.description">
                <div class="desc-title">📝 Ghi chú từ shop</div>
                <p>{{ detail.description }}</p>
              </div>

              <!-- Actions -->
              <div class="actions-row">
                <button
                  type="button"
                  class="btn-action-outline"
                  [disabled]="isOutOfStock()"
                  (click)="addToCart()">
                  {{ isOutOfStock() ? 'Hết hàng' : '🛒 Thêm vào giỏ hàng' }}
                </button>
                <button
                  type="button"
                  class="btn-action-primary"
                  [disabled]="isOutOfStock()"
                  (click)="buyNow()">
                  {{ isOutOfStock() ? 'Tạm hết hàng' : '⚡ Mua ngay' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dark-overlay {
      background-color: rgba(5, 7, 12, 0.78);
    }
    .detail-card {
      max-width: 920px;
      max-height: 92vh;
      position: relative;
      padding: 0;
      background: #14151a;
      border: 1px solid #2a2c35;
      border-radius: 16px;
      color: #f1f5f9;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
    }
    .detail-scroll {
      overflow-y: auto;
      flex: 1;
    }
    .btn-close {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid #353844;
      background: #1d1f27;
      color: #9ca3af;
      cursor: pointer;
      z-index: 15;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .btn-close:hover {
      background: #2b2e3a;
      color: #ffffff;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr;
    }
    @media (min-width: 768px) {
      .detail-grid {
        grid-template-columns: 350px 1fr;
      }
    }
    .gallery-col {
      padding: 22px;
      background: #14151a;
      border-bottom: 1px solid #262831;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    @media (min-width: 768px) {
      .gallery-col {
        border-bottom: none;
        border-right: 1px solid #262831;
      }
    }
    .main-img-box {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      aspect-ratio: 16/10;
      background: #1f222c;
    }
    .main-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .auto-badge {
      position: absolute;
      top: 10px;
      left: 10px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(68, 22, 26, 0.88);
      border: 1px solid rgba(248, 113, 113, 0.35);
      color: #f87171;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .thumb-row {
      display: flex;
      gap: 8px;
      overflow-x: auto;
    }
    .thumb-btn {
      padding: 0;
      border: 2px solid transparent;
      border-radius: 8px;
      background: transparent;
      cursor: pointer;
      overflow: hidden;
      flex-shrink: 0;
    }
    .thumb-btn.active {
      border-color: #3b82f6;
    }
    .thumb-item {
      width: 60px;
      height: 42px;
      object-fit: cover;
    }
    .basic-info-card {
      background: #17191f;
      border: 1px solid #2a2c35;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .basic-info-title {
      font-size: 11px;
      font-weight: 800;
      color: #9ca3af;
      letter-spacing: 0.5px;
      margin-bottom: 12px;
    }
    .basic-spec-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .basic-spec-list li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      font-size: 12.5px;
      padding-bottom: 8px;
      border-bottom: 1px dashed #2a2c35;
    }
    .basic-spec-list li:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .bs-k {
      color: #94a3b8;
    }
    .bs-v {
      color: #f8fafc;
      font-weight: 700;
      text-align: right;
    }
    .text-out {
      color: #f87171;
    }

    .info-col {
      padding: 22px 24px 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .game-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding-right: 36px;
    }
    .meta-pill {
      display: inline-flex;
      align-items: center;
      padding: 4px 11px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .pill-game {
      background: #1e2028;
      color: #e2e8f0;
      border: 1px solid #323542;
    }
    .pill-cat {
      background: rgba(6, 182, 212, 0.12);
      color: #22d3ee;
      border: 1px solid rgba(34, 211, 238, 0.3);
    }
    .pill-sku {
      background: rgba(16, 185, 129, 0.14);
      color: #22c55e;
      border: 1px solid rgba(34, 197, 94, 0.3);
    }
    .prod-title {
      font-family: var(--wg-font-display);
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.35;
    }
    .price-box {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 12px;
      background: #1a1d24;
      border: 1px solid #262934;
      padding: 14px 18px;
      border-radius: 12px;
    }
    .current-price {
      font-size: 25px;
      font-weight: 800;
      color: #3b82f6;
      font-family: var(--wg-font-display);
    }
    .old-price {
      font-size: 14px;
      color: #9ca3af;
      text-decoration: line-through;
    }
    .discount-badge {
      background: #ef4444;
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
    }

    .resources-box {
      background: #17191f;
      border: 1px solid #2a2c35;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .resources-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      font-weight: 800;
      color: #3b82f6;
      margin-bottom: 12px;
      letter-spacing: 0.3px;
    }
    .res-count-pill {
      background: rgba(59, 130, 246, 0.18);
      color: #60a5fa;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
    }
    .acc-info-list {
      list-style: none;
      margin: 0 0 14px;
      padding: 0;
      background: #13151a;
      border: 1px solid #262934;
      border-radius: 10px;
      overflow: hidden;
    }
    .acc-info-list:last-child {
      margin-bottom: 0;
    }
    .acc-list-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 11px 14px;
      border-bottom: 1px solid #22252f;
      font-size: 13px;
    }
    .acc-list-row:last-child {
      border-bottom: none;
    }
    .acc-list-left {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #cbd5e1;
    }
    .acc-list-icon {
      font-size: 15px;
    }
    .acc-list-value {
      color: #ffffff;
      font-weight: 700;
      text-align: right;
    }

    .checklist-section {
      margin-top: 12px;
    }
    .checklist-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12.5px;
      font-weight: 700;
      color: #f8fafc;
      margin-bottom: 8px;
    }
    .checklist-count {
      font-size: 11px;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(245, 158, 11, 0.16);
      color: #f59e0b;
      font-weight: 700;
    }
    .checklist-count.weapon-count {
      background: rgba(168, 85, 247, 0.18);
      color: #c084fc;
    }
    .acc-checklist {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: 1fr;
      gap: 8px;
    }
    @media (min-width: 520px) {
      .acc-checklist {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    .acc-check-item {
      display: flex;
      align-items: center;
      gap: 9px;
      background: #14151a;
      border: 1px solid #4d381a;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12.5px;
      font-weight: 600;
      color: #f59e0b;
    }
    .acc-check-item.weapon-item {
      border-color: #3f2859;
      color: #c084fc;
    }
    .check-num {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: rgba(245, 158, 11, 0.18);
      color: #f59e0b;
      font-size: 10.5px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .acc-check-item.weapon-item .check-num {
      background: rgba(168, 85, 247, 0.2);
      color: #c084fc;
    }
    .check-name {
      word-break: break-word;
    }

    .desc-box {
      font-size: 13px;
      color: #cbd5e1;
      line-height: 1.55;
      padding-top: 2px;
    }
    .desc-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #f8fafc;
      margin-bottom: 6px;
    }

    .actions-row {
      display: flex;
      gap: 10px;
      margin-top: auto;
      padding-top: 8px;
    }
    .btn-action-outline,
    .btn-action-primary {
      height: 44px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: all 0.2s ease;
    }
    .btn-action-outline {
      flex: 1;
      background: transparent;
      color: #3b82f6;
      border: 1.5px solid #3b82f6;
    }
    .btn-action-outline:hover:not(:disabled) {
      background: rgba(59, 130, 246, 0.12);
    }
    .btn-action-primary {
      flex: 1.2;
      background: #1668ff;
      color: #ffffff;
      border: 1.5px solid #1668ff;
      box-shadow: 0 4px 16px rgba(22, 104, 255, 0.35);
    }
    .btn-action-primary:hover:not(:disabled) {
      background: #2563eb;
    }
    .btn-action-outline:disabled,
    .btn-action-primary:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      box-shadow: none;
    }
  `]
})
export class ProductDetailModalComponent implements OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Input() product: ProductResponse | null = null;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() buyNowEvent = new EventEmitter<ProductResponse>();

  @ViewChild('closeBtn') closeBtn?: ElementRef<HTMLButtonElement>;

  detail: ProductResponse | null = null;
  galleryImages: ProductImageItem[] = [];
  activeImage = '';
  stock: StockResponse | null = null;
  formattedAttributes: FormattedAttribute[] = [];

  private detailSub?: Subscription;
  private readonly defaultCover = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';
  private readonly backendOrigin = API_CONFIG.baseUrl.replace(/\/api\/?$/, '');

  constructor(
    private cartService: CartService,
    private productService: ProductApiService
  ) {}

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen) {
      this.close();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['product'] || changes['isOpen']) && this.isOpen && this.product) {
      this.loadFullProductDetails(this.product);
      setTimeout(() => this.closeBtn?.nativeElement?.focus(), 0);
    } else if (changes['isOpen'] && !this.isOpen) {
      this.detailSub?.unsubscribe();
    }
  }

  ngOnDestroy(): void {
    this.detailSub?.unsubscribe();
  }

  private loadFullProductDetails(base: ProductResponse): void {
    this.detailSub?.unsubscribe();
    this.applyProductData(base);
    this.stock = null;

    this.detailSub = forkJoin({
      full: this.productService.getProductById(base.id).pipe(catchError(() => of(null))),
      stock: this.productService.getProductStock(base.id).pipe(catchError(() => of(null)))
    }).subscribe(({ full, stock }) => {
      if (full?.success && full.data) {
        this.applyProductData(full.data);
      }
      if (stock?.success && stock.data) {
        this.stock = stock.data;
      }
    });
  }

  private applyProductData(prod: ProductResponse): void {
    this.detail = prod;
    this.formattedAttributes = formatProductAttributes(prod.attributes);
    this.galleryImages = this.buildGalleryImages(prod);
    this.activeImage = this.resolveImgUrl(this.galleryImages[0]?.imageUrl || prod.game?.coverUrl);
  }

  private buildGalleryImages(prod: ProductResponse): ProductImageItem[] {
    const imgs = (prod.images || []).filter(i => !!i.imageUrl);
    if (imgs.length > 0) return imgs;
    if (prod.game?.coverUrl) {
      return [{ imageUrl: prod.game.coverUrl, isPrimary: true, sortOrder: 1 }];
    }
    return [{ imageUrl: this.defaultCover, isPrimary: true, sortOrder: 1 }];
  }

  resolveImgUrl(url?: string): string {
    if (!url || !url.trim()) return this.defaultCover;
    if (url.startsWith('/uploads/')) {
      return `${this.backendOrigin}${url}`;
    }
    return url;
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && img.src !== this.defaultCover) {
      img.src = this.defaultCover;
    }
  }

  selectImage(img: ProductImageItem): void {
    this.activeImage = this.resolveImgUrl(img.imageUrl);
  }

  getStockUnit(): string {
    return getStockUnitLabel(this.detail?.type);
  }

  isOutOfStock(): boolean {
    return this.stock !== null && this.stock.availableStock <= 0;
  }

  getDiscountPercent(price: number, salePrice?: number): number {
    if (!salePrice || salePrice >= price) return 0;
    return Math.round(((price - salePrice) / price) * 100);
  }

  getStatResources(): ProductResourceItem[] {
    return (this.detail?.resources || []).filter(r => r.key !== 'characters' && r.key !== 'weapons');
  }

  getTagListResources(): ProductResourceItem[] {
    return (this.detail?.resources || []).filter(r => r.key === 'characters' || r.key === 'weapons');
  }

  splitResourceTags(value: string): string[] {
    return (value || '')
      .split(/[,;|]/)
      .map(s => s.trim())
      .filter(Boolean);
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

  addToCart(): void {
    if (this.detail && !this.isOutOfStock()) {
      this.cartService.addToCart(this.detail.id, this.detail.name, 1);
      this.close();
    }
  }

  buyNow(): void {
    if (this.detail && !this.isOutOfStock()) {
      this.cartService.addToCart(this.detail.id, this.detail.name, 1);
      this.close();
      this.buyNowEvent.emit(this.detail);
    }
  }

  close(): void {
    this.closeEvent.emit();
  }
}
