import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../models/api.model';
import { CustomVisualAsset, registerCustomVisualAssets } from '../utils/gacha-visual-catalog.util';

export interface UpsertVisualAssetRequest {
  gameSlug: string;
  assetKind: 'CHARACTER' | 'WEAPON';
  itemName: string;
  imageUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class VisualAssetApiService {
  private loaded = false;

  constructor(private http: HttpClient) {}

  loadAllCustomAssets(force = false): Observable<CustomVisualAsset[]> {
    if (this.loaded && !force) {
      return of([]);
    }
    return this.http
      .get<ApiResponse<CustomVisualAsset[]>>(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.visualAssets}`)
      .pipe(
        map(res => res?.data || []),
        tap(list => {
          this.loaded = true;
          registerCustomVisualAssets(list);
        }),
        catchError(() => of([]))
      );
  }

  getByGame(gameSlug: string): Observable<CustomVisualAsset[]> {
    const params = new HttpParams().set('gameSlug', gameSlug);
    return this.http
      .get<ApiResponse<CustomVisualAsset[]>>(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.visualAssets}`, { params })
      .pipe(
        map(res => res?.data || []),
        tap(list => registerCustomVisualAssets(list)),
        catchError(() => of([]))
      );
  }

  upsertAsset(req: UpsertVisualAssetRequest): Observable<ApiResponse<CustomVisualAsset>> {
    return this.http
      .post<ApiResponse<CustomVisualAsset>>(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminVisualAssets}`, req)
      .pipe(
        tap(res => {
          if (res?.data) {
            registerCustomVisualAssets([res.data]);
          }
        })
      );
  }

  deleteAsset(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adminVisualAssets}/${id}`
    );
  }
}
