export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface RegisterResponse {
  userId: number;
  fullName: string;
  email: string;
  phone?: string;
  roles: string[];
  status: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  userId: number;
  fullName: string;
  email: string;
  roles: string[];
  status: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION';
  accessToken: string;
  tokenType: string;
}

export interface AdminUserResponse {
  userId: number;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  userStatus: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION';
  roles: string[];
  createdAt?: string;
}
