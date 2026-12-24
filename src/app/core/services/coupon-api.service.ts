import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../models/api.model';
import { CouponRequest, CouponResponse } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class CouponApiService {
  constructor(private http: HttpClient) {}

  getActiveCoupons(): Observable<ApiResponse<CouponResponse[]>> {
    return this.http.get<ApiResponse<CouponResponse[]>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.couponsActive}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể tải danh sách mã giảm giá.')))
    );
  }

  getAdminCoupons(): Observable<ApiResponse<CouponResponse[]>> {
    return this.http.get<ApiResponse<CouponResponse[]>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCoupons}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  createCoupon(req: CouponRequest): Observable<ApiResponse<CouponResponse>> {
    return this.http.post<ApiResponse<CouponResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCoupons}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateCoupon(id: number, req: CouponRequest): Observable<ApiResponse<CouponResponse>> {
    return this.http.put<ApiResponse<CouponResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCoupons}/${id}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateCouponStatus(id: number, status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED'): Observable<ApiResponse<CouponResponse>> {
    return this.http.patch<ApiResponse<CouponResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCoupons}/${id}/status`,
      { status }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  deleteCoupon(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCoupons}/${id}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }
}
