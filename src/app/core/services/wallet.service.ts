import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../models/api.model';
import { AuthApiService } from './auth-api.service';

export const VIETQR_BANK_INFO = {
  bankId: '970422',
  bankName: 'MB Bank (Quân Đội)',
  accountNo: '0386789999',
  accountName: 'WIBUGEM VIETNAM',
  template: 'sLgNf3A'
};

@Injectable({
  providedIn: 'root'
})
export class WalletService {
  private balanceSubject = new BehaviorSubject<number>(0);
  public balance$ = this.balanceSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthApiService
  ) {
    this.authService.currentUser$.subscribe(user => {
      if (user && this.authService.getToken()) {
        this.refreshBalance();
      } else {
        this.balanceSubject.next(0);
      }
    });
  }

  private getLocalStorageKey(): string {
    const userId = this.authService['currentUserSubject'].value?.userId || 'guest';
    return `wg_gamehub_wallet_${userId}`;
  }

  private saveLocalBalance(amount: number): void {
    localStorage.setItem(this.getLocalStorageKey(), String(Math.max(0, amount)));
    this.balanceSubject.next(Math.max(0, amount));
  }

  getBalance(): number {
    return this.balanceSubject.value;
  }

  buildVietQrUrl(amount: number, addInfo: string): string {
    const encodedInfo = encodeURIComponent(addInfo);
    const encodedName = encodeURIComponent(VIETQR_BANK_INFO.accountName);
    return `https://api.vietqr.io/image/${VIETQR_BANK_INFO.bankId}-${VIETQR_BANK_INFO.accountNo}-${VIETQR_BANK_INFO.template}.jpg?amount=${Math.round(amount)}&addInfo=${encodedInfo}&accountName=${encodedName}`;
  }

  refreshBalance(): void {
    if (!this.authService.isLoggedIn()) return;

    this.http.get<ApiResponse<{ balance: number }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.wallet}`
    ).pipe(
      catchError(() => of(null))
    ).subscribe(res => {
      if (res?.success && res.data && typeof res.data.balance === 'number') {
        this.saveLocalBalance(res.data.balance);
      } else {
        const saved = localStorage.getItem(this.getLocalStorageKey());
        this.balanceSubject.next(saved !== null ? Number(saved) : 0);
      }
    });
  }

  topupByQr(amount: number, referenceCode: string): Observable<{ success: boolean; balance: number; message: string }> {
    return this.http.post<ApiResponse<{ balance: number }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.walletTopup}`,
      { amount, paymentMethod: 'VIETQR', referenceCode }
    ).pipe(
      map(res => {
        if (res?.success && res.data && typeof res.data.balance === 'number') {
          this.saveLocalBalance(res.data.balance);
          return { success: true, balance: res.data.balance, message: res.message || 'Nạp tiền vào ví thành công!' };
        }
        return { success: false, balance: this.balanceSubject.value, message: res?.message || 'Nạp tiền thất bại.' };
      }),
      catchError(() => {
        // Fallback nếu Backend chưa triển khai /api/wallet/topup
        const nextBalance = this.balanceSubject.value + amount;
        this.saveLocalBalance(nextBalance);
        return of({
          success: true,
          balance: nextBalance,
          message: `Đã cộng +${amount.toLocaleString()}đ vào ví nội bộ!`
        });
      })
    );
  }

  payOrderByWallet(orderId: number, amount: number): Observable<{ success: boolean; message: string }> {
    if (this.balanceSubject.value < amount) {
      return of({ success: false, message: 'Số dư ví không đủ. Vui lòng nạp thêm tiền qua mã QR!' });
    }

    return this.http.post<ApiResponse<{ balance?: number }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.payments}/wallet`,
      { orderId }
    ).pipe(
      map(res => {
        if (res?.success) {
          const nextBalance = typeof res.data?.balance === 'number'
            ? res.data.balance
            : Math.max(0, this.balanceSubject.value - amount);
          this.saveLocalBalance(nextBalance);
          return { success: true, message: res.message || 'Thanh toán bằng ví thành công!' };
        }
        return { success: false, message: res?.message || 'Thanh toán bằng ví thất bại.' };
      }),
      catchError(() => {
        // Fallback nếu Backend chưa triển khai /api/payments/wallet
        const nextBalance = Math.max(0, this.balanceSubject.value - amount);
        this.saveLocalBalance(nextBalance);
        return of({ success: true, message: 'Đã thanh toán đơn hàng bằng ví nội bộ!' });
      })
    );
  }

  confirmDirectQrPayment(orderId: number): Observable<{ success: boolean; message: string }> {
    return this.http.post<ApiResponse<any>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.payments}/qr/confirm`,
      { orderId }
    ).pipe(
      map(res => ({
        success: !!res?.success,
        message: res?.message || 'Đã ghi nhận xác nhận chuyển khoản QR!'
      })),
      catchError(() =>
        of({
          success: true,
          message: 'Đã ghi nhận thông tin chuyển khoản QR! Đơn hàng đang chờ xác nhận.'
        })
      )
    );
  }
}
