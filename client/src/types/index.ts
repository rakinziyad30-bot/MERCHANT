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

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
}

export interface Store {
  id: number;
  ownerId: number;
  ownerName?: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  isActive: boolean;
  productCount?: number;
  orderCount?: number;
  totalRevenue?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: number;
  storeId: number;
  categoryId: number | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  status: ProductStatus;
  imageUrl: string | null;
  galleryUrls: string[];
  isFeatured: boolean;
  store: {
    id: number;
    name: string;
    slug: string;
    logoUrl: string | null;
  };
  category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  status: ProductStatus;
  imageUrl: string | null;
  lineTotal: number;
  isAvailable: boolean;
}

export interface CartStoreGroup {
  store: {
    id: number;
    name: string;
    slug: string;
    logoUrl: string | null;
    isActive: boolean;
  };
  items: CartItem[];
  subtotal: number;
  shippingEstimate: number;
  groupTotal: number;
}

export interface CartData {
  storeGroups: CartStoreGroup[];
  totalItems: number;
  storeCount: number;
  grandSubtotal: number;
  totalShipping: number;
  grandTotal: number;
  freeShippingThreshold: number;
}

export interface Address {
  id?: number;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export interface OrderListItem {
  id: number;
  orderNumber: string;
  subtotalAmount: number;
  shippingAmount: number;
  totalAmount: number;
  status: ParentOrderStatus;
  paymentId: number | null;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  paymentExpiresAt: string | null;
  paymentSubmittedAt: string | null;
  paymentVerifiedAt: string | null;
  paymentRejectionReason: string | null;
  storeCount: number;
  itemCount: number;
  createdAt: string;
}

export interface OrderLineItem {
  id: number;
  productId: number;
  productName: string;
  productImageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface CustomerOrderDetail {
  id: number;
  orderNumber: string;
  subtotalAmount: number;
  shippingAmount: number;
  totalAmount: number;
  status: ParentOrderStatus;
  notes: string | null;
  shippingAddress: Address;
  payment: {
    id: number | null;
    method: PaymentMethod | null;
    status: PaymentStatus;
    paymentReference: string | null;
    expiresAt: string | null;
    submittedAt: string | null;
    verifiedAt: string | null;
    rejectionReason: string | null;
    isSimulated: boolean;
    paidAt: string | null;
  };
  storeOrders: Array<{
    id: number;
    subOrderNumber: string;
    status: StoreOrderStatus;
    paymentVerificationStatus: VerificationStatus;
    subtotalAmount: number;
    shippingAmount: number;
    totalAmount: number;
    store: {
      id: number;
      name: string;
      slug: string;
      logoUrl: string | null;
    };
    items: OrderLineItem[];
    createdAt: string;
  }>;
  createdAt: string;
}

export interface PaymentInstructions {
  methodLabel: string;
  accountTitle: string;
  accountNumber: string;
  bankOrProvider: string;
  memoCode: string;
  steps: string[];
}

export interface PaymentProof {
  id: number;
  paymentId: number;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  notes: string | null;
  uploadedAt: string;
  verificationStatus: "VERIFYING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  verifiedAt: string | null;
  fileUrl: string;
}

export interface PaymentEvent {
  id: number;
  paymentId: number;
  storeId: number | null;
  storeName: string | null;
  actorName: string | null;
  eventType: string;
  status: string;
  title: string;
  description: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface CustomerPaymentDetail {
  id: number;
  orderId: number;
  orderNumber: string;
  orderStatus: ParentOrderStatus;
  paymentReference: string;
  paymentMethod: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  expiresAt: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  instructions: PaymentInstructions;
  storeAllocations: Array<{
    id: number;
    storeOrderId: number;
    subOrderNumber: string;
    storeId: number;
    storeName: string;
    storeSlug: string;
    allocatedAmount: number;
    verificationStatus: VerificationStatus;
    fulfillmentStatus: StoreOrderStatus;
    rejectionReason: string | null;
    verifiedAt: string | null;
  }>;
  proofs: PaymentProof[];
  history: PaymentEvent[];
}

export interface OwnerDashboardMetrics {
  totalStores: number;
  totalProducts: number;
  totalOrders: number;
  totalSales: number;
}

export interface OwnerOrderSummary {
  id: number;
  subOrderNumber: string;
  orderId: number;
  orderNumber: string;
  storeId: number;
  storeName: string;
  storeSlug: string;
  customerName: string;
  customerEmail: string;
  itemCount: number;
  subtotalAmount: number;
  shippingAmount: number;
  totalAmount: number;
  status: StoreOrderStatus;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  verificationId: number | null;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export interface OwnerOrderDetail {
  id: number;
  subOrderNumber: string;
  orderId: number;
  orderNumber: string;
  status: StoreOrderStatus;
  subtotalAmount: number;
  shippingAmount: number;
  totalAmount: number;
  notes: string | null;
  store: {
    id: number;
    name: string;
    slug: string;
  };
  customer: {
    id: number;
    fullName: string;
    email: string;
  };
  shippingAddress: Address;
  payment: {
    method: PaymentMethod | null;
    status: PaymentStatus;
    paymentReference: string | null;
    verificationId: number | null;
    verificationStatus: VerificationStatus;
    verifiedAt: string | null;
    isSimulated: boolean;
  };
  items: OrderLineItem[];
  createdAt: string;
}

export interface OwnerPaymentMetrics {
  pendingCount: number;
  verifyingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalVerifiedAmount: number;
}

export interface OwnerPaymentVerificationSummary {
  id: number;
  paymentId: number;
  storeOrderId: number;
  storeId: number;
  storeName: string;
  orderId: number;
  orderNumber: string;
  subOrderNumber: string;
  customerName: string;
  customerEmail: string;
  allocatedAmount: number;
  parentTotalAmount: number;
  isMultiStore: boolean;
  storeAllocationCount: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  parentPaymentStatus: PaymentStatus;
  verificationStatus: VerificationStatus;
  fulfillmentStatus: StoreOrderStatus;
  rejectionReason: string | null;
  proofCount: number;
  submittedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface OwnerPaymentVerificationDetail {
  id: number;
  paymentId: number;
  storeOrderId: number;
  orderId: number;
  orderNumber: string;
  subOrderNumber: string;
  fulfillmentStatus: StoreOrderStatus;
  store: {
    id: number;
    name: string;
    slug: string;
  };
  customer: {
    id: number;
    fullName: string;
    email: string;
  };
  allocatedAmount: number;
  storeSubtotal: number;
  storeShipping: number;
  parentTotalAmount: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  parentPaymentStatus: PaymentStatus;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  verifiedByName: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  orderCreatedAt: string;
  items: Array<{
    id: number;
    productName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  proofs: PaymentProof[];
  allStoreAllocations: Array<{
    id: number;
    storeId: number;
    storeName: string;
    allocatedAmount: number;
    verificationStatus: VerificationStatus;
  }>;
  history: PaymentEvent[];
}
