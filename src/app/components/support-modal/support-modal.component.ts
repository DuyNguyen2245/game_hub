import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthApiService } from '../../core/services/auth-api.service';
import { TicketApiService, TicketResponse } from '../../core/services/ticket-api.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-support-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div *ngIf="isOpen" class="wg-modal-overlay" (click)="close()">
      <div class="wg-modal-card sup-modal" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="sup-head">
          <div class="sup-title-wrap">
            <span class="sup-ico">💬</span>
            <div>
              <h3>Gửi thông tin liên hệ hỗ trợ</h3>
              <p>Để lại SĐT / Zalo / Facebook và vấn đề cần hỗ trợ, Admin sẽ chủ động liên hệ lại cho bạn.</p>
            </div>
          </div>
          <button type="button" class="sup-close" (click)="close()" aria-label="Đóng">✕</button>
        </div>

        <!-- Not logged in -->
        <div *ngIf="!authService.isLoggedIn()" class="sup-guest">
          <div class="guest-ico">🔐</div>
          <h4>Vui lòng đăng nhập để gửi phiếu hỗ trợ</h4>
          <p>Đăng nhập giúp Admin biết đúng tài khoản và đơn hàng của bạn để hỗ trợ nhanh hơn.</p>
          <button type="button" class="btn-pill btn-pill-primary" (click)="goLogin()">
            Đăng nhập ngay
          </button>
        </div>

        <!-- Logged in -->
        <ng-container *ngIf="authService.isLoggedIn()">
          <!-- Tabs -->
          <div class="sup-tabs">
            <button
              type="button"
              class="sup-tab"
              [class.active]="activeTab === 'FORM'"
              (click)="activeTab = 'FORM'">
              📝 Gửi liên hệ mới
            </button>
            <button
              type="button"
              class="sup-tab"
              [class.active]="activeTab === 'HISTORY'"
              (click)="activeTab = 'HISTORY'; loadMyTickets()">
              📋 Phiếu đã gửi
              <span *ngIf="myTickets.length > 0" class="sup-cnt">{{ myTickets.length }}</span>
            </button>
          </div>

          <div class="sup-body">
            <!-- TAB 1: Contact Form -->
            <ng-container *ngIf="activeTab === 'FORM'">
              <div *ngIf="submittedTicket" class="sup-success-box">
                <div class="suc-ico">✅</div>
                <h4>Đã tiếp nhận yêu cầu hỗ trợ!</h4>
                <p>
                  Mã phiếu của bạn: <code>{{ submittedTicket.ticketCode }}</code>.<br />
                  Admin đã nhận được thông tin liên hệ và sẽ sớm liên hệ lại cho bạn.
                </p>
                <div class="suc-actions">
                  <button type="button" class="btn-pill btn-pill-outline btn-pill-sm" (click)="activeTab = 'HISTORY'; loadMyTickets()">
                    Xem phiếu đã gửi
                  </button>
                  <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="resetForm()">
                    Gửi yêu cầu khác
                  </button>
                </div>
              </div>

              <form *ngIf="!submittedTicket" (ngSubmit)="submit()" class="sup-form">
                <div class="quick-topics">
                  <span class="qt-lbl">Chọn nhanh vấn đề:</span>
                  <div class="qt-pills">
                    <button
                      type="button"
                      *ngFor="let topic of quickTopics"
                      class="qt-pill"
                      [class.active]="form.subject === topic"
                      (click)="form.subject = topic">
                      {{ topic }}
                    </button>
                  </div>
                </div>

                <div class="sup-field">
                  <label>Tiêu đề / Vấn đề cần hỗ trợ *</label>
                  <input
                    type="text"
                    name="subject"
                    [(ngModel)]="form.subject"
                    maxlength="180"
                    required
                    placeholder="VD: Hỗ trợ bảo hành tài khoản, kiểm tra nạp ví..." />
                </div>

                <div class="sup-grid">
                  <div class="sup-field">
                    <label>Thông tin liên hệ (SĐT / Zalo / Link FB) *</label>
                    <input
                      type="text"
                      name="contactInfo"
                      [(ngModel)]="form.contactInfo"
                      required
                      placeholder="VD: Zalo 0912345678 hoặc fb.com/..." />
                  </div>
                  <div class="sup-field">
                    <label>Mã đơn hàng liên quan (nếu có)</label>
                    <input
                      type="text"
                      name="orderCode"
                      [(ngModel)]="form.orderCode"
                      placeholder="VD: GH-3FFFEDF1" />
                  </div>
                </div>

                <div class="sup-field">
                  <label>Nội dung chi tiết *</label>
                  <textarea
                    name="note"
                    [(ngModel)]="form.note"
                    rows="3"
                    required
                    placeholder="Mô tả ngắn vấn đề bạn gặp phải để Admin chuẩn bị trước khi liên hệ lại..."></textarea>
                </div>

                <div class="sup-foot">
                  <button type="button" class="btn-pill btn-pill-secondary btn-pill-sm" (click)="close()">Hủy</button>
                  <button type="submit" class="btn-pill btn-pill-primary" [disabled]="submitting">
                    {{ submitting ? 'Đang gửi...' : '📨 Gửi thông tin liên hệ' }}
                  </button>
                </div>
              </form>
            </ng-container>

            <!-- TAB 2: My Submitted Tickets -->
            <ng-container *ngIf="activeTab === 'HISTORY'">
              <div *ngIf="loadingTickets" class="sup-empty">Đang tải danh sách phiếu hỗ trợ...</div>
              <div *ngIf="!loadingTickets && myTickets.length === 0" class="sup-empty">
                <p>Bạn chưa gửi phiếu hỗ trợ nào.</p>
                <button type="button" class="btn-pill btn-pill-primary btn-pill-sm" (click)="activeTab = 'FORM'">
                  Gửi liên hệ ngay
                </button>
              </div>

              <div *ngIf="!loadingTickets && myTickets.length > 0" class="ticket-list">
                <div *ngFor="let t of myTickets" class="ticket-card">
                  <div class="tk-head">
                    <div>
                      <code class="tk-code">{{ t.ticketCode }}</code>
                      <span class="tk-date">{{ t.createdAt | date:'HH:mm dd/MM/yyyy' }}</span>
                    </div>
                    <span class="tk-status" [ngClass]="'st-' + t.ticketStatus.toLowerCase()">
                      {{ getStatusLabel(t.ticketStatus) }}
                    </span>
                  </div>
                  <div class="tk-subject">{{ t.subject }}</div>
                  <div class="tk-msg" *ngIf="t.messages?.length">
                    {{ t.messages![0].messageContent }}
                  </div>
                  <div *ngIf="t.messages && t.messages.length > 1" class="tk-replies">
                    <div *ngFor="let m of t.messages.slice(1)" class="tk-reply-item">
                      <strong>💬 Ghi chú từ Admin:</strong> {{ m.messageContent }}
                    </div>
                  </div>
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
  styles: [`
    .sup-modal {
      max-width: 600px;
      width: 95vw;
      padding: 0;
      overflow: hidden;
    }
    .sup-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding: 18px 20px;
      background: var(--wg-blue-surface);
      border-bottom: 1px solid var(--wg-border);
    }
    .sup-title-wrap {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .sup-ico {
      font-size: 24px;
      line-height: 1;
      margin-top: 2px;
    }
    .sup-title-wrap h3 {
      margin: 0;
      font-family: var(--wg-font-display);
      font-size: 16px;
      font-weight: 800;
      color: var(--wg-ink);
    }
    .sup-title-wrap p {
      margin: 3px 0 0;
      font-size: 12px;
      color: var(--wg-ink-3);
    }
    .sup-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid var(--wg-border-input);
      background: var(--wg-card-bg);
      color: var(--wg-ink-2);
      cursor: pointer;
      flex-shrink: 0;
    }
    .sup-guest {
      text-align: center;
      padding: 36px 24px;
    }
    .guest-ico {
      font-size: 38px;
      margin-bottom: 10px;
    }
    .sup-guest h4 {
      margin: 0 0 6px;
      font-size: 16px;
      color: var(--wg-ink);
    }
    .sup-guest p {
      margin: 0 0 18px;
      font-size: 13px;
      color: var(--wg-ink-3);
    }
    .sup-tabs {
      display: flex;
      gap: 4px;
      padding: 10px 18px 0;
      border-bottom: 1px solid var(--wg-border);
      background: var(--wg-bg-page);
    }
    .sup-tab {
      padding: 9px 14px;
      border: none;
      border-bottom: 2.5px solid transparent;
      background: transparent;
      font-size: 13px;
      font-weight: 700;
      color: var(--wg-ink-3);
      cursor: pointer;
    }
    .sup-tab.active {
      color: var(--wg-blue);
      border-bottom-color: var(--wg-blue);
    }
    .sup-cnt {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      margin-left: 5px;
      border-radius: 999px;
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      font-size: 11px;
    }
    .sup-body {
      padding: 18px 20px 20px;
      max-height: 70vh;
      overflow-y: auto;
    }
    .quick-topics {
      margin-bottom: 14px;
    }
    .qt-lbl {
      display: block;
      font-size: 12px;
      font-weight: 700;
      color: var(--wg-ink-2);
      margin-bottom: 6px;
    }
    .qt-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .qt-pill {
      padding: 5px 11px;
      border-radius: 999px;
      border: 1px solid var(--wg-border-input);
      background: var(--wg-chip-bg);
      color: var(--wg-ink-2);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .qt-pill.active {
      background: var(--wg-blue);
      border-color: var(--wg-blue);
      color: #ffffff;
    }
    .sup-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .sup-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 560px) {
      .sup-grid { grid-template-columns: 1fr; }
    }
    .sup-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .sup-field label {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--wg-ink-2);
    }
    .sup-field input,
    .sup-field textarea {
      padding: 9px 12px;
      border: 1.5px solid var(--wg-border-input);
      border-radius: 8px;
      font-size: 13px;
      background: var(--wg-card-bg);
      color: var(--wg-ink);
    }
    .sup-field input:focus,
    .sup-field textarea:focus {
      outline: none;
      border-color: var(--wg-blue);
    }
    .sup-foot {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--wg-border);
    }
    .sup-success-box {
      text-align: center;
      padding: 20px 12px;
    }
    .suc-ico { font-size: 40px; margin-bottom: 8px; }
    .sup-success-box h4 {
      margin: 0 0 6px;
      font-size: 16px;
      color: var(--wg-ink);
    }
    .sup-success-box p {
      font-size: 13px;
      color: var(--wg-ink-2);
      margin-bottom: 16px;
      line-height: 1.55;
    }
    .sup-success-box code {
      background: var(--wg-blue-soft);
      color: var(--wg-blue);
      padding: 2px 8px;
      border-radius: 5px;
      font-weight: 700;
    }
    .suc-actions {
      display: flex;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .sup-empty {
      text-align: center;
      padding: 30px 16px;
      font-size: 13px;
      color: var(--wg-ink-3);
    }
    .ticket-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .ticket-card {
      border: 1px solid var(--wg-border);
      border-radius: 10px;
      padding: 12px 14px;
      background: var(--wg-bg-page);
    }
    .tk-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .tk-code {
      font-weight: 800;
      color: var(--wg-blue);
      font-size: 12.5px;
      margin-right: 8px;
    }
    .tk-date {
      font-size: 11px;
      color: var(--wg-ink-3);
    }
    .tk-status {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .st-open { background: #fef3c7; color: #b45309; }
    .st-in_progress { background: #dbeafe; color: #1d4ed8; }
    .st-resolved { background: #dcfce7; color: #15803d; }
    .st-closed { background: #e2e8f0; color: #475569; }
    .tk-subject {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--wg-ink);
      margin-bottom: 4px;
    }
    .tk-msg {
      font-size: 12.5px;
      color: var(--wg-ink-2);
      white-space: pre-line;
    }
    .tk-replies {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed var(--wg-border);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .tk-reply-item {
      font-size: 12px;
      color: var(--wg-blue);
      background: var(--wg-blue-soft);
      padding: 6px 8px;
      border-radius: 6px;
    }
  `]
})
export class SupportModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() openLoginEvent = new EventEmitter<void>();

  activeTab: 'FORM' | 'HISTORY' = 'FORM';
  submitting = false;
  loadingTickets = false;
  submittedTicket: TicketResponse | null = null;
  myTickets: TicketResponse[] = [];

  readonly quickTopics = [
    'Bảo hành tài khoản',
    'Hỗ trợ thanh toán / Nạp ví',
    'Tư vấn chọn tài khoản',
    'Vấn đề khác'
  ];

  form = {
    subject: '',
    contactInfo: '',
    orderCode: '',
    note: ''
  };

  constructor(
    public authService: AuthApiService,
    private ticketService: TicketApiService,
    private toast: ToastService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true) {
      const user = this.authService.getCurrentUser();
      if (user) {
        if (!this.form.contactInfo && user.phone) {
          this.form.contactInfo = user.phone;
        }
        this.loadMyTickets();
      }
    }
  }

  loadMyTickets(): void {
    if (!this.authService.isLoggedIn()) return;
    this.loadingTickets = true;
    this.ticketService.getMyTickets(0, 20).subscribe({
      next: res => {
        this.loadingTickets = false;
        this.myTickets = res.data?.content || [];
      },
      error: () => {
        this.loadingTickets = false;
      }
    });
  }

  submit(): void {
    if (!this.form.subject.trim() || !this.form.contactInfo.trim() || !this.form.note.trim()) {
      this.toast.error('Vui lòng nhập đầy đủ vấn đề, thông tin liên hệ và nội dung.');
      return;
    }

    const lines = [
      `Thông tin liên hệ: ${this.form.contactInfo.trim()}`
    ];
    if (this.form.orderCode.trim()) {
      lines.push(`Mã đơn liên quan: ${this.form.orderCode.trim()}`);
    }
    lines.push(`Nội dung: ${this.form.note.trim()}`);

    this.submitting = true;
    this.ticketService.createTicket({
      subject: this.form.subject.trim(),
      message: lines.join('\n'),
      priority: 'NORMAL'
    }).subscribe({
      next: res => {
        this.submitting = false;
        this.submittedTicket = res.data;
        this.toast.success('Đã gửi thông tin liên hệ! Admin sẽ liên hệ lại sớm.');
        this.loadMyTickets();
      },
      error: err => {
        this.submitting = false;
        this.toast.error(err?.message || 'Không thể gửi phiếu hỗ trợ.');
      }
    });
  }

  resetForm(): void {
    const user = this.authService.getCurrentUser();
    this.submittedTicket = null;
    this.form = {
      subject: '',
      contactInfo: user?.phone || '',
      orderCode: '',
      note: ''
    };
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'OPEN': return 'Chờ Admin liên hệ';
      case 'IN_PROGRESS': return 'Đang xử lý';
      case 'RESOLVED': return 'Đã liên hệ / Xong';
      case 'CLOSED': return 'Đã đóng';
      default: return status;
    }
  }

  goLogin(): void {
    this.close();
    this.openLoginEvent.emit();
  }

  close(): void {
    this.closeEvent.emit();
  }
}
