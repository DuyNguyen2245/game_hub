import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthApiService } from '../../core/services/auth-api.service';
import { WalletService, VIETQR_BANK_INFO } from '../../core/services/wallet.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-recharge-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div *ngIf="isOpen" class="wg-modal-overlay" (click)="close()">
      <div class="wg-modal-card recharge-card" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="modal-head">
          <div class="head-title">
            <span class="icon">💳</span>
            <span>NẠP TIỀN VÍ NỘI BỘ QUA MÃ QR</span>
          </div>
          <button class="btn-close" (click)="close()" aria-label="Đóng">✕</button>
        </div>

        <!-- Body -->
        <div class="modal-body">
          <!-- CURRENT WALLET -->
          <div class="wallet-banner">
            <div>
              <span class="wallet-label">Số dư ví hiện tại:</span>
              <div class="wallet-val">{{ (walletService.balance$ | async) | number:'1.0-0' }} VNĐ</div>
            </div>
            <span class="instant-badge">⚡ Quét mã VietQR</span>
          </div>

          <div class="bank-section">
            <div class="qr-box">
              <div class="qr-img-wrapper">
                <img
                  [src]="walletService.buildVietQrUrl(selectedAmount, transferContent)"
                  alt="VietQR Nạp Ví GameHub"
                  class="qr-img" />
              </div>

              <!-- Quick amounts -->
              <div class="amount-pills">
                <button
                  type="button"
                  *ngFor="let amt of amounts"
                  class="pill-amt"
                  [class.active]="selectedAmount === amt"
                  (click)="selectedAmount = amt">
                  {{ amt | number:'1.0-0' }}đ
                </button>
              </div>
            </div>

            <!-- Transfer Info -->
            <div class="bank-info-table">
              <div class="info-row">
                <span class="info-label">Ngân hàng:</span>
                <span class="info-val"><strong>{{ bankInfo.bankName }}</strong></span>
              </div>
              <div class="info-row">
                <span class="info-label">Số tài khoản:</span>
                <span class="info-val highlight">
                  <span>{{ bankInfo.accountNo }}</span>
                  <button type="button" class="btn-copy" (click)="copy(bankInfo.accountNo)">Copy</button>
                </span>
              </div>
              <div class="info-row">
                <span class="info-label">Chủ tài khoản:</span>
                <span class="info-val"><strong>{{ bankInfo.accountName }}</strong></span>
              </div>
              <div class="info-row">
                <span class="info-label">Nội dung chuyển khoản:</span>
                <span class="info-val highlight">
                  <span class="code">{{ transferContent }}</span>
                  <button type="button" class="btn-copy" (click)="copy(transferContent)">Copy</button>
                </span>
              </div>
            </div>

            <div class="note-box">
              ⚠️ <strong>Lưu ý:</strong> Quét mã VietQR hoặc chuyển khoản đúng số tiền và nội dung <strong>{{ transferContent }}</strong>, sau đó bấm nút bên dưới để hệ thống kiểm tra biến động SePay và cộng tiền vào ví.
            </div>

            <button
              type="button"
              class="btn-pill btn-pill-primary w-full"
              [disabled]="loading"
              (click)="checkSePayTopup()">
              {{ loading ? 'Đang kiểm tra SePay...' : '🔄 Kiểm tra thanh toán (SePay)' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .recharge-card {
      max-width: 500px;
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
      font-size: 15px;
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
    .recharge-tabs {
      display: flex;
      background: #f8fafc;
      border-bottom: 1px solid var(--wg-border);
    }
    .tab-btn {
      flex: 1;
      padding: 12px;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      font-size: 13px;
      font-weight: 600;
      color: var(--wg-ink-3);
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .tab-btn.active {
      color: var(--wg-blue);
      border-bottom-color: var(--wg-blue);
      background: #ffffff;
    }
    .modal-body {
      padding: 20px;
    }
    .wallet-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: linear-gradient(135deg, #1668ff 0%, #0b4fd1 100%);
      color: #ffffff;
      padding: 14px 18px;
      border-radius: var(--wg-radius);
      margin-bottom: 18px;
    }
    .wallet-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      opacity: 0.85;
    }
    .wallet-val {
      font-size: 20px;
      font-weight: 800;
      font-family: var(--wg-font-display);
    }
    .instant-badge {
      font-size: 11px;
      background: rgba(255, 255, 255, 0.2);
      padding: 4px 8px;
      border-radius: var(--wg-radius-pill);
      font-weight: 600;
    }
    .qr-box {
      text-align: center;
      margin-bottom: 16px;
    }
    .qr-img-wrapper {
      display: inline-block;
      padding: 8px;
      background: #ffffff;
      border: 1px solid var(--wg-border);
      border-radius: var(--wg-radius);
      box-shadow: var(--wg-shadow-sm);
      margin-bottom: 12px;
    }
    .qr-img {
      width: 170px;
      height: 170px;
      object-fit: contain;
    }
    .amount-pills {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
    }
    .pill-amt {
      background: var(--wg-chip-bg);
      border: 1px solid var(--wg-chip-border);
      padding: 6px 12px;
      border-radius: var(--wg-radius-pill);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      color: var(--wg-ink-2);
      transition: var(--wg-transition);
    }
    .pill-amt.active {
      background: var(--wg-blue);
      color: #ffffff;
      border-color: var(--wg-blue);
    }
    .bank-info-table {
      background: var(--wg-chip-bg);
      padding: 12px 14px;
      border-radius: var(--wg-radius-sm);
      margin-bottom: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 13px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .info-label {
      color: var(--wg-ink-3);
    }
    .info-val.highlight {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn-copy {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      font-weight: 600;
    }
    .btn-copy:hover {
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
    }
    .code {
      font-family: monospace;
      font-weight: 700;
      color: var(--wg-blue);
    }
    .note-box {
      font-size: 12px;
      color: #92400e;
      background: #fef3c7;
      padding: 10px 12px;
      border-radius: var(--wg-radius-sm);
      margin-bottom: 16px;
      line-height: 1.4;
    }
    .telco-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .btn-telco {
      padding: 8px;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-sm);
      background: #ffffff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: var(--wg-transition);
    }
    .btn-telco.active {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue);
      color: var(--wg-blue);
    }
    .form-group {
      margin-bottom: 14px;
    }
    .form-group label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 6px;
      color: var(--wg-ink);
    }
    .select-input, .text-input {
      width: 100%;
      height: 42px;
      padding: 0 12px;
      border: 1px solid var(--wg-border-input);
      border-radius: var(--wg-radius-sm);
      font-size: 13px;
    }
    .w-full {
      width: 100%;
    }
  `]
})
export class RechargeModalComponent {
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();

  bankInfo = VIETQR_BANK_INFO;
  amounts = [50000, 100000, 200000, 500000, 1000000];
  selectedAmount = 100000;
  transferCode = this.generateCode();
  loading = false;

  constructor(
    public authService: AuthApiService,
    public walletService: WalletService,
    private toast: ToastService
  ) {}

  private generateCode(): number {
    return Math.floor(1000 + Math.random() * 9000);
  }

  get transferContent(): string {
    const uid = this.authService.getCurrentUser()?.userId;
    return uid ? `NAPVI U${uid} C${this.transferCode}` : `NAPVI ${this.transferCode}`;
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text);
    this.toast.info(`Đã sao chép: ${text}`);
  }

  checkSePayTopup(): void {
    if (!this.authService.isLoggedIn()) {
      this.toast.error('Vui lòng đăng nhập để kiểm tra giao dịch.');
      return;
    }

    this.loading = true;
    this.walletService.syncSePayTransactions().subscribe(res => {
      this.loading = false;
      if (res.success) {
        if (res.matched > 0) {
          this.toast.success(`Đã xác nhận ${res.matched} giao dịch qua SePay và cập nhật số dư ví!`);
          this.transferCode = this.generateCode();
        } else {
          this.toast.info(`Đã kiểm tra ${res.checked} giao dịch BIDV gần nhất trên SePay nhưng chưa thấy khoản chuyển mới.`);
        }
      } else {
        this.toast.error(res.message);
      }
    });
  }

  close(): void {
    this.closeEvent.emit();
  }
}
