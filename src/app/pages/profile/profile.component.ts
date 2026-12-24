import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthApiService } from '../../core/services/auth-api.service';
import { WalletService } from '../../core/services/wallet.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { UserProfileResponse } from '../../core/models/auth.model';
import { OrderResponse } from '../../core/models/order.model';
import { ParsedSecretField, parseSecretFields } from '../../core/utils/secret-parser.util';
import { RechargeModalComponent } from '../../components/recharge-modal/recharge-modal.component';

type ProfileTab = 'INFO' | 'ACCOUNTS' | 'PASSWORD';

interface PurchasedAccountEntry {
  uid: string;
  orderId: number;
  orderCode: string;
  productName: string;
  sku: string;
  unitPrice: number;
  unitIndex: number;
  quantity: number;
  purchasedAt?: string;
  deliveredAt?: string;
  rawSecret: string;
  fields: ParsedSecretField[];
  hasSensitive: boolean;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RechargeModalComponent],
  template: `
    <div class="profile-page">
      <!-- Top Bar -->
      <header class="profile-topbar">
        <div class="wg-container topbar-inner">
          <div class="topbar-left">
            <button type="button" class="btn-back" (click)="goHome()">
              ← Về cửa hàng
            </button>
            <div class="brand-mini">
              <span class="wibu">WIBU</span><span class="gem">GEM</span>
              <span class="sep">/</span>
              <span class="crumb">Thông tin cá nhân</span>
            </div>
          </div>

          <div class="topbar-right">
            <button *ngIf="authService.isStaff()" type="button" class="btn-pill btn-pill-outline btn-pill-sm" (click)="goAdmin()">
              🛡️ Trang quản trị
            </button>
            <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="logout()">
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <!-- Main Body -->
      <main class="wg-container profile-main">
        <div *ngIf="loading" class="loading-card">
          <div class="spinner"></div>
          <p>Đang tải hồ sơ cá nhân...</p>
        </div>

        <div *ngIf="!loading && profile" class="profile-grid">
          <!-- LEFT: Profile Summary & Quick Avatar Picker -->
          <aside class="summary-card">
            <div class="avatar-stage">
              <img
                *ngIf="form.avatarUrl && !avatarBroken"
                [src]="form.avatarUrl"
                [alt]="form.fullName || profile.fullName"
                class="avatar-img"
                (error)="avatarBroken = true" />
              <div *ngIf="!form.avatarUrl || avatarBroken" class="avatar-fallback">
                {{ getInitials(form.fullName || profile.fullName) }}
              </div>
              <span class="status-pill" [class.active]="profile.userStatus === 'ACTIVE'">
                {{ getStatusLabel(profile.userStatus) }}
              </span>
            </div>

            <h1 class="user-title">{{ form.fullName || profile.fullName }}</h1>
            <p class="user-email">{{ profile.email }}</p>

            <div class="roles-row">
              <span *ngFor="let r of profile.roles" class="role-chip" [class.admin]="r === 'ADMIN'">
                {{ r }}
              </span>
            </div>

            <div class="wallet-summary">
              <div>
                <span class="ws-label">💰 Số dư ví GameHub</span>
                <strong class="ws-val">{{ (walletService.balance$ | async) | number:'1.0-0' }}đ</strong>
              </div>
              <button type="button" class="btn-topup-mini" (click)="showRechargeModal = true">
                + Nạp ví
              </button>
            </div>

            <ul class="meta-list">
              <li>
                <span>🆔 Mã tài khoản</span>
                <strong>#{{ profile.userId }}</strong>
              </li>
              <li>
                <span>📱 Số điện thoại</span>
                <strong>{{ profile.phone || 'Chưa cập nhật' }}</strong>
              </li>
              <li>
                <span>🔑 Tài khoản đã mua</span>
                <strong>{{ purchasedAccounts.length }} acc</strong>
              </li>
              <li>
                <span>📦 Tổng đơn hàng</span>
                <strong>{{ orders.length }} đơn</strong>
              </li>
              <li *ngIf="profile.createdAt">
                <span>📅 Ngày tham gia</span>
                <strong>{{ profile.createdAt | date:'dd/MM/yyyy' }}</strong>
              </li>
            </ul>

            <!-- Quick Avatar Presets -->
            <div class="preset-box">
              <div class="preset-title">🎨 Chọn nhanh ảnh đại diện</div>
              <div class="preset-grid">
                <button
                  type="button"
                  *ngFor="let preset of avatarPresets"
                  class="preset-btn"
                  [class.selected]="form.avatarUrl === preset.url"
                  [title]="preset.label"
                  (click)="selectAvatarPreset(preset.url)">
                  <img [src]="preset.url" [alt]="preset.label" />
                </button>
              </div>
            </div>
          </aside>

          <!-- RIGHT: Tabs & Forms -->
          <section class="editor-card">
            <div class="tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                class="tab-btn"
                [class.active]="activeTab === 'INFO'"
                [attr.aria-selected]="activeTab === 'INFO'"
                (click)="activeTab = 'INFO'">
                👤 Thông tin cá nhân
              </button>
              <button
                type="button"
                role="tab"
                class="tab-btn"
                [class.active]="activeTab === 'ACCOUNTS'"
                [attr.aria-selected]="activeTab === 'ACCOUNTS'"
                (click)="activeTab = 'ACCOUNTS'">
                🔑 Tài khoản đã mua
                <span class="tab-badge">{{ purchasedAccounts.length }}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="tab-btn"
                [class.active]="activeTab === 'PASSWORD'"
                [attr.aria-selected]="activeTab === 'PASSWORD'"
                (click)="activeTab = 'PASSWORD'">
                🔒 Đổi mật khẩu
              </button>
            </div>

            <!-- TAB 1: Profile Info Form -->
            <form *ngIf="activeTab === 'INFO'" class="form-panel" (ngSubmit)="saveProfile()">
              <div class="panel-head">
                <h2>Tùy chỉnh thông tin cá nhân</h2>
                <p>Cập nhật họ tên, số điện thoại liên hệ và ảnh đại diện của bạn.</p>
              </div>

              <div class="form-grid">
                <div class="form-field full">
                  <label for="pf-email">Email đăng nhập</label>
                  <input
                    id="pf-email"
                    type="email"
                    [value]="profile.email"
                    disabled
                    class="input-disabled" />
                  <small class="field-hint">Email là định danh đăng nhập và không thể tự thay đổi.</small>
                </div>

                <div class="form-field full">
                  <label for="pf-name">Họ và tên <span class="req">*</span></label>
                  <input
                    id="pf-name"
                    name="fullName"
                    type="text"
                    [(ngModel)]="form.fullName"
                    maxlength="120"
                    required
                    placeholder="Nhập họ và tên hiển thị..." />
                </div>

                <div class="form-field">
                  <label for="pf-phone">Số điện thoại</label>
                  <input
                    id="pf-phone"
                    name="phone"
                    type="tel"
                    [(ngModel)]="form.phone"
                    maxlength="25"
                    placeholder="VD: 0912345678" />
                </div>

                <div class="form-field">
                  <label for="pf-avatar">URL Ảnh đại diện</label>
                  <div class="avatar-input-row">
                    <input
                      id="pf-avatar"
                      name="avatarUrl"
                      type="url"
                      [(ngModel)]="form.avatarUrl"
                      (ngModelChange)="avatarBroken = false"
                      maxlength="500"
                      placeholder="https://..." />
                    <button
                      *ngIf="form.avatarUrl"
                      type="button"
                      class="btn-clear-avatar"
                      (click)="form.avatarUrl = ''; avatarBroken = false"
                      title="Xóa ảnh đại diện">
                      ✕
                    </button>
                  </div>
                </div>
              </div>

              <div class="form-actions">
                <button
                  type="button"
                  class="btn-pill btn-pill-secondary btn-pill-sm"
                  [disabled]="savingProfile || !hasProfileChanges()"
                  (click)="resetProfileForm()">
                  Hoàn tác
                </button>
                <button
                  type="submit"
                  class="btn-pill btn-pill-primary"
                  [disabled]="savingProfile || !hasProfileChanges()">
                  {{ savingProfile ? 'Đang lưu...' : '💾 Lưu thay đổi' }}
                </button>
              </div>
            </form>

            <!-- TAB 2: Purchased Accounts & Order History -->
            <div *ngIf="activeTab === 'ACCOUNTS'" class="form-panel">
              <div class="accounts-head">
                <div class="panel-head" style="margin-bottom: 0;">
                  <h2>Kho tài khoản & Key đã mua</h2>
                  <p>Xem lại toàn bộ tài khoản game, mật khẩu và mã kích hoạt đã được bàn giao.</p>
                </div>
                <button type="button" class="btn-pill btn-pill-outline btn-pill-sm" (click)="refreshOrders()">
                  🔄 Làm mới
                </button>
              </div>

              <!-- Quick Summary Strip -->
              <div class="acc-stats-strip">
                <div class="acc-stat-pill">
                  <span class="asp-lbl">Tài khoản / Key đã nhận</span>
                  <strong class="asp-val text-blue">{{ purchasedAccounts.length }}</strong>
                </div>
                <div class="acc-stat-pill">
                  <span class="asp-lbl">Đơn hoàn tất</span>
                  <strong class="asp-val text-green">{{ getCompletedOrderCount() }}</strong>
                </div>
                <div class="acc-stat-pill">
                  <span class="asp-lbl">Tổng chi tiêu</span>
                  <strong class="asp-val">{{ getTotalSpent() | number:'1.0-0' }}đ</strong>
                </div>
              </div>

              <!-- Toolbar: Sub-view switch & Search -->
              <div class="acc-toolbar">
                <div class="acc-mode-pills">
                  <button
                    type="button"
                    class="mode-pill"
                    [class.active]="accountViewMode === 'ACCOUNTS'"
                    (click)="accountViewMode = 'ACCOUNTS'">
                    🔑 Tài khoản đã nhận ({{ purchasedAccounts.length }})
                  </button>
                  <button
                    type="button"
                    class="mode-pill"
                    [class.active]="accountViewMode === 'ORDERS'"
                    (click)="accountViewMode = 'ORDERS'">
                    📋 Tất cả đơn hàng ({{ orders.length }})
                  </button>
                </div>

                <div class="acc-search-wrap">
                  <input
                    type="text"
                    [(ngModel)]="accountSearch"
                    placeholder="Tìm tên sản phẩm, mã đơn, SKU..."
                    class="acc-search-input" />
                  <button
                    *ngIf="accountSearch"
                    type="button"
                    class="acc-search-clear"
                    (click)="accountSearch = ''">
                    ✕
                  </button>
                </div>
              </div>

              <!-- VIEW A: Flattened Purchased Accounts List -->
              <ng-container *ngIf="accountViewMode === 'ACCOUNTS'">
                <div *ngIf="getFilteredAccounts().length === 0" class="empty-accounts">
                  <div class="empty-ico">🎮</div>
                  <h3>{{ accountSearch ? 'Không tìm thấy tài khoản phù hợp' : 'Bạn chưa có tài khoản nào được bàn giao' }}</h3>
                  <p>
                    {{ accountSearch
                      ? 'Thử tìm với từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
                      : 'Sau khi thanh toán đơn hàng thành công, thông tin tài khoản & mật khẩu sẽ tự động lưu tại đây.' }}
                  </p>
                  <button *ngIf="!accountSearch" type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="goHome()">
                    🛒 Khám phá cửa hàng
                  </button>
                </div>

                <div class="purchased-list" *ngIf="getFilteredAccounts().length > 0">
                  <div *ngFor="let acc of getFilteredAccounts()" class="purchased-card">
                    <div class="pc-head">
                      <div class="pc-title-wrap">
                        <div class="pc-title-row">
                          <strong class="pc-name">{{ acc.productName }}</strong>
                          <span *ngIf="acc.quantity > 1" class="pc-unit-tag">Acc #{{ acc.unitIndex }}/{{ acc.quantity }}</span>
                        </div>
                        <div class="pc-meta">
                          <span>Mã đơn: <code>{{ acc.orderCode }}</code></span>
                          <span>·</span>
                          <span>SKU: <code>{{ acc.sku }}</code></span>
                          <span *ngIf="acc.deliveredAt || acc.purchasedAt">·</span>
                          <span *ngIf="acc.deliveredAt || acc.purchasedAt">
                            {{ (acc.deliveredAt || acc.purchasedAt) | date:'HH:mm dd/MM/yyyy' }}
                          </span>
                        </div>
                      </div>
                      <div class="pc-price">{{ acc.unitPrice | number:'1.0-0' }}đ</div>
                    </div>

                    <div class="pc-creds">
                      <div *ngFor="let f of acc.fields" class="pc-cred-row">
                        <span class="pc-cred-lbl">{{ f.icon }} {{ f.label }}</span>
                        <code class="pc-cred-val">
                          {{ (f.isSensitive && !isAccountRevealed(acc.uid)) ? '••••••••••••' : f.value }}
                        </code>
                        <button
                          type="button"
                          class="btn-copy-field"
                          (click)="copyText(f.value, f.label)">
                          Copy
                        </button>
                      </div>
                    </div>

                    <div class="pc-footer">
                      <button
                        *ngIf="acc.hasSensitive"
                        type="button"
                        class="pc-action-btn"
                        (click)="toggleRevealAccount(acc.uid)">
                        {{ isAccountRevealed(acc.uid) ? '🙈 Ẩn mật khẩu' : '👁️ Hiện mật khẩu' }}
                      </button>
                      <button
                        type="button"
                        class="pc-action-btn primary"
                        (click)="copyText(acc.rawSecret, 'Toàn bộ thông tin tài khoản')">
                        📋 Copy toàn bộ
                      </button>
                      <button
                        type="button"
                        class="pc-action-btn"
                        [disabled]="resendingOrderId === acc.orderId"
                        (click)="resendOrderEmail(acc.orderId, acc.orderCode)">
                        {{ resendingOrderId === acc.orderId ? '⏳ Đang gửi...' : '📧 Gửi lại Email' }}
                      </button>
                    </div>
                  </div>
                </div>
              </ng-container>

              <!-- VIEW B: All Orders History -->
              <ng-container *ngIf="accountViewMode === 'ORDERS'">
                <div *ngIf="getFilteredOrders().length === 0" class="empty-accounts">
                  <div class="empty-ico">📦</div>
                  <h3>Chưa có đơn hàng nào</h3>
                  <p>Lịch sử đặt hàng của bạn sẽ hiển thị đầy đủ tại đây.</p>
                  <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="goHome()">
                    🛒 Mua sắm ngay
                  </button>
                </div>

                <div class="purchased-list" *ngIf="getFilteredOrders().length > 0">
                  <div *ngFor="let o of getFilteredOrders()" class="order-summary-card">
                    <div class="pc-head">
                      <div>
                        <div class="pc-title-row">
                          <code class="order-code-lg">{{ o.orderCode }}</code>
                          <span
                            class="order-status-pill"
                            [class.st-done]="o.orderStatus === 'COMPLETED' || o.orderStatus === 'PAID'"
                            [class.st-warn]="o.orderStatus === 'PENDING_PAYMENT' || o.orderStatus === 'PROCESSING'"
                            [class.st-cancel]="o.orderStatus === 'CANCELLED' || o.orderStatus === 'REFUNDED'">
                            {{ getOrderStatusLabel(o.orderStatus) }}
                          </span>
                        </div>
                        <div class="pc-meta" *ngIf="o.createdAt">
                          Đặt lúc {{ o.createdAt | date:'HH:mm dd/MM/yyyy' }}
                          <span *ngIf="o.discountTotal > 0"> · Giảm {{ o.discountTotal | number:'1.0-0' }}đ</span>
                        </div>
                      </div>
                      <div class="pc-price">{{ o.totalAmount | number:'1.0-0' }}đ</div>
                    </div>

                    <ul class="order-items-mini">
                      <li *ngFor="let it of o.items">
                        <span>{{ it.productName }} <small>(x{{ it.quantity }})</small></span>
                        <strong>{{ it.lineTotal | number:'1.0-0' }}đ</strong>
                      </li>
                    </ul>

                    <div class="pc-footer" *ngIf="o.orderStatus === 'COMPLETED'">
                      <button
                        type="button"
                        class="pc-action-btn primary"
                        (click)="viewOrderInAccounts(o.orderCode)">
                        🔑 Xem TK/MK đã nhận
                      </button>
                      <button
                        type="button"
                        class="pc-action-btn"
                        [disabled]="resendingOrderId === o.orderId"
                        (click)="resendOrderEmail(o.orderId, o.orderCode)">
                        {{ resendingOrderId === o.orderId ? '⏳ Đang gửi...' : '📧 Gửi lại Email' }}
                      </button>
                    </div>
                  </div>
                </div>
              </ng-container>
            </div>

            <!-- TAB 3: Change Password Form -->
            <form *ngIf="activeTab === 'PASSWORD'" class="form-panel" (ngSubmit)="savePassword()">
              <div class="panel-head">
                <h2>Đổi mật khẩu tài khoản</h2>
                <p>Mật khẩu mới cần có độ dài từ 8 đến 64 ký tự để đảm bảo an toàn.</p>
              </div>

              <div class="form-grid">
                <div class="form-field full">
                  <label for="pw-current">Mật khẩu hiện tại <span class="req">*</span></label>
                  <div class="pw-wrap">
                    <input
                      id="pw-current"
                      name="currentPassword"
                      [type]="showCurrentPw ? 'text' : 'password'"
                      [(ngModel)]="pwForm.currentPassword"
                      required
                      placeholder="Nhập mật khẩu hiện tại..." />
                    <button type="button" class="btn-eye" (click)="showCurrentPw = !showCurrentPw" [attr.aria-label]="showCurrentPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'">
                      {{ showCurrentPw ? '🙈' : '👁️' }}
                    </button>
                  </div>
                </div>

                <div class="form-field">
                  <label for="pw-new">Mật khẩu mới <span class="req">*</span></label>
                  <div class="pw-wrap">
                    <input
                      id="pw-new"
                      name="newPassword"
                      [type]="showNewPw ? 'text' : 'password'"
                      [(ngModel)]="pwForm.newPassword"
                      minlength="8"
                      maxlength="64"
                      required
                      placeholder="Tối thiểu 8 ký tự..." />
                    <button type="button" class="btn-eye" (click)="showNewPw = !showNewPw" [attr.aria-label]="showNewPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'">
                      {{ showNewPw ? '🙈' : '👁️' }}
                    </button>
                  </div>
                  <small class="field-hint" [class.text-err]="pwForm.newPassword.length > 0 && pwForm.newPassword.length < 8">
                    {{ pwForm.newPassword.length > 0 && pwForm.newPassword.length < 8 ? 'Cần tối thiểu 8 ký tự.' : 'Nên kết hợp chữ hoa, chữ thường và số.' }}
                  </small>
                </div>

                <div class="form-field">
                  <label for="pw-confirm">Xác nhận mật khẩu mới <span class="req">*</span></label>
                  <input
                    id="pw-confirm"
                    name="confirmPassword"
                    [type]="showNewPw ? 'text' : 'password'"
                    [(ngModel)]="pwForm.confirmPassword"
                    minlength="8"
                    maxlength="64"
                    required
                    placeholder="Nhập lại mật khẩu mới..." />
                  <small
                    *ngIf="pwForm.confirmPassword && pwForm.newPassword !== pwForm.confirmPassword"
                    class="field-hint text-err">
                    Mật khẩu xác nhận chưa khớp.
                  </small>
                </div>
              </div>

              <div class="form-actions">
                <button
                  type="button"
                  class="btn-pill btn-pill-secondary btn-pill-sm"
                  [disabled]="savingPassword"
                  (click)="resetPasswordForm()">
                  Xóa form
                </button>
                <button
                  type="submit"
                  class="btn-pill btn-pill-primary"
                  [disabled]="savingPassword">
                  {{ savingPassword ? 'Đang cập nhật...' : '🔑 Cập nhật mật khẩu' }}
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      <!-- Recharge Wallet Modal -->
      <app-recharge-modal
        [isOpen]="showRechargeModal"
        (closeEvent)="showRechargeModal = false">
      </app-recharge-modal>
    </div>
  `,
  styles: [`
    .profile-page {
      min-height: 100vh;
      background: var(--wg-bg-page);
    }
    .profile-topbar {
      position: sticky;
      top: 0;
      z-index: 100;
      height: 68px;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--wg-border);
    }
    .topbar-inner {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .btn-back {
      height: 36px;
      padding: 0 14px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .btn-back:hover {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .brand-mini {
      display: none;
      align-items: center;
      gap: 6px;
      font-family: var(--wg-font-display);
      font-size: 15px;
      font-weight: 800;
    }
    @media (min-width: 640px) {
      .brand-mini { display: flex; }
    }
    .wibu { color: var(--wg-cyan); }
    .gem { color: var(--wg-blue); }
    .sep { color: var(--wg-ink-muted); font-weight: 400; }
    .crumb { font-weight: 600; color: var(--wg-ink-2); font-size: 13.5px; }
    .topbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .profile-main {
      padding-top: 28px;
      padding-bottom: 48px;
    }
    .loading-card {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-lg);
      padding: 48px 20px;
      text-align: center;
      color: var(--wg-ink-3);
    }
    .spinner {
      width: 34px;
      height: 34px;
      border: 3px solid var(--wg-border);
      border-top-color: var(--wg-blue);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .profile-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 22px;
      align-items: start;
    }
    @media (min-width: 860px) {
      .profile-grid {
        grid-template-columns: 320px 1fr;
      }
    }

    .summary-card, .editor-card {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-lg);
      box-shadow: var(--wg-shadow-card);
    }
    .summary-card {
      padding: 24px 20px;
      text-align: center;
    }
    .avatar-stage {
      position: relative;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: 12px;
    }
    .avatar-img, .avatar-fallback {
      width: 96px;
      height: 96px;
      border-radius: 50%;
      border: 3px solid var(--wg-blue-border);
      object-fit: cover;
      background: var(--wg-blue-surface);
    }
    .avatar-fallback {
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--wg-gradient-blue);
      color: #ffffff;
      font-family: var(--wg-font-display);
      font-size: 32px;
      font-weight: 800;
    }
    .status-pill {
      margin-top: -12px;
      padding: 2px 10px;
      border-radius: var(--wg-radius-pill);
      font-size: 10.5px;
      font-weight: 700;
      background: var(--wg-chip-bg);
      color: var(--wg-ink-2);
      border: 2px solid #ffffff;
    }
    .status-pill.active {
      background: var(--wg-success-soft);
      color: #065f46;
    }
    .user-title {
      font-family: var(--wg-font-display);
      font-size: 19px;
      font-weight: 800;
      color: var(--wg-ink);
      margin-bottom: 2px;
    }
    .user-email {
      font-size: 13px;
      color: var(--wg-ink-3);
      margin-bottom: 10px;
      word-break: break-all;
    }
    .roles-row {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 16px;
    }
    .role-chip {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: var(--wg-radius-pill);
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
    }
    .role-chip.admin {
      background: var(--wg-danger-soft);
      color: var(--wg-danger);
    }
    .wallet-summary {
      background: var(--wg-blue-surface);
      border: 1px solid var(--wg-blue-border-soft);
      border-radius: var(--wg-radius);
      padding: 12px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
      text-align: left;
    }
    .ws-label {
      display: block;
      font-size: 11.5px;
      color: var(--wg-ink-2);
      font-weight: 600;
    }
    .ws-val {
      font-family: var(--wg-font-display);
      font-size: 16px;
      font-weight: 800;
      color: var(--wg-blue);
    }
    .btn-topup-mini {
      padding: 6px 12px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-blue);
      background: var(--wg-blue);
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: var(--wg-transition);
    }
    .btn-topup-mini:hover {
      background: #1d4ed8;
    }
    .meta-list {
      list-style: none;
      margin: 0 0 18px;
      padding: 0;
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .meta-list li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12.5px;
      color: var(--wg-ink-3);
      padding-bottom: 7px;
      border-bottom: 1px dashed var(--wg-border);
    }
    .meta-list li:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .meta-list strong {
      color: var(--wg-ink);
    }

    .preset-box {
      text-align: left;
      padding-top: 14px;
      border-top: 1px solid var(--wg-border);
    }
    .preset-title {
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-ink-2);
      margin-bottom: 10px;
    }
    .preset-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
    }
    .preset-btn {
      padding: 3px;
      border-radius: 50%;
      border: 2px solid var(--wg-border);
      background: var(--wg-bg-page);
      cursor: pointer;
      overflow: hidden;
      aspect-ratio: 1;
      transition: var(--wg-transition);
    }
    .preset-btn:hover {
      border-color: var(--wg-blue-border);
      transform: translateY(-2px);
    }
    .preset-btn.selected {
      border-color: var(--wg-blue);
      box-shadow: 0 0 0 2px rgba(22, 104, 255, 0.2);
    }
    .preset-btn img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
    }

    .editor-card {
      overflow: hidden;
    }
    .tabs-bar {
      display: flex;
      gap: 4px;
      padding: 12px 18px 0;
      background: var(--wg-blue-surface);
      border-bottom: 1px solid var(--wg-border);
    }
    .tab-btn {
      padding: 10px 18px;
      border: none;
      border-bottom: 2.5px solid transparent;
      background: transparent;
      font-size: 13.5px;
      font-weight: 700;
      color: var(--wg-ink-3);
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .tab-btn:hover {
      color: var(--wg-blue);
    }
    .tab-btn.active {
      color: var(--wg-blue);
      border-bottom-color: var(--wg-blue);
      background: #ffffff;
      border-radius: 10px 10px 0 0;
    }
    .form-panel {
      padding: 24px;
    }
    .panel-head {
      margin-bottom: 20px;
    }
    .panel-head h2 {
      font-family: var(--wg-font-display);
      font-size: 18px;
      font-weight: 800;
      color: var(--wg-ink);
      margin-bottom: 4px;
    }
    .panel-head p {
      font-size: 13px;
      color: var(--wg-ink-3);
    }

    .form-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
    }
    @media (min-width: 640px) {
      .form-grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .form-field.full {
      grid-column: 1 / -1;
    }
    .form-field label {
      font-size: 13px;
      font-weight: 700;
      color: var(--wg-ink-2);
    }
    .req { color: var(--wg-danger); }
    .form-field input {
      height: 42px;
      padding: 0 14px;
      border: 1.5px solid var(--wg-border-input);
      border-radius: var(--wg-radius-sm);
      font-size: 13.5px;
      color: var(--wg-ink);
      background: #ffffff;
      transition: var(--wg-transition);
    }
    .form-field input:focus {
      outline: none;
      border-color: var(--wg-blue);
      box-shadow: 0 0 0 3px rgba(22, 104, 255, 0.12);
    }
    .input-disabled {
      background: var(--wg-chip-bg) !important;
      color: var(--wg-ink-3) !important;
      cursor: not-allowed;
    }
    .field-hint {
      font-size: 11.5px;
      color: var(--wg-ink-3);
    }
    .text-err {
      color: var(--wg-danger);
      font-weight: 600;
    }
    .avatar-input-row, .pw-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .avatar-input-row input, .pw-wrap input {
      width: 100%;
      padding-right: 40px;
    }
    .btn-clear-avatar, .btn-eye {
      position: absolute;
      right: 8px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: none;
      background: transparent;
      color: var(--wg-ink-3);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .btn-clear-avatar:hover, .btn-eye:hover {
      background: var(--wg-chip-bg);
      color: var(--wg-ink);
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid var(--wg-border);
    }
    .btn-pill:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    /* PURCHASED ACCOUNTS TAB */
    .tab-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 18px;
      padding: 0 6px;
      margin-left: 6px;
      border-radius: 999px;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      font-size: 11px;
      font-weight: 800;
    }
    .accounts-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }
    .acc-stats-strip {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    @media (max-width: 600px) {
      .acc-stats-strip { grid-template-columns: 1fr; }
    }
    .acc-stat-pill {
      background: #f8fafc;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .asp-lbl {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      font-weight: 600;
    }
    .asp-val {
      font-family: var(--wg-font-display);
      font-size: 17px;
      font-weight: 800;
      color: var(--wg-ink);
    }
    .asp-val.text-blue { color: var(--wg-blue); }
    .asp-val.text-green { color: #16a34a; }

    .acc-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 16px;
    }
    .acc-mode-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .mode-pill {
      padding: 6px 12px;
      border-radius: var(--wg-radius-pill);
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink-2);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .mode-pill.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .acc-search-wrap {
      position: relative;
      flex: 1;
      min-width: 210px;
      max-width: 300px;
    }
    .acc-search-input {
      width: 100%;
      height: 36px;
      padding: 0 30px 0 12px;
      border: 1.5px solid var(--wg-border-input);
      border-radius: var(--wg-radius-pill);
      font-size: 12.5px;
      color: var(--wg-ink);
    }
    .acc-search-input:focus {
      outline: none;
      border-color: var(--wg-blue);
    }
    .acc-search-clear {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      border: none;
      background: none;
      color: var(--wg-ink-3);
      cursor: pointer;
      font-size: 12px;
    }

    .empty-accounts {
      text-align: center;
      padding: 36px 20px;
      border: 1px dashed var(--wg-border-input);
      border-radius: var(--wg-radius-lg);
      background: #f8fafc;
    }
    .empty-ico {
      font-size: 34px;
      margin-bottom: 8px;
    }
    .empty-accounts h3 {
      font-size: 15px;
      font-weight: 700;
      color: var(--wg-ink);
      margin-bottom: 4px;
    }
    .empty-accounts p {
      font-size: 12.5px;
      color: var(--wg-ink-3);
      margin-bottom: 14px;
    }

    .purchased-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .purchased-card,
    .order-summary-card {
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius-md);
      background: #ffffff;
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    }
    .pc-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      background: #f8fafc;
      border-bottom: 1px solid var(--wg-border);
    }
    .pc-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .pc-name {
      font-size: 14px;
      color: var(--wg-ink);
    }
    .pc-unit-tag {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
    }
    .pc-meta {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      margin-top: 3px;
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      align-items: center;
    }
    .pc-meta code {
      background: #ffffff;
      border: 1px solid var(--wg-border);
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 11px;
      color: var(--wg-ink-2);
    }
    .pc-price {
      font-family: var(--wg-font-display);
      font-size: 14.5px;
      font-weight: 800;
      color: var(--wg-blue);
      white-space: nowrap;
    }

    .pc-creds {
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pc-cred-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 10px;
      border-radius: 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      flex-wrap: wrap;
    }
    .pc-cred-lbl {
      min-width: 125px;
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-ink-2);
    }
    .pc-cred-val {
      flex: 1;
      min-width: 140px;
      font-family: monospace;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--wg-ink);
      word-break: break-all;
    }
    .btn-copy-field {
      padding: 3px 9px;
      border-radius: 6px;
      border: 1px solid var(--wg-blue-border);
      background: #ffffff;
      color: var(--wg-blue);
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-copy-field:hover {
      background: var(--wg-blue);
      color: #ffffff;
    }

    .pc-footer {
      display: flex;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 8px;
      padding: 10px 16px;
      background: #ffffff;
      border-top: 1px dashed var(--wg-border);
    }
    .pc-action-btn {
      padding: 5px 11px;
      border-radius: 6px;
      border: 1px solid var(--wg-border-input);
      background: #ffffff;
      color: var(--wg-ink-2);
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .pc-action-btn:hover:not(:disabled) {
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .pc-action-btn.primary {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue-border);
      color: var(--wg-blue);
    }
    .pc-action-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .order-code-lg {
      font-size: 13px;
      font-weight: 800;
      color: var(--wg-ink);
    }
    .order-status-pill {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: #e2e8f0;
      color: #475569;
    }
    .order-status-pill.st-done { background: #dcfce7; color: #166534; }
    .order-status-pill.st-warn { background: #fef3c7; color: #92400e; }
    .order-status-pill.st-cancel { background: #fee2e2; color: #991b1b; }

    .order-items-mini {
      list-style: none;
      margin: 0;
      padding: 10px 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .order-items-mini li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12.5px;
      color: var(--wg-ink-2);
    }
    .order-items-mini li small {
      color: var(--wg-ink-3);
    }
  `]
})
export class ProfileComponent implements OnInit, OnDestroy {
  activeTab: ProfileTab = 'INFO';
  loading = true;
  savingProfile = false;
  savingPassword = false;
  avatarBroken = false;
  showCurrentPw = false;
  showNewPw = false;
  showRechargeModal = false;

  // Purchased Accounts & Orders state
  orders: OrderResponse[] = [];
  purchasedAccounts: PurchasedAccountEntry[] = [];
  accountViewMode: 'ACCOUNTS' | 'ORDERS' = 'ACCOUNTS';
  accountSearch = '';
  revealedAccounts: Record<string, boolean> = {};
  resendingOrderId: number | null = null;
  private ordersSub?: Subscription;

  profile: UserProfileResponse | null = null;
  form = {
    fullName: '',
    phone: '',
    avatarUrl: ''
  };

  pwForm = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  readonly avatarPresets = [
    { label: 'Gamer 1', url: 'https://api.dicebear.com/9.x/avataaars/svg?seed=GameHub1' },
    { label: 'Gamer 2', url: 'https://api.dicebear.com/9.x/avataaars/svg?seed=GameHub2' },
    { label: 'Adventurer 1', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Wibu1' },
    { label: 'Adventurer 2', url: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Wibu2' },
    { label: 'Lorelei 1', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=StarRail' },
    { label: 'Lorelei 2', url: 'https://api.dicebear.com/9.x/lorelei/svg?seed=Genshin' },
    { label: 'Bot 1', url: 'https://api.dicebear.com/9.x/bottts/svg?seed=Mecha1' },
    { label: 'Emoji 1', url: 'https://api.dicebear.com/9.x/fun-emoji/svg?seed=Lucky' }
  ];

  constructor(
    public authService: AuthApiService,
    public walletService: WalletService,
    private orderService: OrderService,
    private toast: ToastService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const tabParam = (this.route.snapshot.queryParamMap.get('tab') || '').toUpperCase();
    if (tabParam === 'ACCOUNTS' || tabParam === 'PASSWORD' || tabParam === 'INFO') {
      this.activeTab = tabParam as ProfileTab;
    }

    this.loadProfile();
    this.ordersSub = this.orderService.orders$.subscribe(list => {
      this.orders = list || [];
      this.purchasedAccounts = this.extractPurchasedAccounts(this.orders);
    });
    this.orderService.loadMyOrders(0, 50);
  }

  ngOnDestroy(): void {
    this.ordersSub?.unsubscribe();
  }

  refreshOrders(): void {
    this.orderService.loadMyOrders(0, 50);
    this.toast.info('Đang cập nhật danh sách tài khoản đã mua...');
  }

  private extractPurchasedAccounts(orders: OrderResponse[]): PurchasedAccountEntry[] {
    const entries: PurchasedAccountEntry[] = [];
    for (const o of orders) {
      if (o.orderStatus !== 'COMPLETED') continue;
      for (const it of o.items || []) {
        const secrets = it.deliveredItems || [];
        secrets.forEach((raw, idx) => {
          const fields = parseSecretFields(raw);
          entries.push({
            uid: `${o.orderId}-${it.orderItemId}-${idx}`,
            orderId: o.orderId,
            orderCode: o.orderCode,
            productName: it.productName,
            sku: it.sku,
            unitPrice: it.unitPrice,
            unitIndex: idx + 1,
            quantity: secrets.length,
            purchasedAt: o.createdAt,
            deliveredAt: it.deliveredAt,
            rawSecret: raw,
            fields,
            hasSensitive: fields.some(f => !!f.isSensitive)
          });
        });
      }
    }
    return entries;
  }

  getFilteredAccounts(): PurchasedAccountEntry[] {
    const kw = this.accountSearch.trim().toLowerCase();
    if (!kw) return this.purchasedAccounts;
    return this.purchasedAccounts.filter(a =>
      a.productName.toLowerCase().includes(kw) ||
      a.sku.toLowerCase().includes(kw) ||
      a.orderCode.toLowerCase().includes(kw) ||
      a.rawSecret.toLowerCase().includes(kw)
    );
  }

  getFilteredOrders(): OrderResponse[] {
    const kw = this.accountSearch.trim().toLowerCase();
    if (!kw) return this.orders;
    return this.orders.filter(o =>
      o.orderCode.toLowerCase().includes(kw) ||
      (o.items || []).some(it =>
        it.productName.toLowerCase().includes(kw) ||
        it.sku.toLowerCase().includes(kw)
      )
    );
  }

  getCompletedOrderCount(): number {
    return this.orders.filter(o => o.orderStatus === 'COMPLETED').length;
  }

  getTotalSpent(): number {
    return this.orders
      .filter(o => o.orderStatus === 'COMPLETED' || o.orderStatus === 'PAID')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  }

  isAccountRevealed(uid: string): boolean {
    return !!this.revealedAccounts[uid];
  }

  toggleRevealAccount(uid: string): void {
    this.revealedAccounts[uid] = !this.revealedAccounts[uid];
  }

  viewOrderInAccounts(orderCode: string): void {
    this.accountViewMode = 'ACCOUNTS';
    this.accountSearch = orderCode;
  }

  copyText(text: string, label?: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      this.toast.success(`Đã sao chép ${label || 'nội dung'}!`);
    }).catch(() => {
      this.toast.info(text);
    });
  }

  resendOrderEmail(orderId: number, orderCode: string): void {
    if (this.resendingOrderId === orderId) return;
    this.resendingOrderId = orderId;
    this.orderService.resendMyOrderEmail(orderId).subscribe({
      next: res => {
        this.resendingOrderId = null;
        const email = res?.data?.email ? ` (${res.data.email})` : '';
        this.toast.success(`📧 Đã gửi lại thông tin đơn #${orderCode} về email${email}!`);
      },
      error: err => {
        this.resendingOrderId = null;
        this.toast.error(err?.error?.message || err?.message || 'Không thể gửi lại email bàn giao.');
      }
    });
  }

  getOrderStatusLabel(status: string): string {
    switch (status) {
      case 'PENDING_PAYMENT': return 'Chờ thanh toán';
      case 'PAID': return 'Đã thanh toán';
      case 'PROCESSING': return 'Đang xử lý';
      case 'COMPLETED': return 'Hoàn tất';
      case 'CANCELLED': return 'Đã hủy';
      case 'REFUND_PENDING': return 'Chờ hoàn tiền';
      case 'REFUNDED': return 'Đã hoàn tiền';
      default: return status;
    }
  }

  loadProfile(): void {
    this.loading = true;
    this.authService.getMyProfile().subscribe({
      next: res => {
        this.loading = false;
        if (res.data) {
          this.profile = res.data;
          this.resetProfileForm();
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err.message || 'Không thể tải thông tin cá nhân.');
      }
    });
  }

  resetProfileForm(): void {
    if (!this.profile) return;
    this.form = {
      fullName: this.profile.fullName || '',
      phone: this.profile.phone || '',
      avatarUrl: this.profile.avatarUrl || ''
    };
    this.avatarBroken = false;
  }

  hasProfileChanges(): boolean {
    if (!this.profile) return false;
    return (
      this.form.fullName.trim() !== (this.profile.fullName || '') ||
      this.form.phone.trim() !== (this.profile.phone || '') ||
      this.form.avatarUrl.trim() !== (this.profile.avatarUrl || '')
    );
  }

  selectAvatarPreset(url: string): void {
    this.form.avatarUrl = url;
    this.avatarBroken = false;
  }

  saveProfile(): void {
    if (!this.form.fullName.trim()) {
      this.toast.error('Họ và tên không được để trống.');
      return;
    }
    this.savingProfile = true;
    this.authService.updateMyProfile(this.form).subscribe({
      next: res => {
        this.savingProfile = false;
        if (res.data) {
          this.profile = res.data;
          this.resetProfileForm();
        }
        this.toast.success('Đã cập nhật thông tin cá nhân thành công!');
      },
      error: err => {
        this.savingProfile = false;
        this.toast.error(err.message || 'Cập nhật thông tin thất bại.');
      }
    });
  }

  resetPasswordForm(): void {
    this.pwForm = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    };
  }

  savePassword(): void {
    if (!this.pwForm.currentPassword || !this.pwForm.newPassword || !this.pwForm.confirmPassword) {
      this.toast.error('Vui lòng nhập đầy đủ các trường mật khẩu.');
      return;
    }
    if (this.pwForm.newPassword.length < 8 || this.pwForm.newPassword.length > 64) {
      this.toast.error('Mật khẩu mới phải từ 8 đến 64 ký tự.');
      return;
    }
    if (this.pwForm.newPassword !== this.pwForm.confirmPassword) {
      this.toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    this.savingPassword = true;
    this.authService.changeMyPassword(this.pwForm).subscribe({
      next: () => {
        this.savingPassword = false;
        this.resetPasswordForm();
        this.toast.success('Đổi mật khẩu thành công!');
      },
      error: err => {
        this.savingPassword = false;
        this.toast.error(err.message || 'Đổi mật khẩu thất bại.');
      }
    });
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'Đang hoạt động';
      case 'LOCKED': return 'Bị khóa';
      case 'PENDING_VERIFICATION': return 'Chờ xác minh';
      default: return status;
    }
  }

  getInitials(name?: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    return parts[parts.length - 1][0].toUpperCase();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  goAdmin(): void {
    this.router.navigate(['/admin']);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
