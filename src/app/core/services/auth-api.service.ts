import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse, PageResponse } from '../models/api.model';
import {
  AdminUserResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse
} from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthApiService {
  private userKey = 'wg_gamehub_current_user';
  private tokenKey = 'wg_gamehub_token';

  private currentUserSubject = new BehaviorSubject<RegisterResponse | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadUserSession();
  }

  private loadUserSession(): void {
    const raw = localStorage.getItem(this.userKey);
    const token = localStorage.getItem(this.tokenKey);
    if (raw && token) {
      try {
        this.currentUserSubject.next(JSON.parse(raw));
      } catch {
        this.logout();
      }
    } else {
      this.currentUserSubject.next(null);
    }
  }

  register(req: RegisterRequest): Observable<ApiResponse<RegisterResponse>> {
    const normalizedEmail = (req.email || '').trim().toLowerCase();
    const normalizedPhone = req.phone && req.phone.trim() ? req.phone.trim() : undefined;

    return this.http.post<ApiResponse<RegisterResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.register}`,
      {
        fullName: req.fullName.trim(),
        email: normalizedEmail,
        password: req.password,
        phone: normalizedPhone
      }
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'Đăng ký thất bại.');
        }
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Đăng ký thất bại.'))
    );
  }

  login(req: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    const normalizedEmail = (req.email || '').trim().toLowerCase();

    return this.http.post<ApiResponse<LoginResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.login}`,
      { email: normalizedEmail, password: req.password }
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'Email hoặc mật khẩu không đúng!');
        }
        localStorage.setItem(this.tokenKey, res.data.accessToken);
        const sessionUser: RegisterResponse = {
          userId: res.data.userId,
          fullName: res.data.fullName,
          email: res.data.email,
          roles: res.data.roles || [],
          status: res.data.status
        };
        this.setCurrentUser(sessionUser);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Đăng nhập không thành công.'))
    );
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  isLoggedIn(): boolean {
    return !!this.getToken() && !!this.currentUserSubject.value;
  }

  setCurrentUser(user: RegisterResponse): void {
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  logout(): void {
    localStorage.removeItem(this.userKey);
    localStorage.removeItem(this.tokenKey);
    this.currentUserSubject.next(null);
  }

  isAdmin(): boolean {
    const user = this.currentUserSubject.value;
    return !!user?.roles?.includes('ADMIN');
  }

  isStaff(): boolean {
    const user = this.currentUserSubject.value;
    return !!(user?.roles?.includes('STAFF') || user?.roles?.includes('ADMIN'));
  }

  // ── Admin User Management (/api/admin/users) ───────────────────────────────

  getAdminUsers(keyword?: string, status?: string, page = 0, size = 50): Observable<ApiResponse<PageResponse<AdminUserResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (keyword && keyword.trim()) params = params.set('keyword', keyword.trim());
    if (status && status.trim()) params = params.set('status', status.trim());

    return this.http.get<ApiResponse<PageResponse<AdminUserResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể tải danh sách người dùng.'))
    );
  }

  updateUserStatus(userId: number, status: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION'): Observable<ApiResponse<AdminUserResponse>> {
    return this.http.patch<ApiResponse<AdminUserResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}/${userId}/status`,
      { status }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể cập nhật trạng thái tài khoản.'))
    );
  }

  updateUserRoles(userId: number, roles: string[]): Observable<ApiResponse<AdminUserResponse>> {
    return this.http.put<ApiResponse<AdminUserResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}/${userId}/roles`,
      { roles }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể cập nhật vai trò người dùng.'))
    );
  }

  private handleHttpError(err: any, fallbackMsg: string): Observable<never> {
    if (err instanceof Error && err.name !== 'HttpErrorResponse') {
      return throwError(() => err);
    }
    if (err?.status === 0) {
      return throwError(() => new Error('Không thể kết nối đến Backend (localhost:8088).'));
    }
    const msg = err?.error?.message || err?.message || fallbackMsg;
    return throwError(() => new Error(msg));
  }
}
