import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../models/api.model';
import { AuthApiService } from './auth-api.service';

export const VIETQR_BANK_INFO = {
  bankId: '970418',
  bankName: 'BIDV (TMCP Đầu tư và Phát triển Việt Nam)',
  accountNo: '4552765771',
  accountName: 'Bui Trong Nghia',
  template: 'compact2'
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

  getBalance(): number {
    return this.balanceSubject.value;
  }

  buildVietQrUrl(amount: number, addInfo: string): string {
    const encodedInfo = encodeURIComponent(addInfo);
    const encodedName = encodeURIComponent(VIETQR_BANK_INFO.accountName);
    return `https://img.vietqr.io/image/${VIETQR_BANK_INFO.bankId}-${VIETQR_BANK_INFO.accountNo}-${VIETQR_BANK_INFO.template}.png?amount=${Math.round(amount)}&addInfo=${encodedInfo}&accountName=${encodedName}`;
  }

  refreshBalance(): void {
    if (!this.authService.isLoggedIn()) return;

    this.http.get<ApiResponse<{ balance: number }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.wallet}`
    ).pipe(
      catchError(() => of(null))
    ).subscribe(res => {
      if (res?.success && res.data && typeof res.data.balance === 'number') {
        this.balanceSubject.next(res.data.balance);
      }
    });
  }

  topupByQr(amount: number, referenceCode: string): Observable<{ success: boolean; balance: number; message: string }> {
    return this.http.post<ApiResponse<{ balance: number }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.walletTopup}`,
      { amount, paymentMethod: 'BANK_TRANSFER', referenceCode }
    ).pipe(
      map(res => {
        if (res?.success && res.data && typeof res.data.balance === 'number') {
          this.balanceSubject.next(res.data.balance);
          return {
            success: true,
            balance: res.data.balance,
            message: res.message || 'Đã ghi nhận yêu cầu nạp tiền. Chờ xác nhận chuyển khoản để cộng số dư!'
          };
        }
        return { success: false, balance: this.balanceSubject.value, message: res?.message || 'Nạp tiền thất bại.' };
      }),
      catchError(err => of({
        success: false,
        balance: this.balanceSubject.value,
        message: err?.error?.message || 'Không thể kết nối máy chủ để nạp ví.'
      }))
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
          if (typeof res.data?.balance === 'number') {
            this.balanceSubject.next(res.data.balance);
          } else {
            this.refreshBalance();
          }
          return { success: true, message: res.message || 'Thanh toán bằng ví thành công!' };
        }
        return { success: false, message: res?.message || 'Thanh toán bằng ví thất bại.' };
      }),
      catchError(err => of({
        success: false,
        message: err?.error?.message || 'Không thể kết nối máy chủ để thanh toán bằng ví.'
      }))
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
      catchError(err => of({
        success: false,
        message: err?.error?.message || 'Không thể kết nối máy chủ để xác nhận thanh toán QR.'
      }))
    );
  }

  syncSePayTransactions(): Observable<{ success: boolean; checked: number; matched: number; message: string }> {
    return this.http.post<ApiResponse<{ checked?: number; matched?: number }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.payments}/sepay/sync`,
      {}
    ).pipe(
      map(res => {
        if (res?.success) {
          this.refreshBalance();
          return {
            success: true,
            checked: res.data?.checked ?? 0,
            matched: res.data?.matched ?? 0,
            message: res.message || 'Đã đồng bộ giao dịch từ SePay.'
          };
        }
        return {
          success: false,
          checked: 0,
          matched: 0,
          message: res?.message || 'Không thể kiểm tra giao dịch từ SePay.'
        };
      }),
      catchError(err => of({
        success: false,
        checked: 0,
        matched: 0,
        message: err?.error?.message || 'Lỗi khi kết nối SePay API.'
      }))
    );
  }
}
