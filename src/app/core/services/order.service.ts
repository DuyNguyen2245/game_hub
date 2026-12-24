import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse, PageResponse } from '../models/api.model';
import { OrderResponse } from '../models/order.model';
import { CartService } from './cart.service';
import { AuthApiService } from './auth-api.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private ordersSubject = new BehaviorSubject<OrderResponse[]>([]);
  public orders$ = this.ordersSubject.asObservable();

  constructor(
    private http: HttpClient,
    private cartService: CartService,
    private authService: AuthApiService,
    private toast: ToastService
  ) {
    this.authService.currentUser$.subscribe(user => {
      if (user && this.authService.getToken()) {
        this.loadMyOrders();
      } else {
        this.ordersSubject.next([]);
      }
    });
  }

  loadMyOrders(page = 0, size = 20): void {
    if (!this.authService.isLoggedIn()) return;

    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    this.http.get<ApiResponse<PageResponse<OrderResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.orders}`,
      { params }
    ).pipe(catchError(() => of(null)))
      .subscribe(res => {
        if (res?.success && res.data?.content) {
          this.ordersSubject.next(res.data.content);
        }
      });
  }

  placeOrder(customerNote?: string): Observable<OrderResponse | null> {
    if (!this.authService.isLoggedIn()) {
      this.toast.error('Vui lòng đăng nhập để đặt hàng.');
      return of(null);
    }

    const couponCode = this.cartService.getCouponCode();

    return this.http.post<ApiResponse<OrderResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.orders}`,
      {
        couponCode,
        customerNote: customerNote?.trim() || null
      }
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          this.toast.error(res.message || 'Đặt hàng thất bại.');
          return null;
        }
        const order = res.data;
        this.ordersSubject.next([order, ...this.ordersSubject.value]);
        this.cartService.clearCart();
        this.toast.success(`Đặt hàng thành công! Mã đơn: ${order.orderCode}`);
        return order;
      }),
      catchError(err => {
        this.toast.error(err?.error?.message || 'Lỗi kết nối khi đặt hàng.');
        return of(null);
      })
    );
  }

  cancelOrder(orderId: number): Observable<OrderResponse | null> {
    return this.http.delete<ApiResponse<OrderResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.orders}/${orderId}/cancel`
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          this.toast.error(res.message || 'Không thể hủy đơn hàng.');
          return null;
        }
        const updated = res.data;
        this.ordersSubject.next(
          this.ordersSubject.value.map(o => (o.orderId === orderId ? updated : o))
        );
        this.toast.info(`Đã hủy đơn hàng ${updated.orderCode}.`);
        return updated;
      }),
      catchError(() => {
        this.toast.error('Không thể hủy đơn hàng.');
        return of(null);
      })
    );
  }

  fetchOrderByCode(orderCode: string): Observable<OrderResponse | null> {
    if (!this.authService.isLoggedIn()) return of(null);

    return this.http.get<ApiResponse<OrderResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.orders}/${encodeURIComponent(orderCode)}`
    ).pipe(
      map(res => {
        if (!res?.success || !res.data) return null;
        const updated = res.data;
        const exists = this.ordersSubject.value.some(o => o.orderId === updated.orderId);
        if (exists) {
          this.ordersSubject.next(
            this.ordersSubject.value.map(o => (o.orderId === updated.orderId ? updated : o))
          );
        } else {
          this.ordersSubject.next([updated, ...this.ordersSubject.value]);
        }
        return updated;
      }),
      catchError(() => of(null))
    );
  }

  // ── Admin Order Management (/api/admin/orders) ─────────────────────────────

  getAdminOrders(status?: string, page = 0, size = 50): Observable<ApiResponse<PageResponse<OrderResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (status && status !== 'ALL') {
      params = params.set('status', status);
    }

    return this.http.get<ApiResponse<PageResponse<OrderResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminOrders}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateOrderStatus(orderId: number, status: string): Observable<ApiResponse<OrderResponse>> {
    return this.http.patch<ApiResponse<OrderResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminOrders}/${orderId}/status`,
      { status }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  sendAdminOrderEmail(orderId: number): Observable<ApiResponse<{ email: string }>> {
    return this.http.post<ApiResponse<{ email: string }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminOrders}/${orderId}/send-email`,
      {}
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  resendMyOrderEmail(orderId: number): Observable<ApiResponse<{ email: string }>> {
    return this.http.post<ApiResponse<{ email: string }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.orders}/${orderId}/resend-email`,
      {}
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }
}
