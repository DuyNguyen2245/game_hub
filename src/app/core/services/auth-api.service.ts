import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse, PageResponse } from '../models/api.model';
import {
  AdminCreateUserRequest,
  AdminUpdateUserRequest,
  AdminUserResponse,
  AdminWalletAdjustRequest,
  AdminWalletTransactionResponse,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  UpdateProfileRequest,
  UserProfileResponse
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

  getCurrentUser(): RegisterResponse | null {
    return this.currentUserSubject.value;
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

  // ── Current User Profile (/api/users/me) ───────────────────────────────────

  getMyProfile(): Observable<ApiResponse<UserProfileResponse>> {
    return this.http.get<ApiResponse<UserProfileResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.profile}`
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'Không thể tải thông tin cá nhân.');
        }
        this.syncSessionFromProfile(res.data);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể tải thông tin cá nhân.'))
    );
  }

  updateMyProfile(req: UpdateProfileRequest): Observable<ApiResponse<UserProfileResponse>> {
    return this.http.put<ApiResponse<UserProfileResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.profile}`,
      {
        fullName: req.fullName.trim(),
        phone: req.phone?.trim() || '',
        avatarUrl: req.avatarUrl?.trim() || ''
      }
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'Cập nhật thông tin thất bại.');
        }
        this.syncSessionFromProfile(res.data);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể cập nhật thông tin cá nhân.'))
    );
  }

  changeMyPassword(req: ChangePasswordRequest): Observable<ApiResponse<void>> {
    return this.http.patch<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.profile}/password`,
      req
    ).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.message || 'Đổi mật khẩu thất bại.');
        }
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể đổi mật khẩu.'))
    );
  }

  private syncSessionFromProfile(profile: UserProfileResponse): void {
    const current = this.currentUserSubject.value;
    if (!current) return;
    this.setCurrentUser({
      ...current,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone || undefined,
      avatarUrl: profile.avatarUrl || undefined,
      roles: profile.roles || current.roles,
      status: profile.userStatus
    });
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

  createAdminUser(req: AdminCreateUserRequest): Observable<ApiResponse<AdminUserResponse>> {
    return this.http.post<ApiResponse<AdminUserResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể tạo tài khoản mới.'))
    );
  }

  updateAdminUser(userId: number, req: AdminUpdateUserRequest): Observable<ApiResponse<AdminUserResponse>> {
    return this.http.put<ApiResponse<AdminUserResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}/${userId}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể cập nhật tài khoản.'))
    );
  }

  deleteAdminUser(userId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}/${userId}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể xóa tài khoản.'))
    );
  }

  adjustAdminUserWallet(userId: number, req: AdminWalletAdjustRequest): Observable<ApiResponse<AdminUserResponse>> {
    return this.http.post<ApiResponse<AdminUserResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}/${userId}/wallet`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể điều chỉnh số dư ví.'))
    );
  }

  getAdminUserWalletTransactions(userId: number, page = 0, size = 15): Observable<ApiResponse<PageResponse<AdminWalletTransactionResponse>>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<ApiResponse<PageResponse<AdminWalletTransactionResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminUsers}/${userId}/wallet/transactions`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => this.handleHttpError(err, 'Không thể tải lịch sử biến động ví.'))
    );
  }

  private handleHttpError(err: any, fallbackMsg: string): Observable<never> {
    if (err instanceof Error && err.name !== 'HttpErrorResponse') {
      return throwError(() => err);
    }
    if (err?.status === 0) {
      return throwError(() => new Error('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.'));
    }
    const msg = err?.error?.message || err?.message || fallbackMsg;
    return throwError(() => new Error(msg));
  }
}
