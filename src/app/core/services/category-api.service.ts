import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../models/api.model';
import { CategoryRequest, CategoryResponse } from '../models/catalog.model';

@Injectable({
  providedIn: 'root'
})
export class CategoryApiService {
  constructor(private http: HttpClient) {}

  getActiveCategories(): Observable<ApiResponse<CategoryResponse[]>> {
    return this.http.get<ApiResponse<CategoryResponse[]>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.categories}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể tải danh mục.')))
    );
  }

  // ── Admin Category CRUD (/api/admin/categories) ────────────────────────────

  getAdminCategories(): Observable<ApiResponse<CategoryResponse[]>> {
    return this.http.get<ApiResponse<CategoryResponse[]>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCategories}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  createCategory(req: CategoryRequest): Observable<ApiResponse<CategoryResponse>> {
    return this.http.post<ApiResponse<CategoryResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCategories}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateCategory(id: number, req: CategoryRequest): Observable<ApiResponse<CategoryResponse>> {
    return this.http.put<ApiResponse<CategoryResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCategories}/${id}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  deleteCategory(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminCategories}/${id}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }
}
