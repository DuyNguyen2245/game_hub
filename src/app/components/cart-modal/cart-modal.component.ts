import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CartService } from '../../core/services/cart.service';
import { AuthApiService } from '../../core/services/auth-api.service';
import { OrderService } from '../../core/services/order.service';
import { CouponApiService } from '../../core/services/coupon-api.service';
import { WalletService, VIETQR_BANK_INFO } from '../../core/services/wallet.service';
import { ToastService } from '../../core/services/toast.service';
import { CouponResponse, OrderResponse } from '../../core/models/order.model';
import { parseSecretFields } from '../../core/utils/secret-parser.util';

@Component({
  selector: 'app-cart-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div *ngIf="isOpen" class="wg-modal-overlay" (click)="close()">
      <div class="cart-drawer" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="cart-head">
          <div class="head-title">
            <span class="icon">{{ completedOrder ? '🎉' : (pendingQrOrder ? '📱' : '🛒') }}</span>
            <span>{{ completedOrder ? 'THANH TOÁN THÀNH CÔNG' : (pendingQrOrder ? 'THANH TOÁN VIETQR TRỰC TIẾP' : 'GIỎ HÀNG CỦA BẠN') }}</span>
            <span *ngIf="!pendingQrOrder && !completedOrder" class="badge-count">{{ cartService.getItemCount() }}</span>
          </div>
          <button class="btn-close" (click)="close()" aria-label="Đóng">✕</button>
        </div>

        <!-- COMPLETED ORDER / DELIVERED ACCOUNTS VIEW -->
        <div *ngIf="completedOrder" class="cart-body">
          <div style="text-align: center; padding: 14px 12px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; margin-bottom: 16px;">
            <div style="font-size: 28px; margin-bottom: 4px;">✅</div>
            <div style="font-size: 16px; font-weight: 800; color: #065f46;">Giao dịch hoàn tất!</div>
            <div style="font-size: 12px; color: #047857; margin-top: 4px;">
              Mã đơn: <strong>{{ completedOrder.orderCode }}</strong> • {{ completedOrder.totalAmount | number:'1.0-0' }}đ
            </div>
          </div>

          <div style="font-size: 13px; font-weight: 700; color: var(--wg-ink); margin-bottom: 10px;">
            🔐 Thông tin tài khoản / Key đã bàn giao:
          </div>

          <div *ngFor="let item of completedOrder.items" style="border: 1px solid var(--wg-border); border-radius: 10px; padding: 12px; margin-bottom: 12px; background: #f8fafc;">
            <div style="font-size: 13px; font-weight: 700; color: var(--wg-ink); margin-bottom: 8px;">
              {{ item.productName }} (SL: {{ item.quantity }})
            </div>

            <div *ngIf="item.deliveredItems?.length; else noSecretsTpl" style="display: flex; flex-direction: column; gap: 10px;">
              <div *ngFor="let sec of item.deliveredItems; let i = index" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 7px 10px; background: #eff6ff; border-bottom: 1px solid #dbeafe;">
                  <strong style="font-size: 12px; color: #1d4ed8;">🔑 Tài khoản / Key #{{ i + 1 }}</strong>
                  <button type="button" class="btn-coupon" style="height: 24px; padding: 0 8px; font-size: 11px;" (click)="copy(sec)">Copy tất cả</button>
                </div>
                <ul style="list-style: none; margin: 0; padding: 0;">
                  <li *ngFor="let f of parseSecret(sec)" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-bottom: 1px solid #f1f5f9;">
                    <div style="min-width: 0; flex: 1;">
                      <div style="font-size: 11px; color: var(--wg-ink-3);">{{ f.icon }} {{ f.label }}</div>
                      <div style="font-family: monospace; font-size: 13px; font-weight: 700; color: var(--wg-ink); word-break: break-all;">{{ f.value }}</div>
                    </div>
                    <button type="button" class="btn-coupon" style="height: 24px; padding: 0 8px; font-size: 11px; flex-shrink: 0;" (click)="copy(f.value)">Copy</button>
                  </li>
                </ul>
              </div>
            </div>

            <ng-template #noSecretsTpl>
              <div style="font-size: 12px; color: #b45309; background: #fef3c7; padding: 8px 10px; border-radius: 6px;">
                Chưa có dữ liệu tài khoản bàn giao cho sản phẩm này.
              </div>
            </ng-template>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 16px;">
            <button
              type="button"
              class="btn-pill w-full"
              style="background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; font-weight: 600;"
              [disabled]="sendingEmail"
              (click)="resendCompletedOrderEmail()">
              {{ sendingEmail ? 'Đang gửi email...' : '📧 Gửi thông tin về Email của tôi' }}
            </button>
            <button type="button" class="btn-pill btn-pill-primary w-full btn-checkout" (click)="openOrderHistory()">
              Xem trong Lịch sử đơn hàng
            </button>
            <button type="button" class="btn-pill w-full" style="background: #f1f5f9; color: var(--wg-ink-2);" (click)="close()">
              Đóng
            </button>
          </div>
        </div>

        <!-- DIRECT QR PAYMENT VIEW -->
        <div *ngIf="pendingQrOrder && !completedOrder" class="cart-body">
          <div style="text-align: center; margin-bottom: 16px;">
            <div style="font-size: 13px; color: var(--wg-ink-3); margin-bottom: 6px;">
              Đơn hàng <strong style="color: var(--wg-blue);">{{ pendingQrOrder.orderCode }}</strong> đã được tạo
            </div>
            <div style="font-size: 22px; font-weight: 800; color: var(--wg-blue);">
              {{ pendingQrOrder.totalAmount | number:'1.0-0' }}đ
            </div>
            <div style="margin-top: 12px; display: inline-block; padding: 8px; border: 1px solid var(--wg-border); border-radius: 12px; background: #fff;">
              <img
                [src]="walletService.buildVietQrUrl(pendingQrOrder.totalAmount, pendingQrOrder.orderCode)"
                alt="VietQR Thanh Toán Đơn Hàng"
                style="width: 210px; height: 210px; object-fit: contain;" />
            </div>
          </div>

          <div style="background: #f8fafc; padding: 12px 14px; border-radius: 10px; font-size: 13px; display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--wg-ink-3);">Ngân hàng:</span>
              <strong>{{ bankInfo.bankName }}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="color: var(--wg-ink-3);">Số tài khoản:</span>
              <span>
                <strong>{{ bankInfo.accountNo }}</strong>
                <button type="button" class="btn-coupon" style="height: 24px; padding: 0 8px; margin-left: 6px; font-size: 11px;" (click)="copy(bankInfo.accountNo)">Copy</button>
              </span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="color: var(--wg-ink-3);">Nội dung CK:</span>
              <span>
                <strong style="color: var(--wg-blue);">{{ pendingQrOrder.orderCode }}</strong>
                <button type="button" class="btn-coupon" style="height: 24px; padding: 0 8px; margin-left: 6px; font-size: 11px;" (click)="copy(pendingQrOrder.orderCode)">Copy</button>
              </span>
            </div>
          </div>

          <div style="font-size: 12px; color: #92400e; background: #fef3c7; padding: 10px 12px; border-radius: 8px; margin-bottom: 16px;">
            ⚠️ Vui lòng chuyển đúng số tiền và nội dung <strong>{{ pendingQrOrder.orderCode }}</strong>. Hệ thống giữ chỗ kho sản phẩm trong 24 giờ.
          </div>

          <button
            type="button"
            class="btn-pill btn-pill-primary w-full btn-checkout"
            [disabled]="loading"
            (click)="checkSePayOrder()">
            {{ loading ? 'Đang kiểm tra SePay...' : '🔄 Kiểm tra thanh toán (SePay)' }}
          </button>
        </div>

        <!-- Body (Normal Cart View) -->
        <div *ngIf="!pendingQrOrder && !completedOrder" class="cart-body">
          <!-- EMPTY STATE -->
          <div *ngIf="(cartService.items$ | async)?.length === 0" class="empty-state">
            <div class="empty-illustration">🛍️</div>
            <h3>Giỏ hàng đang trống</h3>
            <p>Bạn chưa thêm sản phẩm nào vào giỏ. Hãy chọn tài khoản yêu thích nhé!</p>
            <button class="btn-pill btn-pill-primary" (click)="close()">
              Khám phá sản phẩm ngay
            </button>
          </div>

          <!-- CART ITEMS LIST -->
          <div *ngIf="((cartService.items$ | async) || []).length > 0" class="items-list">
            <div *ngFor="let item of (cartService.items$ | async)" class="cart-item">
              <img [src]="item.coverUrl || defaultCover" [alt]="item.productName" class="item-thumb" />
              <div class="item-info">
                <div class="item-name">{{ item.productName }}</div>
                <div class="item-meta">
                  <span class="meta-tag">SKU: {{ item.sku }}</span>
                </div>
                <div class="item-price">
                  {{ item.effectivePrice | number:'1.0-0' }}đ
                  <span *ngIf="item.salePrice" class="old-price">
                    {{ item.price | number:'1.0-0' }}đ
                  </span>
                </div>
              </div>

              <!-- Quantity Controls & Remove -->
              <div class="item-actions">
                <div class="qty-stepper">
                  <button type="button" class="btn-qty" (click)="cartService.updateQuantity(item.cartItemId, item.quantity - 1)">-</button>
                  <span class="qty-num">{{ item.quantity }}</span>
                  <button type="button" class="btn-qty" (click)="cartService.updateQuantity(item.cartItemId, item.quantity + 1)">+</button>
                </div>
                <button type="button" class="btn-del" (click)="cartService.removeItem(item.cartItemId)" title="Xóa">
                  🗑️
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer / Checkout Area -->
        <div *ngIf="!pendingQrOrder && !completedOrder && ((cartService.items$ | async) || []).length > 0" class="cart-foot">
          <!-- Coupon Box -->
          <div class="coupon-box">
            <input 
              type="text" 
              [(ngModel)]="couponInput" 
              (keyup.enter)="applyCoupon()"
              placeholder="Nhập mã giảm giá (VD: GAMEHUB10)"
              class="coupon-input" />
            <button type="button" class="btn-coupon" (click)="applyCoupon()">
              Áp dụng
            </button>
          </div>

          <!-- Active Coupons Quick-Apply Chips -->
          <div *ngIf="activeCoupons.length > 0" class="coupon-chips-wrap">
            <button
              type="button"
              *ngFor="let cp of activeCoupons"
              class="coupon-chip"
              [class.applied]="cartService.getCouponCode() === cp.couponCode"
              [title]="getCouponTooltip(cp)"
              (click)="selectCoupon(cp.couponCode)">
              🎟️ <strong>{{ cp.couponCode }}</strong>
              <span>({{ cp.discountType === 'PERCENT' ? ('-' + cp.discountValue + '%') : ('-' + (cp.discountValue | number:'1.0-0') + 'đ') }})</span>
            </button>
          </div>

          <!-- Price Summary -->
          <div class="summary-rows">
            <div class="summary-row">
              <span>Tạm tính</span>
              <span>{{ cartService.getSubtotal() | number:'1.0-0' }}đ</span>
            </div>
            <div *ngIf="cartService.getDiscountAmount() > 0" class="summary-row discount">
              <span style="display: flex; align-items: center; gap: 6px;">
                Giảm giá ({{ cartService.getCouponCode() }})
                <button type="button" class="btn-remove-coupon" (click)="removeCoupon()" title="Hủy áp dụng mã">✕ Bỏ mã</button>
              </span>
              <span>-{{ cartService.getDiscountAmount() | number:'1.0-0' }}đ</span>
            </div>
            <div class="summary-row total">
              <span>Tổng thanh toán</span>
              <span class="total-price">{{ cartService.getTotalAmount() | number:'1.0-0' }}đ</span>
            </div>
          </div>

          <!-- Payment Method Choice -->
          <div class="payment-methods">
            <div class="pay-title">Chọn kiểu thanh toán:</div>
            <div class="pay-grid">
              <label class="pay-option" [class.selected]="selectedPayment === 'WALLET'">
                <input type="radio" name="pay" [(ngModel)]="selectedPayment" value="WALLET" />
                <span class="pay-text">
                  <strong>Ví nội bộ</strong>
                  <small>Số dư: {{ (walletService.balance$ | async) | number:'1.0-0' }}đ</small>
                </span>
              </label>

              <label class="pay-option" [class.selected]="selectedPayment === 'VIETQR'">
                <input type="radio" name="pay" [(ngModel)]="selectedPayment" value="VIETQR" />
                <span class="pay-text">
                  <strong>QR trực tiếp</strong>
                  <small>Quét mã VietQR</small>
                </span>
              </label>
            </div>
            <div *ngIf="selectedPayment === 'WALLET' && (walletService.balance$ | async)! < cartService.getTotalAmount()"
                 style="margin-top: 8px; font-size: 12px; color: #dc2626; display: flex; justify-content: space-between; align-items: center;">
              <span>Số dư ví không đủ để thanh toán đơn này.</span>
              <button type="button" class="btn-coupon" style="height: 26px; padding: 0 10px; font-size: 11px;" (click)="goToTopup()">
                + Nạp ví QR
              </button>
            </div>
          </div>

          <!-- Customer Note -->
          <div class="payment-methods">
            <input
              type="text"
              [(ngModel)]="customerNote"
              maxlength="500"
              placeholder="Ghi chú đơn hàng (tùy chọn)..."
              class="coupon-input"
              style="width: 100%;" />
          </div>

          <!-- Checkout Button -->
          <button 
            type="button" 
            class="btn-pill btn-pill-primary w-full btn-checkout"
            [disabled]="loading"
            (click)="onCheckout()">
            {{ loading ? 'Đang xử lý...' : (selectedPayment === 'WALLET' ? 'Thanh toán bằng Ví nội bộ' : 'Tạo đơn & Quét mã QR') }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cart-drawer {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      max-width: 460px;
      background: #ffffff;
      box-shadow: -10px 0 30px rgba(0, 0, 0, 0.15);
      z-index: 2050;
      display: flex;
      flex-direction: column;
      animation: slideInFromRight 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes slideInFromRight {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    .cart-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 18px 20px;
      border-bottom: 1px solid var(--wg-border);
      background: var(--wg-blue-surface);
    }
    .head-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--wg-font-display);
      font-size: 15px;
      font-weight: 700;
      color: var(--wg-ink);
    }
    .badge-count {
      background: var(--wg-blue);
      color: #ffffff;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: var(--wg-radius-pill);
    }
    .btn-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: var(--wg-ink-3);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .cart-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px 20px;
    }
    .empty-state {
      text-align: center;
      padding: 40px 20px;
    }
    .empty-illustration {
      font-size: 64px;
      margin-bottom: 16px;
    }
    .empty-state h3 {
      font-size: 18px;
      color: var(--wg-ink);
      margin-bottom: 8px;
    }
    .empty-state p {
      font-size: 13px;
      color: var(--wg-ink-3);
      margin-bottom: 24px;
    }
    .items-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .cart-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      background: #ffffff;
    }
    .item-thumb {
      width: 68px;
      height: 52px;
      object-fit: cover;
      border-radius: var(--wg-radius-sm);
    }
    .item-info {
      flex: 1;
      min-width: 0;
    }
    .item-name {
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-bottom: 4px;
    }
    .item-meta {
      display: flex;
      gap: 6px;
      margin-bottom: 4px;
    }
    .meta-tag {
      font-size: 10px;
      background: var(--wg-chip-bg);
      color: var(--wg-ink-3);
      padding: 1px 6px;
      border-radius: 4px;
    }
    .item-price {
      font-size: 13px;
      font-weight: 700;
      color: var(--wg-blue);
    }
    .old-price {
      font-size: 11px;
      color: var(--wg-ink-muted);
      text-decoration: line-through;
      margin-left: 4px;
      font-weight: normal;
    }
    .item-actions {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }
    .qty-stepper {
      display: flex;
      align-items: center;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      overflow: hidden;
    }
    .btn-qty {
      width: 24px;
      height: 24px;
      border: none;
      background: #f8fafc;
      font-weight: bold;
      cursor: pointer;
    }
    .btn-qty:hover {
      background: #e2e8f0;
    }
    .qty-num {
      padding: 0 8px;
      font-size: 12px;
      font-weight: 600;
    }
    .btn-del {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 14px;
      opacity: 0.6;
    }
    .btn-del:hover {
      opacity: 1;
    }
    .cart-foot {
      padding: 18px 20px;
      background: #f8fafc;
      border-top: 1px solid var(--wg-border);
    }
    .coupon-box {
      display: flex;
      gap: 8px;
      margin-bottom: 14px;
    }
    .coupon-input {
      flex: 1;
      height: 38px;
      padding: 0 12px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border-input);
      font-size: 12px;
    }
    .btn-coupon {
      height: 38px;
      padding: 0 16px;
      border-radius: var(--wg-radius-pill);
      border: none;
      background: var(--wg-ink);
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .summary-rows {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
      font-size: 13px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      color: var(--wg-ink-2);
    }
    .summary-row.discount {
      color: var(--wg-danger);
      font-weight: 600;
    }
    .summary-row.total {
      padding-top: 8px;
      border-top: 1px dashed var(--wg-border);
      font-size: 15px;
      font-weight: 700;
      color: var(--wg-ink);
    }
    .total-price {
      color: var(--wg-blue);
      font-size: 18px;
    }
    .payment-methods {
      margin-bottom: 16px;
    }
    .pay-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--wg-ink-3);
      margin-bottom: 8px;
    }
    .pay-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .pay-option {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-sm);
      cursor: pointer;
      background: #ffffff;
      transition: var(--wg-transition);
    }
    .pay-option.selected {
      border-color: var(--wg-blue);
      background: var(--wg-blue-soft);
    }
    .pay-text {
      display: flex;
      flex-direction: column;
      font-size: 12px;
      line-height: 1.2;
    }
    .pay-text small {
      font-size: 10px;
      color: var(--wg-ink-3);
    }
    .btn-checkout {
      height: 46px;
      font-size: 15px;
    }
    .w-full {
      width: 100%;
    }
    .coupon-chips-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: -4px 0 12px;
    }
    .coupon-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      font-size: 11px;
      border-radius: 6px;
      border: 1px dashed #93c5fd;
      background: #eff6ff;
      color: #1d4ed8;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .coupon-chip:hover {
      background: #dbeafe;
    }
    .coupon-chip.applied {
      background: #16a34a;
      border-color: #16a34a;
      color: #ffffff;
    }
    .btn-remove-coupon {
      border: none;
      background: #fee2e2;
      color: #dc2626;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      cursor: pointer;
    }
  `]
})
export class CartModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() orderCreatedEvent = new EventEmitter<void>();
  @Output() openRechargeEvent = new EventEmitter<void>();

  couponInput = '';
  activeCoupons: CouponResponse[] = [];
  customerNote = '';
  selectedPayment: 'WALLET' | 'VIETQR' = 'WALLET';
  pendingQrOrder: OrderResponse | null = null;
  completedOrder: OrderResponse | null = null;
  bankInfo = VIETQR_BANK_INFO;
  loading = false;
  sendingEmail = false;
  defaultCover = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';

  constructor(
    public cartService: CartService,
    public authService: AuthApiService,
    public walletService: WalletService,
    private orderService: OrderService,
    private couponService: CouponApiService,
    private toast: ToastService
  ) {}

  ngOnChanges(): void {
    if (this.isOpen) {
      this.couponService.getActiveCoupons()
        .pipe(catchError(() => of(null)))
        .subscribe(res => {
          this.activeCoupons = res?.data || [];
        });
    }
  }

  applyCoupon(): void {
    if (!this.couponInput.trim()) return;
    this.cartService.applyCoupon(this.couponInput);
  }

  selectCoupon(code: string): void {
    this.couponInput = code;
    this.cartService.applyCoupon(code);
  }

  removeCoupon(): void {
    this.couponInput = '';
    this.cartService.removeCoupon();
  }

  getCouponTooltip(cp: CouponResponse): string {
    const parts: string[] = [];
    if (cp.description) parts.push(cp.description);
    if (cp.minimumOrderValue > 0) parts.push(`Đơn tối thiểu ${cp.minimumOrderValue.toLocaleString('vi-VN')}đ`);
    if (cp.discountType === 'PERCENT' && cp.maximumDiscount) {
      parts.push(`Giảm tối đa ${cp.maximumDiscount.toLocaleString('vi-VN')}đ`);
    }
    return parts.join(' • ') || `Áp dụng mã ${cp.couponCode}`;
  }

  goToTopup(): void {
    this.close();
    this.openRechargeEvent.emit();
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text);
    this.toast.info(`Đã sao chép: ${text}`);
  }

  parseSecret(raw: string) {
    return parseSecretFields(raw);
  }

  onCheckout(): void {
    if (!this.authService.isLoggedIn()) {
      this.toast.error('Vui lòng đăng nhập để đặt hàng.');
      return;
    }

    const total = this.cartService.getTotalAmount();
    if (this.selectedPayment === 'WALLET' && this.walletService.getBalance() < total) {
      this.toast.error('Số dư ví nội bộ không đủ. Vui lòng nạp thêm tiền qua mã QR!');
      return;
    }

    this.loading = true;
    const note = this.customerNote.trim()
      ? `${this.customerNote.trim()} [${this.selectedPayment}]`
      : `Thanh toán: ${this.selectedPayment}`;

    this.orderService.placeOrder(note).subscribe({
      next: (order) => {
        if (!order) {
          this.loading = false;
          return;
        }
        this.customerNote = '';
        this.couponInput = '';

        if (this.selectedPayment === 'WALLET') {
          this.walletService.payOrderByWallet(order.orderId, order.totalAmount).subscribe(payRes => {
            if (payRes.success) {
              this.orderService.fetchOrderByCode(order.orderCode).subscribe(fetched => {
                this.loading = false;
                this.toast.success(payRes.message);
                this.completedOrder = fetched || order;
              });
            } else {
              this.loading = false;
              this.toast.error(payRes.message);
            }
          });
        } else {
          // Thanh toán QR trực tiếp: hiển thị mã VietQR ngay cho đơn vừa tạo
          this.loading = false;
          this.pendingQrOrder = order;
        }
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  checkSePayOrder(): void {
    if (!this.pendingQrOrder) return;
    const order = this.pendingQrOrder;
    this.loading = true;
    this.walletService.syncSePayTransactions().subscribe(res => {
      if (!res.success) {
        this.loading = false;
        this.toast.error(res.message);
        return;
      }
      this.orderService.fetchOrderByCode(order.orderCode).subscribe(fetched => {
        this.loading = false;
        if (fetched && fetched.orderStatus === 'COMPLETED') {
          this.toast.success('Đã xác nhận thanh toán qua SePay! Đơn hàng đã hoàn tất.');
          this.pendingQrOrder = null;
          this.completedOrder = fetched;
        } else {
          this.toast.info(`Đã kiểm tra ${res.checked} giao dịch BIDV gần nhất nhưng đơn ${order.orderCode} chưa có tiền về.`);
        }
      });
    });
  }

  openOrderHistory(): void {
    this.close();
    this.orderCreatedEvent.emit();
  }

  resendCompletedOrderEmail(): void {
    if (!this.completedOrder) return;
    this.sendingEmail = true;
    this.orderService.resendMyOrderEmail(this.completedOrder.orderId).subscribe({
      next: res => {
        this.sendingEmail = false;
        this.toast.success(res.message || 'Đã gửi thông tin tài khoản / key về email!');
      },
      error: err => {
        this.sendingEmail = false;
        this.toast.error(err?.error?.message || err?.message || 'Chưa thể gửi email bàn giao.');
      }
    });
  }

  close(): void {
    this.pendingQrOrder = null;
    this.completedOrder = null;
    this.closeEvent.emit();
  }
}
