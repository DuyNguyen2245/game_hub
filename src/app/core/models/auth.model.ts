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
  avatarUrl?: string;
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

export interface UserProfileResponse {
  userId: number;
  fullName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  userStatus: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION';
  roles: string[];
  createdAt?: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone?: string;
  avatarUrl?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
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
