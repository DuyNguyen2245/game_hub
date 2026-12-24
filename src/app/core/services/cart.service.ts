import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../models/api.model';
import { CartItemResponse, CartResponse, CouponValidateResponse } from '../models/order.model';
import { AuthApiService } from './auth-api.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private itemsSubject = new BehaviorSubject<CartItemResponse[]>([]);
  public items$ = this.itemsSubject.asObservable();

  private grandTotalSubject = new BehaviorSubject<number>(0);
  public grandTotal$ = this.grandTotalSubject.asObservable();

  private couponSubject = new BehaviorSubject<CouponValidateResponse | null>(null);
  public coupon$ = this.couponSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthApiService,
    private toast: ToastService
  ) {
    this.authService.currentUser$.subscribe(user => {
      if (user && this.authService.getToken()) {
        this.refreshCart();
      } else {
        this.itemsSubject.next([]);
        this.grandTotalSubject.next(0);
        this.couponSubject.next(null);
      }
    });
  }

  refreshCart(): void {
    if (!this.authService.isLoggedIn()) return;

    this.http.get<ApiResponse<CartResponse>>(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.cart}`)
      .pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.success && res.data) {
          this.itemsSubject.next(res.data.items || []);
          this.grandTotalSubject.next(res.data.grandTotal || 0);
        }
      });
  }

  addToCart(productId: number, productName: string, quantity = 1): void {
    if (!this.authService.isLoggedIn()) {
      this.toast.error('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
      return;
    }

    this.http.post<ApiResponse<CartResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.cart}/items`,
      { productId, quantity }
    ).pipe(
      catchError(err => {
        this.toast.error(err?.error?.message || 'Không thể thêm vào giỏ hàng.');
        return of(null);
      })
    ).subscribe(res => {
      if (!res) return;
      if (res.success && res.data) {
        this.itemsSubject.next(res.data.items || []);
        this.grandTotalSubject.next(res.data.grandTotal || 0);
        this.revalidateActiveCouponSilently();
        this.toast.success(`Đã thêm "${productName.slice(0, 30)}" vào giỏ!`);
      } else {
        this.toast.error(res.message || 'Không thể thêm sản phẩm vào giỏ.');
      }
    });
  }

  updateQuantity(cartItemId: number, quantity: number): void {
    if (!this.authService.isLoggedIn()) return;

    this.http.put<ApiResponse<CartResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.cart}/items/${cartItemId}`,
      { quantity }
    ).pipe(
      catchError(() => of(null))
    ).subscribe(res => {
      if (res?.success && res.data) {
        this.itemsSubject.next(res.data.items || []);
        this.grandTotalSubject.next(res.data.grandTotal || 0);
        this.revalidateActiveCouponSilently();
      } else if (res && !res.success) {
        this.toast.error(res.message);
      }
    });
  }

  removeItem(cartItemId: number): void {
    if (!this.authService.isLoggedIn()) return;

    this.http.delete<ApiResponse<CartResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.cart}/items/${cartItemId}`
    ).pipe(
      catchError(() => of(null))
    ).subscribe(res => {
      if (res?.success && res.data) {
        this.itemsSubject.next(res.data.items || []);
        this.grandTotalSubject.next(res.data.grandTotal || 0);
        this.revalidateActiveCouponSilently();
        this.toast.info('Đã xóa sản phẩm khỏi giỏ hàng.');
      }
    });
  }

  clearCart(): void {
    this.itemsSubject.next([]);
    this.grandTotalSubject.next(0);
    this.couponSubject.next(null);

    if (this.authService.isLoggedIn()) {
      this.http.delete(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.cart}`)
        .pipe(catchError(() => of(null)))
        .subscribe();
    }
  }

  getItemCount(): number {
    return this.itemsSubject.value.reduce((sum, i) => sum + i.quantity, 0);
  }

  getSubtotal(): number {
    return this.grandTotalSubject.value || this.itemsSubject.value.reduce((sum, item) => sum + item.lineTotal, 0);
  }

  getDiscountAmount(): number {
    return this.couponSubject.value?.discountAmount || 0;
  }

  getTotalAmount(): number {
    return Math.max(0, this.getSubtotal() - this.getDiscountAmount());
  }

  getCouponCode(): string | null {
    return this.couponSubject.value?.couponCode || null;
  }

  applyCoupon(code: string): void {
    const clean = code.trim().toUpperCase();
    if (!clean) return;

    if (!this.authService.isLoggedIn()) {
      this.toast.error('Vui lòng đăng nhập để áp dụng mã giảm giá.');
      return;
    }

    this.http.post<ApiResponse<CouponValidateResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.couponsValidate}`,
      { couponCode: clean, orderTotal: this.getSubtotal() }
    ).pipe(
      catchError(err => {
        this.toast.error(err?.error?.message || 'Không thể kiểm tra mã giảm giá.');
        return of(null);
      })
    ).subscribe(res => {
      if (!res) return;
      if (res.success && res.data) {
        this.couponSubject.next(res.data);
        this.toast.success(`Áp dụng mã ${res.data.couponCode} thành công (-${res.data.discountAmount.toLocaleString()}đ)!`);
      } else {
        this.couponSubject.next(null);
        this.toast.error(res.message || 'Mã giảm giá không hợp lệ.');
      }
    });
  }

  removeCoupon(): void {
    this.couponSubject.next(null);
    this.toast.info('Đã hủy áp dụng mã giảm giá.');
  }

  private revalidateActiveCouponSilently(): void {
    const active = this.couponSubject.value;
    if (!active) return;
    const subtotal = this.getSubtotal();
    if (subtotal <= 0) {
      this.couponSubject.next(null);
      return;
    }
    this.http.post<ApiResponse<CouponValidateResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.couponsValidate}`,
      { couponCode: active.couponCode, orderTotal: subtotal }
    ).pipe(catchError(() => of(null))).subscribe(res => {
      if (res?.success && res.data) {
        this.couponSubject.next(res.data);
      } else {
        this.couponSubject.next(null);
      }
    });
  }
}
