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

export interface ProductResourceFacets {
  characters: string[];
  weapons: string[];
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
  resources?: ProductResourceItem[];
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
  accountUsername?: string;
  accountPassword?: string;
  accountEmail?: string;
  accountEmailPassword?: string;
  secretPayload?: string;
  displayNote?: string;
}

export interface InventoryResponse {
  inventoryId: number;
  productId: number;
  productName: string;
  inventoryCode?: string;
  accountUsername?: string | null;
  accountPassword?: string | null;
  accountEmail?: string | null;
  accountEmailPassword?: string | null;
  secretPayload?: string;
  displayNote?: string;
  inventoryStatus: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'DISABLED';
  orderItemId?: number | null;
  soldAt?: string | null;
  createdAt?: string;
}

export interface UpdateInventoryRequest {
  inventoryCode?: string;
  accountUsername?: string;
  accountPassword?: string;
  accountEmail?: string;
  accountEmailPassword?: string;
  secretPayload?: string;
  displayNote?: string;
  inventoryStatus?: 'AVAILABLE' | 'DISABLED';
}

export interface BulkAddInventoryRequest {
  productId: number;
  secretPayloads: string[];
  displayNote?: string;
}

export type ProductSortOption =
  | 'latest'
  | 'price-asc'
  | 'price-desc'
  | 'name'
  | 'gems-desc'
  | 'pulls-desc'
  | 'chars-desc'
  | 'weapons-desc'
  | 'map-desc'
  | 'level-desc';
