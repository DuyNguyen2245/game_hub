import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthApiService } from '../../core/services/auth-api.service';
import { WalletService } from '../../core/services/wallet.service';
import { ToastService } from '../../core/services/toast.service';
import { UserProfileResponse } from '../../core/models/auth.model';

type ProfileTab = 'INFO' | 'PASSWORD';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
              <span class="ws-label">💰 Số dư ví GameHub</span>
              <strong class="ws-val">{{ (walletService.balance$ | async) | number:'1.0-0' }}đ</strong>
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

            <!-- TAB 2: Change Password Form -->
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
      margin-bottom: 16px;
    }
    .ws-label {
      font-size: 12.5px;
      color: var(--wg-ink-2);
      font-weight: 600;
    }
    .ws-val {
      font-family: var(--wg-font-display);
      font-size: 16px;
      font-weight: 800;
      color: var(--wg-blue);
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
  `]
})
export class ProfileComponent implements OnInit {
  activeTab: ProfileTab = 'INFO';
  loading = true;
  savingProfile = false;
  savingPassword = false;
  avatarBroken = false;
  showCurrentPw = false;
  showNewPw = false;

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
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProfile();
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
