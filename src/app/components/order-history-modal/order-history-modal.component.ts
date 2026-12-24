import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../core/services/order.service';
import { WalletService } from '../../core/services/wallet.service';
import { ToastService } from '../../core/services/toast.service';
import { OrderResponse } from '../../core/models/order.model';
import { ParsedSecretField, parseSecretFields } from '../../core/utils/secret-parser.util';

type OrderFilterTab = 'ALL' | 'COMPLETED' | 'PENDING_PAYMENT' | 'OTHER';

@Component({
  selector: 'app-order-history-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div *ngIf="isOpen" class="wg-modal-overlay" (click)="close()">
      <div class="wg-modal-card oh-modal" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="oh-header">
          <div class="oh-title-group">
            <div class="oh-icon-badge">📦</div>
            <div>
              <h3 class="oh-title">Lịch sử đơn hàng & Kho tài khoản</h3>
              <p class="oh-subtitle">Quản lý đơn đã mua, xem riêng tài khoản / mật khẩu và nhận lại qua Email</p>
            </div>
          </div>
          <button type="button" class="oh-close-btn" (click)="close()" aria-label="Đóng">✕</button>
        </div>

        <!-- Filter & Search Bar -->
        <ng-container *ngIf="(orderService.orders$ | async) as allOrders">
          <div class="oh-toolbar" *ngIf="allOrders.length > 0">
            <div class="oh-filter-pills">
              <button
                type="button"
                class="oh-pill"
                [class.active]="statusFilter === 'ALL'"
                (click)="statusFilter = 'ALL'">
                Tất cả <span class="pill-cnt">{{ allOrders.length }}</span>
              </button>
              <button
                type="button"
                class="oh-pill"
                [class.active]="statusFilter === 'COMPLETED'"
                (click)="statusFilter = 'COMPLETED'">
                Hoàn tất <span class="pill-cnt">{{ countByFilter(allOrders, 'COMPLETED') }}</span>
              </button>
              <button
                type="button"
                class="oh-pill"
                [class.active]="statusFilter === 'PENDING_PAYMENT'"
                (click)="statusFilter = 'PENDING_PAYMENT'">
                Chờ thanh toán <span class="pill-cnt">{{ countByFilter(allOrders, 'PENDING_PAYMENT') }}</span>
              </button>
              <button
                type="button"
                class="oh-pill"
                [class.active]="statusFilter === 'OTHER'"
                (click)="statusFilter = 'OTHER'">
                Đã hủy / Hoàn <span class="pill-cnt">{{ countByFilter(allOrders, 'OTHER') }}</span>
              </button>
            </div>

            <div class="oh-search-box">
              <span class="oh-search-ico">🔍</span>
              <input
                type="text"
                [(ngModel)]="searchKeyword"
                placeholder="Tìm mã đơn, tên sản phẩm, SKU..."
                class="oh-search-input" />
              <button
                *ngIf="searchKeyword"
                type="button"
                class="oh-search-clear"
                (click)="searchKeyword = ''">✕</button>
            </div>
          </div>

          <!-- Body -->
          <div class="oh-body">
            <!-- Empty state: no orders at all -->
            <div *ngIf="allOrders.length === 0" class="oh-empty">
              <div class="oh-empty-ico">📭</div>
              <h4>Bạn chưa có đơn hàng nào</h4>
              <p>Sau khi mua tài khoản thành công, thông tin tài khoản và mật khẩu sẽ được tách rõ ràng và lưu ngay tại đây.</p>
            </div>

            <!-- Empty state: filtered -->
            <div *ngIf="allOrders.length > 0 && filterOrders(allOrders).length === 0" class="oh-empty">
              <div class="oh-empty-ico">🔎</div>
              <h4>Không tìm thấy đơn hàng phù hợp</h4>
              <p>Thử đổi bộ lọc trạng thái hoặc xóa từ khóa tìm kiếm.</p>
              <button type="button" class="oh-btn-ghost" (click)="statusFilter = 'ALL'; searchKeyword = ''">
                Hiển thị tất cả đơn hàng
              </button>
            </div>

            <!-- Orders List -->
            <div class="oh-list" *ngIf="filterOrders(allOrders).length > 0">
              <article *ngFor="let order of filterOrders(allOrders)" class="oh-card">
                <!-- Card Header -->
                <div class="oh-card-head">
                  <div class="oh-order-meta">
                    <button
                      type="button"
                      class="oh-order-code"
                      title="Bấm để sao chép mã đơn"
                      (click)="copy(order.orderCode, 'Mã đơn hàng')">
                      <span>#{{ order.orderCode }}</span>
                      <span class="copy-hint">📋</span>
                    </button>
                    <span class="oh-order-date">{{ order.createdAt | date:'HH:mm · dd/MM/yyyy' }}</span>
                  </div>
                  <span class="oh-status-badge" [ngClass]="getStatusClass(order.orderStatus)">
                    {{ getStatusLabel(order.orderStatus) }}
                  </span>
                </div>

                <!-- Order Items -->
                <div class="oh-items">
                  <div *ngFor="let item of order.items" class="oh-item-block">
                    <div class="oh-item-row">
                      <div class="oh-item-info">
                        <div class="oh-item-name">{{ item.productName }}</div>
                        <div class="oh-item-sub">
                          <span class="oh-sku">{{ item.sku }}</span>
                          <span>SL: {{ item.quantity }} × {{ item.unitPrice | number:'1.0-0' }}đ</span>
                          <span class="oh-item-total">{{ item.lineTotal | number:'1.0-0' }}đ</span>
                        </div>
                      </div>
                      <span class="oh-delivery-pill" [class.delivered]="item.deliveryStatus === 'DELIVERED'">
                        {{ item.deliveryStatus === 'DELIVERED' ? '✓ Đã bàn giao' : item.deliveryStatus }}
                      </span>
                    </div>

                    <!-- Delivered Accounts / Keys (Separated TK & MK cards) -->
                    <div *ngIf="item.deliveredItems?.length" class="oh-vault">
                      <div *ngFor="let sec of item.deliveredItems; let i = index" class="oh-acc-box">
                        <div class="oh-acc-head">
                          <div class="oh-acc-label">
                            <span class="acc-dot"></span>
                            <span>Tài khoản / Key #{{ i + 1 }}</span>
                          </div>
                          <div class="oh-acc-actions">
                            <button
                              *ngIf="hasSensitiveField(sec)"
                              type="button"
                              class="oh-mini-btn"
                              (click)="toggleReveal(getRevealKey(order.orderId, item.orderItemId, i))">
                              {{ isRevealed(getRevealKey(order.orderId, item.orderItemId, i)) ? '🙈 Ẩn MK' : '👁️ Hiện MK' }}
                            </button>
                            <button
                              type="button"
                              class="oh-mini-btn accent"
                              (click)="copy(sec, 'Toàn bộ thông tin')">
                              📋 Copy tất cả
                            </button>
                          </div>
                        </div>

                        <!-- 2-Column Separated Credential Grid -->
                        <div class="oh-cred-grid">
                          <div
                            *ngFor="let f of parseSecret(sec)"
                            class="oh-cred-tile"
                            [class.sensitive]="f.isSensitive"
                            [class.full-span]="parseSecret(sec).length === 1">
                            <div class="cred-top">
                              <span class="cred-label">{{ f.icon }} {{ f.label }}</span>
                              <button
                                type="button"
                                class="cred-copy-btn"
                                (click)="copy(f.value, f.label)">
                                Copy
                              </button>
                            </div>
                            <div class="cred-value">
                              {{ (f.isSensitive && !isRevealed(getRevealKey(order.orderId, item.orderItemId, i))) ? '••••••••••••' : f.value }}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Card Footer -->
                <div class="oh-card-foot">
                  <div class="oh-total-wrap">
                    <span class="oh-total-lbl">Tổng thanh toán</span>
                    <div class="oh-total-nums">
                      <strong class="oh-total-val">{{ order.totalAmount | number:'1.0-0' }}đ</strong>
                      <span *ngIf="order.discountTotal > 0" class="oh-discount-tag">
                        -{{ order.discountTotal | number:'1.0-0' }}đ
                      </span>
                    </div>
                  </div>

                  <div class="oh-foot-actions">
                    <button
                      *ngIf="order.orderStatus === 'COMPLETED'"
                      type="button"
                      class="oh-btn-email"
                      [disabled]="sendingEmailOrderId === order.orderId"
                      (click)="resendEmail(order.orderId)">
                      {{ sendingEmailOrderId === order.orderId ? '⏳ Đang gửi...' : '📧 Gửi lại về Email' }}
                    </button>

                    <ng-container *ngIf="order.orderStatus === 'PENDING_PAYMENT'">
                      <button
                        type="button"
                        class="oh-btn-qr"
                        (click)="toggleQr(order.orderId)">
                        {{ expandedQrOrderId === order.orderId ? 'Ẩn mã QR' : '📱 Quét QR thanh toán' }}
                      </button>
                      <button
                        type="button"
                        class="oh-btn-danger"
                        (click)="cancelOrder(order.orderId)">
                        Hủy đơn
                      </button>
                    </ng-container>
                  </div>
                </div>

                <!-- Inline VietQR for PENDING_PAYMENT order -->
                <div *ngIf="order.orderStatus === 'PENDING_PAYMENT' && expandedQrOrderId === order.orderId" class="oh-qr-panel">
                  <img
                    [src]="walletService.buildVietQrUrl(order.totalAmount, order.orderCode)"
                    alt="VietQR"
                    class="oh-qr-img" />
                  <div class="oh-qr-info">
                    <div class="oh-qr-note">
                      Nội dung chuyển khoản: <code>{{ order.orderCode }}</code>
                      <button type="button" class="cred-copy-btn" (click)="copy(order.orderCode, 'Nội dung CK')">Copy</button>
                    </div>
                    <div class="oh-qr-sub">Số tiền: <strong>{{ order.totalAmount | number:'1.0-0' }}đ</strong> · Tự động duyệt sau 5–15 giây</div>
                    <button
                      type="button"
                      class="oh-btn-sepay"
                      (click)="checkSePayOrder(order.orderCode)">
                      🔄 Kiểm tra thanh toán (SePay)
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
  styles: [`
    .oh-modal {
      max-width: 780px;
      width: 96vw;
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      max-height: 88vh;
      border-radius: 16px;
      background: #0f172a;
      color: #f1f5f9;
      border: 1px solid rgba(148, 163, 184, 0.22);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }

    /* HEADER */
    .oh-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 22px;
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    }
    .oh-title-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .oh-icon-badge {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: rgba(56, 189, 248, 0.14);
      border: 1px solid rgba(56, 189, 248, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .oh-title {
      margin: 0;
      font-family: var(--wg-font-display);
      font-size: 16px;
      font-weight: 800;
      color: #f8fafc;
      letter-spacing: -0.2px;
    }
    .oh-subtitle {
      margin: 2px 0 0;
      font-size: 12px;
      color: #94a3b8;
    }
    .oh-close-btn {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(30, 41, 59, 0.8);
      color: #cbd5e1;
      font-size: 14px;
      cursor: pointer;
      transition: all 0.18s ease;
      flex-shrink: 0;
    }
    .oh-close-btn:hover {
      background: rgba(239, 68, 68, 0.2);
      border-color: rgba(239, 68, 68, 0.5);
      color: #fca5a5;
    }

    /* TOOLBAR */
    .oh-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 22px;
      background: #131c31;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }
    .oh-filter-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .oh-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      background: rgba(30, 41, 59, 0.7);
      color: #cbd5e1;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .oh-pill:hover {
      border-color: #38bdf8;
      color: #f8fafc;
    }
    .oh-pill.active {
      background: #2563eb;
      border-color: #3b82f6;
      color: #ffffff;
    }
    .pill-cnt {
      font-size: 10.5px;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.45);
      color: inherit;
    }
    .oh-search-box {
      position: relative;
      flex: 1;
      min-width: 200px;
      max-width: 270px;
    }
    .oh-search-ico {
      position: absolute;
      left: 11px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 12px;
      opacity: 0.65;
      pointer-events: none;
    }
    .oh-search-input {
      width: 100%;
      height: 34px;
      padding: 0 28px 0 32px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: #0f172a;
      color: #f1f5f9;
      font-size: 12.5px;
    }
    .oh-search-input::placeholder {
      color: #64748b;
    }
    .oh-search-input:focus {
      outline: none;
      border-color: #38bdf8;
    }
    .oh-search-clear {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      border: none;
      background: none;
      color: #94a3b8;
      cursor: pointer;
      font-size: 11px;
    }

    /* BODY */
    .oh-body {
      padding: 18px 22px 22px;
      overflow-y: auto;
      flex: 1;
    }
    .oh-empty {
      text-align: center;
      padding: 44px 20px;
      border: 1px dashed rgba(148, 163, 184, 0.25);
      border-radius: 14px;
      background: rgba(30, 41, 59, 0.35);
    }
    .oh-empty-ico {
      font-size: 40px;
      margin-bottom: 10px;
    }
    .oh-empty h4 {
      margin: 0 0 6px;
      font-size: 15.5px;
      color: #f8fafc;
    }
    .oh-empty p {
      margin: 0 0 14px;
      font-size: 13px;
      color: #94a3b8;
    }
    .oh-btn-ghost {
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid rgba(56, 189, 248, 0.4);
      background: rgba(56, 189, 248, 0.12);
      color: #7dd3fc;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }

    /* ORDER CARD */
    .oh-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .oh-card {
      background: #162033;
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 14px;
      overflow: hidden;
      transition: border-color 0.2s ease;
    }
    .oh-card:hover {
      border-color: rgba(56, 189, 248, 0.35);
    }
    .oh-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 12px 16px;
      background: rgba(15, 23, 42, 0.55);
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    }
    .oh-order-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .oh-order-code {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 6px;
      border: 1px solid rgba(56, 189, 248, 0.28);
      background: rgba(56, 189, 248, 0.1);
      color: #60a5fa;
      font-family: monospace;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .oh-order-code:hover {
      background: rgba(56, 189, 248, 0.2);
    }
    .copy-hint {
      font-size: 11px;
      opacity: 0.75;
    }
    .oh-order-date {
      font-size: 12px;
      color: #94a3b8;
    }

    /* STATUS BADGES */
    .oh-status-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      letter-spacing: 0.3px;
    }
    .st-completed {
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.35);
    }
    .st-pending {
      background: rgba(245, 158, 11, 0.16);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.35);
    }
    .st-refunded {
      background: rgba(168, 85, 247, 0.16);
      color: #c084fc;
      border: 1px solid rgba(168, 85, 247, 0.35);
    }
    .st-cancelled {
      background: rgba(239, 68, 68, 0.16);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.35);
    }

    /* ITEMS */
    .oh-items {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .oh-item-block {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .oh-item-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .oh-item-name {
      font-size: 14.5px;
      font-weight: 700;
      color: #f8fafc;
      line-height: 1.35;
    }
    .oh-item-sub {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 4px;
      font-size: 12px;
      color: #94a3b8;
    }
    .oh-sku {
      font-family: monospace;
      font-size: 11px;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(148, 163, 184, 0.14);
      color: #cbd5e1;
    }
    .oh-item-total {
      font-weight: 700;
      color: #e2e8f0;
    }
    .oh-delivery-pill {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 6px;
      background: rgba(148, 163, 184, 0.14);
      color: #cbd5e1;
      white-space: nowrap;
    }
    .oh-delivery-pill.delivered {
      background: rgba(34, 197, 94, 0.14);
      color: #4ade80;
    }

    /* VAULT & SEPARATED CREDENTIAL TILES */
    .oh-vault {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .oh-acc-box {
      background: #0d1525;
      border: 1px solid rgba(56, 189, 248, 0.22);
      border-radius: 10px;
      padding: 12px;
    }
    .oh-acc-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
    }
    .oh-acc-label {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12px;
      font-weight: 700;
      color: #38bdf8;
    }
    .acc-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #22c55e;
      box-shadow: 0 0 8px rgba(34, 197, 94, 0.8);
    }
    .oh-acc-actions {
      display: flex;
      gap: 6px;
    }
    .oh-mini-btn {
      padding: 4px 9px;
      border-radius: 6px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(30, 41, 59, 0.85);
      color: #cbd5e1;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .oh-mini-btn:hover {
      border-color: #38bdf8;
      color: #ffffff;
    }
    .oh-mini-btn.accent {
      background: rgba(37, 99, 235, 0.22);
      border-color: rgba(59, 130, 246, 0.45);
      color: #93c5fd;
    }
    .oh-mini-btn.accent:hover {
      background: #2563eb;
      color: #ffffff;
    }

    .oh-cred-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    @media (max-width: 580px) {
      .oh-cred-grid {
        grid-template-columns: 1fr;
      }
    }
    .oh-cred-tile {
      background: #162238;
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 8px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .oh-cred-tile.sensitive {
      border-color: rgba(245, 158, 11, 0.28);
      background: rgba(245, 158, 11, 0.06);
    }
    .oh-cred-tile.full-span {
      grid-column: 1 / -1;
    }
    .cred-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .cred-label {
      font-size: 11px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .cred-value {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px;
      font-weight: 700;
      color: #f8fafc;
      word-break: break-all;
      line-height: 1.4;
    }
    .oh-cred-tile.sensitive .cred-value {
      color: #fcd34d;
    }
    .cred-copy-btn {
      padding: 2px 8px;
      border-radius: 5px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(15, 23, 42, 0.65);
      color: #e2e8f0;
      font-size: 10.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .cred-copy-btn:hover {
      background: #2563eb;
      border-color: #3b82f6;
      color: #ffffff;
    }

    /* FOOTER */
    .oh-card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 16px;
      background: rgba(15, 23, 42, 0.45);
      border-top: 1px solid rgba(148, 163, 184, 0.12);
    }
    .oh-total-wrap {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .oh-total-lbl {
      font-size: 11px;
      color: #94a3b8;
    }
    .oh-total-nums {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .oh-total-val {
      font-family: var(--wg-font-display);
      font-size: 16px;
      font-weight: 800;
      color: #60a5fa;
    }
    .oh-discount-tag {
      font-size: 11px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
    }
    .oh-foot-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .oh-btn-email {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid rgba(45, 212, 191, 0.4);
      background: rgba(20, 184, 166, 0.14);
      color: #5eead4;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .oh-btn-email:hover:not(:disabled) {
      background: #0d9488;
      color: #ffffff;
    }
    .oh-btn-email:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .oh-btn-qr {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid rgba(59, 130, 246, 0.45);
      background: rgba(37, 99, 235, 0.18);
      color: #93c5fd;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .oh-btn-qr:hover {
      background: #2563eb;
      color: #ffffff;
    }
    .oh-btn-danger {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid rgba(239, 68, 68, 0.4);
      background: rgba(239, 68, 68, 0.14);
      color: #fca5a5;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .oh-btn-danger:hover {
      background: #dc2626;
      color: #ffffff;
    }

    /* INLINE QR PANEL */
    .oh-qr-panel {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 16px;
      padding: 16px;
      background: #0b1220;
      border-top: 1px dashed rgba(56, 189, 248, 0.3);
    }
    .oh-qr-img {
      width: 155px;
      height: 155px;
      object-fit: contain;
      border-radius: 10px;
      background: #ffffff;
      padding: 6px;
    }
    .oh-qr-info {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: flex-start;
    }
    .oh-qr-note {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12.5px;
      color: #cbd5e1;
    }
    .oh-qr-note code {
      background: rgba(56, 189, 248, 0.15);
      color: #7dd3fc;
      padding: 2px 8px;
      border-radius: 5px;
      font-weight: 700;
    }
    .oh-qr-sub {
      font-size: 12px;
      color: #94a3b8;
    }
    .oh-btn-sepay {
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px solid #3b82f6;
      background: #2563eb;
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .oh-btn-sepay:hover {
      background: #1d4ed8;
    }
  `]
})
export class OrderHistoryModalComponent {
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();

  statusFilter: OrderFilterTab = 'ALL';
  searchKeyword = '';
  expandedQrOrderId: number | null = null;
  sendingEmailOrderId: number | null = null;
  revealedMap: Record<string, boolean> = {};

  constructor(
    public orderService: OrderService,
    public walletService: WalletService,
    private toast: ToastService
  ) {}

  filterOrders(orders: OrderResponse[]): OrderResponse[] {
    let list = orders || [];
    if (this.statusFilter === 'COMPLETED') {
      list = list.filter(o => o.orderStatus === 'COMPLETED' || o.orderStatus === 'PAID');
    } else if (this.statusFilter === 'PENDING_PAYMENT') {
      list = list.filter(o => o.orderStatus === 'PENDING_PAYMENT' || o.orderStatus === 'PROCESSING');
    } else if (this.statusFilter === 'OTHER') {
      list = list.filter(o => o.orderStatus === 'CANCELLED' || o.orderStatus === 'REFUNDED' || o.orderStatus === 'REFUND_PENDING');
    }

    const kw = this.searchKeyword.trim().toLowerCase();
    if (kw) {
      list = list.filter(o =>
        o.orderCode.toLowerCase().includes(kw) ||
        (o.items || []).some(it =>
          it.productName.toLowerCase().includes(kw) ||
          it.sku.toLowerCase().includes(kw)
        )
      );
    }
    return list;
  }

  countByFilter(orders: OrderResponse[], tab: OrderFilterTab): number {
    if (tab === 'ALL') return orders.length;
    if (tab === 'COMPLETED') return orders.filter(o => o.orderStatus === 'COMPLETED' || o.orderStatus === 'PAID').length;
    if (tab === 'PENDING_PAYMENT') return orders.filter(o => o.orderStatus === 'PENDING_PAYMENT' || o.orderStatus === 'PROCESSING').length;
    return orders.filter(o => o.orderStatus === 'CANCELLED' || o.orderStatus === 'REFUNDED' || o.orderStatus === 'REFUND_PENDING').length;
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'COMPLETED': return 'Hoàn tất';
      case 'PAID': return 'Đã thanh toán';
      case 'PENDING_PAYMENT': return 'Chờ thanh toán';
      case 'PROCESSING': return 'Đang xử lý';
      case 'REFUNDED': return 'Đã hoàn tiền';
      case 'REFUND_PENDING': return 'Chờ hoàn tiền';
      case 'CANCELLED': return 'Đã hủy';
      default: return status;
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'COMPLETED':
      case 'PAID':
        return 'st-completed';
      case 'PENDING_PAYMENT':
      case 'PROCESSING':
        return 'st-pending';
      case 'REFUNDED':
      case 'REFUND_PENDING':
        return 'st-refunded';
      default:
        return 'st-cancelled';
    }
  }

  getRevealKey(orderId: number, itemId: number, idx: number): string {
    return `${orderId}-${itemId}-${idx}`;
  }

  isRevealed(key: string): boolean {
    return !!this.revealedMap[key];
  }

  toggleReveal(key: string): void {
    this.revealedMap[key] = !this.revealedMap[key];
  }

  parseSecret(raw: string): ParsedSecretField[] {
    return parseSecretFields(raw);
  }

  hasSensitiveField(raw: string): boolean {
    return parseSecretFields(raw).some(f => !!f.isSensitive);
  }

  toggleQr(orderId: number): void {
    this.expandedQrOrderId = this.expandedQrOrderId === orderId ? null : orderId;
  }

  copy(text: string, label?: string): void {
    navigator.clipboard?.writeText(text);
    this.toast.success(`Đã sao chép ${label || 'nội dung'}!`);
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
