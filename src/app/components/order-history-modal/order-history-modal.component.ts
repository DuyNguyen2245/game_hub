import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../core/services/order.service';
import { WalletService } from '../../core/services/wallet.service';
import { ToastService } from '../../core/services/toast.service';
import { parseSecretFields } from '../../core/utils/secret-parser.util';

@Component({
  selector: 'app-order-history-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="isOpen" class="wg-modal-overlay" (click)="close()">
      <div class="wg-modal-card order-card" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="modal-head">
          <div class="head-title">
            <span class="icon">📦</span>
            <span>LỊCH SỬ ĐƠN HÀNG & KHO TÀI KHOẢN ĐÃ MUA</span>
          </div>
          <button class="btn-close" (click)="close()" aria-label="Đóng">✕</button>
        </div>

        <!-- Body -->
        <div class="modal-body">
          <div *ngIf="(orderService.orders$ | async)?.length === 0" class="empty-state">
            <div class="empty-icon">📭</div>
            <h4>Bạn chưa có đơn hàng nào</h4>
            <p>Sau khi mua tài khoản thành công, thông tin đăng nhập và mật khẩu bảo mật sẽ hiển thị ngay tại đây.</p>
          </div>

          <div *ngIf="((orderService.orders$ | async) || []).length > 0" class="order-list">
            <div *ngFor="let order of (orderService.orders$ | async)" class="order-box">
              <div class="order-top">
                <div class="order-id">
                  <span class="code-badge">{{ order.orderCode }}</span>
                  <span class="order-time">{{ order.createdAt | date:'HH:mm dd/MM/yyyy' }}</span>
                </div>
                <div class="order-status-badge">
                  <span class="badge-pill badge-stock">{{ order.orderStatus }}</span>
                </div>
              </div>

              <!-- Purchased Products summary -->
              <div class="order-items">
                <div *ngFor="let item of order.items" class="order-item-row">
                  <div class="item-desc" style="flex: 1;">
                    <div class="name">{{ item.productName }} ({{ item.sku }})</div>
                    <div class="qty-price">
                      Số lượng: {{ item.quantity }} × {{ item.unitPrice | number:'1.0-0' }}đ = <strong>{{ item.lineTotal | number:'1.0-0' }}đ</strong>
                    </div>
                  </div>
                  <span class="pay-method">{{ item.deliveryStatus }}</span>
                </div>
              </div>

              <!-- Delivered Digital Secrets (Tài khoản bàn giao từ Backend) -->
              <ng-container *ngFor="let item of order.items">
                <div *ngIf="item.deliveredItems?.length" class="vault-box">
                  <div class="vault-title">
                    <span>🔐 THÔNG TIN BÀN GIAO: {{ item.productName }}</span>
                  </div>

                  <div *ngFor="let sec of item.deliveredItems; let i = index" class="secret-item">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                      <div class="secret-tag" style="margin: 0;">🔑 Tài khoản / Key #{{ i + 1 }}</div>
                      <button type="button" class="btn-copy" (click)="copy(sec)">Copy tất cả</button>
                    </div>
                    <div class="secret-fields">
                      <div *ngFor="let f of parseSecret(sec)" class="secret-field">
                        <span class="field-label">{{ f.icon }} {{ f.label }}:</span>
                        <span class="field-val password-mono">{{ f.value }}</span>
                        <button type="button" class="btn-copy" (click)="copy(f.value)">Copy</button>
                      </div>
                    </div>
                  </div>
                </div>
              </ng-container>

              <!-- Total price & Actions -->
              <div class="order-bottom" style="align-items: center;">
                <div>
                  <span>Tổng tiền: <strong>{{ order.totalAmount | number:'1.0-0' }}đ</strong></span>
                  <span *ngIf="order.discountTotal > 0" style="margin-left: 8px; font-size: 12px; color: #16a34a;">
                    (Đã giảm {{ order.discountTotal | number:'1.0-0' }}đ)
                  </span>
                </div>
                <div style="display: flex; gap: 8px;" *ngIf="order.orderStatus === 'COMPLETED'">
                  <button
                    type="button"
                    class="btn-copy"
                    style="color: #0f766e; border-color: #99f6e4; background: #f0fdfa; font-weight: 600;"
                    [disabled]="sendingEmailOrderId === order.orderId"
                    (click)="resendEmail(order.orderId)">
                    {{ sendingEmailOrderId === order.orderId ? 'Đang gửi...' : '📧 Gửi lại về Email' }}
                  </button>
                </div>
                <div style="display: flex; gap: 8px;" *ngIf="order.orderStatus === 'PENDING_PAYMENT'">
                  <button
                    type="button"
                    class="btn-copy"
                    style="color: #1668ff; border-color: #bfdbfe; background: #eff6ff;"
                    (click)="toggleQr(order.orderId)">
                    {{ expandedQrOrderId === order.orderId ? 'Ẩn mã QR' : '📱 Quét QR thanh toán' }}
                  </button>
                  <button
                    type="button"
                    class="btn-copy"
                    style="color: #dc2626; border-color: #fecaca; background: #fef2f2;"
                    (click)="cancelOrder(order.orderId)">
                    Hủy đơn
                  </button>
                </div>
              </div>

              <!-- Inline VietQR for PENDING_PAYMENT order -->
              <div *ngIf="order.orderStatus === 'PENDING_PAYMENT' && expandedQrOrderId === order.orderId"
                   style="margin-top: 12px; padding: 12px; background: #f8fafc; border-radius: 8px; text-align: center; border: 1px dashed #cbd5e1;">
                <img
                  [src]="walletService.buildVietQrUrl(order.totalAmount, order.orderCode)"
                  alt="VietQR"
                  style="width: 170px; height: 170px; object-fit: contain; border-radius: 8px; background: #fff; padding: 4px;" />
                <div style="font-size: 12px; color: var(--wg-ink-2); margin-top: 6px;">
                  Nội dung CK: <strong>{{ order.orderCode }}</strong>
                </div>
                <div style="margin-top: 10px; display: flex; justify-content: center;">
                  <button
                    type="button"
                    class="btn-copy"
                    style="color: #1d4ed8; border-color: #bfdbfe; background: #eff6ff; font-weight: 600; padding: 6px 12px;"
                    (click)="checkSePayOrder(order.orderCode)">
                    🔄 Kiểm tra thanh toán (SePay)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .order-card {
      max-width: 680px;
    }
    .modal-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--wg-border);
      background: var(--wg-blue-surface);
    }
    .head-title {
      font-family: var(--wg-font-display);
      font-size: 14px;
      font-weight: 700;
      color: var(--wg-ink);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn-close {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: var(--wg-ink-3);
      cursor: pointer;
    }
    .modal-body {
      padding: 20px;
      max-height: 80vh;
      overflow-y: auto;
    }
    .empty-state {
      text-align: center;
      padding: 40px 20px;
    }
    .empty-icon {
      font-size: 48px;
      margin-bottom: 12px;
    }
    .empty-state h4 {
      font-size: 16px;
      color: var(--wg-ink);
      margin-bottom: 6px;
    }
    .empty-state p {
      font-size: 13px;
      color: var(--wg-ink-3);
    }
    .order-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .order-box {
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      padding: 16px;
      background: #ffffff;
      box-shadow: var(--wg-shadow-sm);
    }
    .order-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 10px;
      border-bottom: 1px dashed var(--wg-border);
      margin-bottom: 12px;
    }
    .code-badge {
      font-family: monospace;
      font-weight: 700;
      color: var(--wg-blue);
      font-size: 14px;
      margin-right: 8px;
    }
    .order-time {
      font-size: 12px;
      color: var(--wg-ink-3);
    }
    .order-items {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 14px;
    }
    .order-item-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .item-pic {
      width: 48px;
      height: 36px;
      object-fit: cover;
      border-radius: 4px;
    }
    .item-desc .name {
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink);
    }
    .item-desc .qty-price {
      font-size: 12px;
      color: var(--wg-ink-3);
    }
    .vault-box {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: var(--wg-radius-sm);
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .vault-title {
      font-size: 11px;
      font-weight: 800;
      color: #166534;
      letter-spacing: 0.5px;
      margin-bottom: 10px;
    }
    .secret-item {
      background: #ffffff;
      border: 1px solid #dcfce7;
      border-radius: 6px;
      padding: 10px;
      margin-bottom: 8px;
    }
    .secret-item:last-child {
      margin-bottom: 0;
    }
    .secret-tag {
      font-size: 11px;
      font-weight: 700;
      color: #15803d;
      margin-bottom: 8px;
    }
    .secret-fields {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .secret-field {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
    }
    .field-label {
      color: var(--wg-ink-3);
      width: 150px;
      flex-shrink: 0;
    }
    .field-val {
      font-weight: 600;
      color: var(--wg-ink);
      flex: 1;
    }
    .password-mono {
      font-family: monospace;
      color: #b91c1c;
      background: #fee2e2;
      padding: 1px 6px;
      border-radius: 4px;
    }
    .btn-copy {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      font-weight: 600;
    }
    .btn-copy:hover {
      background: var(--wg-blue);
      color: #ffffff;
      border-color: var(--wg-blue);
    }
    .secret-note {
      font-size: 11px;
      color: #4b5563;
      margin-top: 4px;
      font-style: italic;
    }
    .order-bottom {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      color: var(--wg-ink-2);
    }
    .order-bottom strong {
      color: var(--wg-blue);
      font-size: 15px;
    }
    .pay-method {
      font-size: 11px;
      background: var(--wg-chip-bg);
      padding: 2px 8px;
      border-radius: 4px;
    }
  `]
})
export class OrderHistoryModalComponent {
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();

  expandedQrOrderId: number | null = null;
  sendingEmailOrderId: number | null = null;

  constructor(
    public orderService: OrderService,
    public walletService: WalletService,
    private toast: ToastService
  ) {}

  toggleQr(orderId: number): void {
    this.expandedQrOrderId = this.expandedQrOrderId === orderId ? null : orderId;
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text);
    this.toast.info(`Đã sao chép: ${text}`);
  }

  parseSecret(raw: string) {
    return parseSecretFields(raw);
  }

  cancelOrder(orderId: number): void {
    this.orderService.cancelOrder(orderId).subscribe();
  }

  resendEmail(orderId: number): void {
    this.sendingEmailOrderId = orderId;
    this.orderService.resendMyOrderEmail(orderId).subscribe({
      next: (res) => {
        this.sendingEmailOrderId = null;
        this.toast.success(res.message || 'Đã gửi thông tin tài khoản / key về email của bạn!');
      },
      error: (err) => {
        this.sendingEmailOrderId = null;
        this.toast.error(err?.error?.message || err?.message || 'Chưa thể gửi email bàn giao.');
      }
    });
  }

  checkSePayOrder(orderCode: string): void {
    this.walletService.syncSePayTransactions().subscribe((res) => {
      if (!res.success) {
        this.toast.error(res.message);
        return;
      }
      this.orderService.fetchOrderByCode(orderCode).subscribe((fetched) => {
        if (fetched && fetched.orderStatus === 'COMPLETED') {
          this.toast.success(`Đã xác nhận thanh toán qua SePay cho đơn ${orderCode}!`);
          this.expandedQrOrderId = null;
        } else {
          this.toast.info(`Đã kiểm tra ${res.checked} giao dịch BIDV gần nhất nhưng đơn ${orderCode} chưa thấy tiền vào.`);
        }
      });
    });
  }

  close(): void {
    this.closeEvent.emit();
  }
}
