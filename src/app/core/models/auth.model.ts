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
  walletBalance?: number;
  createdAt?: string;
}

export interface AdminCreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  userStatus?: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION';
  roles?: string[];
  initialBalance?: number;
}

export interface AdminUpdateUserRequest {
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  newPassword?: string;
  userStatus?: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION';
  roles?: string[];
}

export interface AdminWalletAdjustRequest {
  mode: 'ADD' | 'SUBTRACT' | 'SET';
  amount: number;
  note?: string;
}

export interface AdminWalletTransactionResponse {
  walletTransactionId: number;
  transactionType: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceAfter: number;
  transactionStatus: string;
  description?: string;
  createdAt?: string;
}
