export interface CartItemResponse {
  cartItemId: number;
  productId: number;
  sku: string;
  productName: string;
  productSlug: string;
  coverUrl?: string;
  price: number;
  salePrice?: number;
  effectivePrice: number;
  quantity: number;
  lineTotal: number;
}

export interface CartResponse {
  cartId: number;
  items: CartItemResponse[];
  totalItems: number;
  grandTotal: number;
}

export interface CouponValidateResponse {
  couponId: number;
  couponCode: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maximumDiscount?: number;
  minimumOrderValue: number;
  discountAmount: number;
  finalTotal: number;
}

export interface CouponResponse {
  couponId: number;
  couponCode: string;
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  minimumOrderValue: number;
  maximumDiscount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  perUserLimit: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  couponStatus: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
  createdAt?: string;
}

export interface CouponRequest {
  couponCode: string;
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  minimumOrderValue?: number;
  maximumDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  couponStatus: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
}

export interface OrderItemResponse {
  orderItemId: number;
  productId: number;
  sku: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  deliveryStatus: 'WAITING' | 'READY' | 'DELIVERED' | 'FAILED';
  deliveredAt?: string;
  deliveredItems?: string[] | null;
}

export interface OrderResponse {
  orderId: number;
  orderCode: string;
  orderStatus: 'PENDING_PAYMENT' | 'PAID' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED' | 'REFUND_PENDING' | 'REFUNDED';
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  customerNote?: string;
  paymentDeadline?: string;
  items: OrderItemResponse[];
  createdAt?: string;
}
