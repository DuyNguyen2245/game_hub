import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse, PageResponse } from '../models/api.model';
import {
  AddInventoryRequest,
  BulkAddInventoryRequest,
  InventoryResponse,
  ProductRequest,
  ProductResourceFacets,
  ProductResponse,
  ProductSortOption,
  StockResponse,
  UpdateInventoryRequest
} from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductApiService {
  constructor(private http: HttpClient) {}

  getActiveProducts(
    gameId?: number,
    categoryId?: number,
    keyword?: string,
    page = 0,
    size = 12,
    sortBy: ProductSortOption = 'latest',
    resourceTerms?: string,
    minGems?: number
  ): Observable<ApiResponse<PageResponse<ProductResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', Math.min(Math.max(1, size), 50).toString())
      .set('sortBy', sortBy);

    if (gameId) params = params.set('gameId', gameId.toString());
    if (categoryId) params = params.set('categoryId', categoryId.toString());
    if (keyword && keyword.trim()) params = params.set('keyword', keyword.trim());
    if (resourceTerms && resourceTerms.trim()) params = params.set('resourceTerms', resourceTerms.trim());
    if (minGems && minGems > 0) params = params.set('minGems', minGems.toString());

    return this.http.get<ApiResponse<PageResponse<ProductResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.products}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      }),
      catchError(err => throwError(() => new Error(err?.error?.message || err?.message || 'Không thể tải danh sách sản phẩm.')))
    );
  }

  getResourceFacets(gameId?: number): Observable<ApiResponse<ProductResourceFacets>> {
    let params = new HttpParams();
    if (gameId) params = params.set('gameId', gameId.toString());
    return this.http.get<ApiResponse<ProductResourceFacets>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.products}/resource-facets`,
      { params }
    );
  }

  getProductById(id: number): Observable<ApiResponse<ProductResponse>> {
    return this.http.get<ApiResponse<ProductResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.products}/${id}`
    );
  }

  getProductBySlug(slug: string): Observable<ApiResponse<ProductResponse>> {
    return this.http.get<ApiResponse<ProductResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.products}/slug/${slug}`
    );
  }

  getProductStock(productId: number): Observable<ApiResponse<StockResponse>> {
    return this.http.get<ApiResponse<StockResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.products}/${productId}/stock`
    );
  }

  // ── Admin Product & Inventory CRUD (/api/admin/products, /api/admin/inventory) ──

  getAdminProducts(
    gameId?: number,
    categoryId?: number,
    status?: string,
    keyword?: string,
    page = 0,
    size = 50
  ): Observable<ApiResponse<PageResponse<ProductResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (gameId) params = params.set('gameId', gameId.toString());
    if (categoryId) params = params.set('categoryId', categoryId.toString());
    if (status) params = params.set('status', status);
    if (keyword && keyword.trim()) params = params.set('keyword', keyword.trim());

    return this.http.get<ApiResponse<PageResponse<ProductResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminProducts}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  createProduct(req: ProductRequest): Observable<ApiResponse<ProductResponse>> {
    return this.http.post<ApiResponse<ProductResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminProducts}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateProduct(id: number, req: ProductRequest): Observable<ApiResponse<ProductResponse>> {
    return this.http.put<ApiResponse<ProductResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminProducts}/${id}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateProductStatus(id: number, status: 'DRAFT' | 'ACTIVE' | 'HIDDEN'): Observable<ApiResponse<ProductResponse>> {
    return this.http.patch<ApiResponse<ProductResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminProducts}/${id}/status`,
      { status }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  addInventory(req: AddInventoryRequest): Observable<ApiResponse<InventoryResponse>> {
    return this.http.post<ApiResponse<InventoryResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminInventory}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  getInventoryByProduct(productId: number, page = 0, size = 100): Observable<ApiResponse<PageResponse<InventoryResponse>>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<ApiResponse<PageResponse<InventoryResponse>>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminInventory}/${productId}`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  bulkAddInventory(req: BulkAddInventoryRequest): Observable<ApiResponse<InventoryResponse[]>> {
    return this.http.post<ApiResponse<InventoryResponse[]>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminInventory}/bulk`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  updateInventory(inventoryId: number, req: UpdateInventoryRequest): Observable<ApiResponse<InventoryResponse>> {
    return this.http.put<ApiResponse<InventoryResponse>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminInventory}/${inventoryId}`,
      req
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }

  deleteInventory(inventoryId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminInventory}/${inventoryId}`
    ).pipe(
      map(res => {
        if (!res.success) throw new Error(res.message);
        return res;
      })
    );
  }
}
