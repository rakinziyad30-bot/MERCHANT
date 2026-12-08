export type UserRole = "OWNER" | "CUSTOMER";

export type ProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";

export type StoreOrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type ParentOrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "PARTIALLY_SHIPPED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus =
  | "PENDING"
  | "VERIFYING"
  | "PAID"
  | "REJECTED"
  | "EXPIRED"
  | "REFUNDED";

export type VerificationStatus =
  | "PENDING"
  | "VERIFYING"
  | "APPROVED"
  | "REJECTED";

export type PaymentMethod =
  | "BANK_TRANSFER"
  | "EWALLET_MANUAL"
  | "VIRTUAL_ACCOUNT"
  | "CARD_SIMULATED"
  | "BANK_TRANSFER_SIMULATED"
  | "EWALLET_SIMULATED";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
}

export interface ShippingAddressInput {
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  province: string;
  postalCode: string;
  country: string;
}
