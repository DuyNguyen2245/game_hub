import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse, PageResponse } from '../models/api.model';

export interface TicketMessageResponse {
  messageId: number;
  senderUserId: number;
  messageContent: string;
  isInternal: boolean;
  createdAt?: string;
}

export interface TicketResponse {
  ticketId: number;
  ticketCode: string;
  subject: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH';
  ticketStatus: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  orderId?: number | null;
  userId: number;
  userFullName?: string;
  userEmail: string;
  userPhone?: string;
  assignedStaffId?: number | null;
  createdAt?: string;
  updatedAt?: string;
  messages?: TicketMessageResponse[] | null;
}

export interface CreateTicketRequest {
  subject: string;
  message: string;
  orderId?: number | null;
  priority?: 'LOW' | 'NORMAL' | 'HIGH';
}

@Injectable({
  providedIn: 'root'
})
export class TicketApiService {
  constructor(private http: HttpClient) {}

  createTicket(req: CreateTicketRequest): Observable<ApiResponse<TicketResponse>> {
    return this.http.post<ApiResponse<TicketResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.tickets}`,
      req
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'Không thể gửi yêu cầu hỗ trợ.');
        }
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Lỗi khi gửi yêu cầu hỗ trợ.')))
    );
  }

  getMyTickets(page = 0, size = 20): Observable<ApiResponse<PageResponse<TicketResponse>>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<ApiResponse<PageResponse<TicketResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.tickets}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể tải danh sách phiếu hỗ trợ.')))
    );
  }

  getAdminTickets(status?: string, page = 0, size = 50): Observable<ApiResponse<PageResponse<TicketResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (status && status !== 'ALL') {
      params = params.set('status', status);
    }
    return this.http.get<ApiResponse<PageResponse<TicketResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminTickets}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể tải danh sách phiếu hỗ trợ.')))
    );
  }

  updateAdminTicketStatus(
    ticketId: number,
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ): Observable<ApiResponse<TicketResponse>> {
    return this.http.patch<ApiResponse<TicketResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminTickets}/${ticketId}/status`,
      { status }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể cập nhật trạng thái phiếu.')))
    );
  }

  replyAdminTicket(ticketId: number, message: string, isInternal = false): Observable<ApiResponse<TicketResponse>> {
    return this.http.post<ApiResponse<TicketResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminTickets}/${ticketId}/reply`,
      { message, isInternal }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể lưu ghi chú phản hồi.')))
    );
  }
}
