import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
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
          <button type="button" class="btn-close" (click)="close()" aria-label="Đóng">✕</button>
        </div>

        <!-- Body -->
        <div class="modal-body">
          <!-- Current Wallet -->
          <div class="wallet-banner">
            <div>
              <span class="wallet-label">Số dư ví hiện tại:</span>
              <div class="wallet-val">{{ (walletService.balance$ | async) | number:'1.0-0' }} VNĐ</div>
            </div>
            <span class="instant-badge">⚡ VietQR · SePay Tự Động</span>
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
                  (click)="selectAmount(amt)">
                  {{ amt / 1000 }}k
                </button>
              </div>

              <div class="custom-amt-row">
                <label>Hoặc nhập số tiền (VNĐ):</label>
                <input
                  type="number"
                  min="10000"
                  step="10000"
                  [(ngModel)]="selectedAmount"
                  class="amt-input" />
              </div>
            </div>

            <div class="bank-info">
              <div class="info-row">
                <span class="lbl">Ngân hàng:</span>
                <strong>{{ bankInfo.bankName }}</strong>
              </div>
              <div class="info-row">
                <span class="lbl">Số tài khoản:</span>
                <div class="copy-group">
                  <strong class="code-text">{{ bankInfo.accountNo }}</strong>
                  <button type="button" class="btn-copy-sm" (click)="copy(bankInfo.accountNo, 'Số tài khoản')">Copy</button>
                </div>
              </div>
              <div class="info-row">
                <span class="lbl">Chủ tài khoản:</span>
                <strong>{{ bankInfo.accountName }}</strong>
              </div>
              <div class="info-row">
                <span class="lbl">Số tiền nạp:</span>
                <strong class="text-blue">{{ selectedAmount | number:'1.0-0' }} VNĐ</strong>
              </div>
              <div class="info-row highlight">
                <span class="lbl">Nội dung CK (bắt buộc):</span>
                <div class="copy-group">
                  <strong class="transfer-code">{{ transferContent }}</strong>
                  <button type="button" class="btn-copy-sm" (click)="copy(transferContent, 'Nội dung CK')">Copy</button>
                </div>
              </div>

              <div class="note-box">
                ⚠️ Vui lòng chuyển khoản đúng <strong>Số tài khoản</strong> và <strong>Nội dung CK</strong> để hệ thống SePay tự động cộng tiền vào ví sau 5–15 giây.
              </div>

              <div class="action-buttons">
                <button
                  type="button"
                  class="btn-pill btn-pill-primary"
                  style="width: 100%;"
                  [disabled]="checkingSePay"
                  (click)="checkSePayTopup()">
                  {{ checkingSePay ? '⏳ Đang kiểm tra SePay...' : '🔄 Kiểm tra thanh toán (SePay)' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .recharge-card {
      max-width: 720px;
      width: 95vw;
      padding: 0;
      overflow: hidden;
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
      font-size: 14.5px;
      font-weight: 800;
      color: var(--wg-ink);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn-close {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 1px solid var(--wg-border-input);
      background: var(--wg-card-bg);
      color: var(--wg-ink-2);
      cursor: pointer;
    }
    .modal-body {
      padding: 20px;
      max-height: 82vh;
      overflow-y: auto;
    }
    .wallet-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 14px 16px;
      border-radius: 12px;
      background: linear-gradient(135deg, #eff6ff 0%, #ecfeff 100%);
      border: 1px solid var(--wg-blue-border);
      margin-bottom: 18px;
    }
    .wallet-label {
      font-size: 12px;
      color: #475569;
      font-weight: 600;
    }
    .wallet-val {
      font-family: var(--wg-font-display);
      font-size: 22px;
      font-weight: 800;
      color: #1668ff;
    }
    .instant-badge {
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      background: #dcfce7;
      color: #15803d;
    }
    .bank-section {
      display: grid;
      grid-template-columns: 240px 1fr;
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 680px) {
      .bank-section {
        grid-template-columns: 1fr;
      }
    }
    .qr-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .qr-img-wrapper {
      width: 220px;
      height: 220px;
      padding: 8px;
      background: #ffffff;
      border: 1px solid var(--wg-border-input);
      border-radius: 12px;
      box-shadow: var(--wg-shadow-sm);
    }
    .qr-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .amount-pills {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      width: 100%;
    }
    .pill-amt {
      padding: 6px 4px;
      border-radius: 8px;
      border: 1px solid var(--wg-border-input);
      background: var(--wg-card-bg);
      color: var(--wg-ink-2);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .pill-amt.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .custom-amt-row {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .custom-amt-row label {
      font-size: 11.5px;
      color: var(--wg-ink-3);
      font-weight: 600;
    }
    .amt-input {
      width: 100%;
      height: 36px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--wg-border-input);
      background: var(--wg-card-bg);
      color: var(--wg-ink);
      font-size: 13px;
      font-weight: 700;
    }
    .bank-info {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--wg-bg-page);
      border: 1px solid var(--wg-border);
      font-size: 12.5px;
    }
    .info-row.highlight {
      background: var(--wg-blue-soft);
      border-color: var(--wg-blue-border);
    }
    .info-row .lbl {
      color: var(--wg-ink-3);
      font-weight: 600;
    }
    .copy-group {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .code-text, .transfer-code {
      font-family: monospace;
      font-size: 13px;
      color: var(--wg-blue);
    }
    .text-blue {
      color: var(--wg-blue);
    }
    .btn-copy-sm {
      padding: 3px 8px;
      border-radius: 5px;
      border: 1px solid var(--wg-blue-border);
      background: var(--wg-card-bg);
      color: var(--wg-blue);
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-copy-sm:hover {
      background: var(--wg-blue);
      color: #ffffff;
    }
    .note-box {
      font-size: 12px;
      color: #b45309;
      background: #fef3c7;
      border: 1px solid #fde68a;
      border-radius: 8px;
      padding: 9px 12px;
      line-height: 1.45;
    }
    .action-buttons {
      margin-top: 4px;
    }
  `]
})
export class RechargeModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();

  readonly bankInfo = VIETQR_BANK_INFO;
  readonly amounts = [50000, 100000, 200000, 500000, 1000000, 2000000];
  selectedAmount = 100000;
  transferContent = 'NAPVI U1 C1000';
  checkingSePay = false;
  private recordedRef = '';

  constructor(
    private authService: AuthApiService,
    public walletService: WalletService,
    private toast: ToastService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true) {
      this.generateTransferContent();
      this.walletService.refreshBalance();
    }
  }

  private generateTransferContent(): void {
    const userId = this.authService.getCurrentUser()?.userId ?? 0;
    const rand = Math.floor(1000 + Math.random() * 9000);
    this.transferContent = `NAPVI U${userId} C${rand}`;
    this.recordedRef = '';
  }

  selectAmount(amt: number): void {
    this.selectedAmount = amt;
  }

  copy(text: string, label: string): void {
    navigator.clipboard?.writeText(text);
    this.toast.success(`Đã sao chép ${label}: ${text}`);
  }

  checkSePayTopup(): void {
    if (!this.authService.isLoggedIn()) {
      this.toast.error('Vui lòng đăng nhập để nạp ví.');
      return;
    }
    if (!this.selectedAmount || this.selectedAmount < 10000) {
      this.toast.error('Số tiền nạp tối thiểu là 10.000đ.');
      return;
    }

    this.checkingSePay = true;
    const beforeBalance = this.walletService.getBalance();

    const runSync = () => {
      this.walletService.syncSePayTransactions().subscribe(res => {
        this.checkingSePay = false;
        if (!res.success) {
          this.toast.error(res.message);
          return;
        }
        setTimeout(() => {
          const afterBalance = this.walletService.getBalance();
          if (res.matched > 0 || afterBalance > beforeBalance) {
            this.toast.success('🎉 Đã xác nhận giao dịch nạp ví qua SePay và cộng số dư!');
            this.generateTransferContent();
          } else {
            this.toast.info(`Đã kiểm tra ${res.checked} giao dịch BIDV gần nhất nhưng chưa thấy tiền vào (${this.transferContent}).`);
          }
        }, 400);
      });
    };

    if (this.recordedRef !== this.transferContent) {
      this.recordedRef = this.transferContent;
      this.walletService.topupByQr(this.selectedAmount, this.transferContent).subscribe(() => runSync());
    } else {
      runSync();
    }
  }

  close(): void {
    this.closeEvent.emit();
  }
}
