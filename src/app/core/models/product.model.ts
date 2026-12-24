export interface ProductGameSummary {
  id: number;
  name: string;
  slug: string;
  publisher?: string;
  description?: string;
  coverUrl?: string;
}

export interface ProductCategorySummary {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export interface ProductResourceItem {
  id?: number;
  key: string;
  label: string;
  value: string;
  numericValue?: number | null;
  sortOrder?: number;
}

export interface ProductImageItem {
  id?: number;
  imageUrl: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductResponse {
  id: number;
  sku: string;
  name: string;
  slug: string;
  type: 'ACCOUNT' | 'GAME_KEY' | 'ITEM_CODE';
  platform?: string;
  region?: string;
  serverName?: string;
  description?: string;
  attributes?: Record<string, unknown>;
  price: number;
  salePrice?: number;
  status: 'DRAFT' | 'ACTIVE' | 'HIDDEN';
  game: ProductGameSummary;
  category: ProductCategorySummary;
  resources?: ProductResourceItem[];
  images?: ProductImageItem[];
  averageRating?: number | null;
  reviewCount?: number;
  favoriteCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductRequest {
  gameId: number;
  categoryId: number;
  sku: string;
  productName: string;
  slug: string;
  productType: 'ACCOUNT' | 'GAME_KEY' | 'ITEM_CODE';
  platform?: string;
  region?: string;
  serverName?: string;
  description?: string;
  price: number;
  salePrice?: number;
  productStatus: 'DRAFT' | 'ACTIVE' | 'HIDDEN';
}

export interface StockResponse {
  productId: number;
  availableStock: number;
  reservedStock: number;
  soldStock: number;
}

export interface AddInventoryRequest {
  productId: number;
  inventoryCode?: string;
  secretPayload: string;
  displayNote?: string;
}

export interface InventoryResponse {
  inventoryId: number;
  productId: number;
  productName: string;
  inventoryCode?: string;
  displayNote?: string;
  inventoryStatus: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'DISABLED';
  createdAt?: string;
}

export type ProductSortOption = 'latest' | 'price-asc' | 'price-desc' | 'name';
