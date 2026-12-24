import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse, PageResponse } from '../models/api.model';
import { GameRequest, GameResponse } from '../models/catalog.model';

@Injectable({
  providedIn: 'root'
})
export class GameApiService {
  constructor(private http: HttpClient) {}

  checkHealth(): Observable<ApiResponse<{ status: string }>> {
    return this.http.get<ApiResponse<{ status: string }>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.health}`
    );
  }

  getActiveGames(keyword?: string, page = 0, size = 12): Observable<ApiResponse<PageResponse<GameResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', Math.min(Math.max(1, size), 50).toString());

    if (keyword && keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }

    return this.http.get<ApiResponse<PageResponse<GameResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.games}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể tải danh sách game.')))
    );
  }

  getGameById(id: number): Observable<ApiResponse<GameResponse>> {
    return this.http.get<ApiResponse<GameResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.games}/${id}`
    );
  }

  getGameBySlug(slug: string): Observable<ApiResponse<GameResponse>> {
    return this.http.get<ApiResponse<GameResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.games}/slug/${slug}`
    );
  }

  // ── Admin Game CRUD (/api/admin/games) ─────────────────────────────────────

  getAdminGames(status?: string, keyword?: string, page = 0, size = 50): Observable<ApiResponse<PageResponse<GameResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (status) params = params.set('status', status);
    if (keyword && keyword.trim()) params = params.set('keyword', keyword.trim());

    return this.http.get<ApiResponse<PageResponse<GameResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminGames}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  createGame(req: GameRequest): Observable<ApiResponse<GameResponse>> {
    return this.http.post<ApiResponse<GameResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminGames}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateGame(id: number, req: GameRequest): Observable<ApiResponse<GameResponse>> {
    return this.http.put<ApiResponse<GameResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminGames}/${id}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  deleteGame(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminGames}/${id}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  uploadGameImage(file: File): Observable<ApiResponse<{ url: string }>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ApiResponse<{ url: string }>>(
      `${API_CONFIG.baseUrl}/admin/uploads/image`,
      formData
    ).pipe(
      map(res => {
        if (!res.success || !res.data?.url) {
          throw new Error(res.message || 'Tải ảnh lên thất bại.');
        }
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Lỗi khi tải ảnh lên máy chủ.')))
    );
  }
}
