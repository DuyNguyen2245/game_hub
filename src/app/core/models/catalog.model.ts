export interface GameResponse {
  id: number;
  name: string;
  slug: string;
  publisher?: string;
  description?: string;
  coverUrl?: string;
  status: 'ACTIVE' | 'HIDDEN';
  createdAt?: string;
}

export interface GameRequest {
  gameName: string;
  slug: string;
  publisher?: string;
  description?: string;
  coverUrl?: string;
  gameStatus: 'ACTIVE' | 'HIDDEN';
}

export interface CategoryResponse {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export interface CategoryRequest {
  categoryName: string;
  slug: string;
  description?: string;
  categoryStatus: 'ACTIVE' | 'HIDDEN';
}
