import { api } from "./api";
import type {
  OwnerDashboardMetrics,
  OwnerOrderDetail,
  OwnerOrderSummary,
  OwnerPaymentMetrics,
  OwnerPaymentVerificationDetail,
  OwnerPaymentVerificationSummary,
  Product,
  ProductStatus,
  Store,
  StoreOrderStatus,
} from "../types";

export async function fetchOwnerDashboard(): Promise<{
  metrics: OwnerDashboardMetrics;
  stores: Store[];
  recentOrders: OwnerOrderSummary[];
}> {
  const { data } = await api.get("/owner/dashboard");
  return data;
}

export async function fetchOwnerStores(): Promise<Store[]> {
  const { data } = await api.get<{ stores: Store[] }>("/owner/stores");
  return data.stores;
}

export async function createOwnerStore(payload: {
  name: string;
  slug?: string;
  description?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  isActive?: boolean;
}): Promise<Store> {
  const { data } = await api.post<{ store: Store }>("/owner/stores", payload);
  return data.store;
}

export async function updateOwnerStore(
  storeId: number,
  payload: {
    name?: string;
    slug?: string;
    description?: string | null;
    logoUrl?: string | null;
    bannerUrl?: string | null;
    isActive?: boolean;
  }
): Promise<Store> {
  const { data } = await api.put<{ store: Store }>(`/owner/stores/${storeId}`, payload);
  return data.store;
}

export async function deleteOwnerStore(storeId: number): Promise<void> {
  await api.delete(`/owner/stores/${storeId}`);
}

export async function fetchOwnerProducts(params?: {
  storeId?: number;
  status?: string;
  search?: string;
}): Promise<Product[]> {
  const { data } = await api.get<{ products: Product[] }>("/owner/products", { params });
  return data.products;
}

export async function createOwnerProduct(payload: {
  storeId: number;
  categoryId?: number | null;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  status: ProductStatus;
  imageUrl?: string | null;
  galleryUrls?: string[];
  isFeatured?: boolean;
}): Promise<Product> {
  const { data } = await api.post<{ product: Product }>("/owner/products", payload);
  return data.product;
}

export async function updateOwnerProduct(
  productId: number,
  payload: {
    storeId?: number;
    categoryId?: number | null;
    name?: string;
    description?: string | null;
    price?: number;
    stock?: number;
    status?: ProductStatus;
    imageUrl?: string | null;
    galleryUrls?: string[];
    isFeatured?: boolean;
  }
): Promise<Product> {
  const { data } = await api.put<{ product: Product }>(`/owner/products/${productId}`, payload);
  return data.product;
}

export async function deleteOwnerProduct(productId: number): Promise<void> {
  await api.delete(`/owner/products/${productId}`);
}

export async function fetchOwnerOrders(params?: {
  storeId?: number;
  status?: string;
  search?: string;
}): Promise<OwnerOrderSummary[]> {
  const { data } = await api.get<{ orders: OwnerOrderSummary[] }>("/owner/orders", { params });
  return data.orders;
}

export async function fetchOwnerOrderDetail(storeOrderId: number): Promise<OwnerOrderDetail> {
  const { data } = await api.get<{ order: OwnerOrderDetail }>(`/owner/orders/${storeOrderId}`);
  return data.order;
}

export async function updateOwnerOrderStatus(
  storeOrderId: number,
  status: StoreOrderStatus
): Promise<OwnerOrderDetail> {
  const { data } = await api.patch<{ order: OwnerOrderDetail }>(
    `/owner/orders/${storeOrderId}/status`,
    { status }
  );
  return data.order;
}

export async function uploadOwnerImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);
  const { data } = await api.post<{ url: string }>("/uploads/image", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.url;
}

export async function fetchOwnerPayments(params?: {
  status?: string;
  storeId?: number;
  search?: string;
}): Promise<{
  metrics: OwnerPaymentMetrics;
  verifications: OwnerPaymentVerificationSummary[];
}> {
  const { data } = await api.get("/owner/payments", { params });
  return data;
}

export async function fetchOwnerPaymentDetail(
  verificationId: number
): Promise<OwnerPaymentVerificationDetail> {
  const { data } = await api.get<{ verification: OwnerPaymentVerificationDetail }>(
    `/owner/payments/${verificationId}`
  );
  return data.verification;
}

export async function approveOwnerPayment(
  verificationId: number
): Promise<OwnerPaymentVerificationDetail> {
  const { data } = await api.post<{ verification: OwnerPaymentVerificationDetail }>(
    `/owner/payments/${verificationId}/approve`
  );
  return data.verification;
}

export async function rejectOwnerPayment(
  verificationId: number,
  rejectionReason: string
): Promise<OwnerPaymentVerificationDetail> {
  const { data } = await api.post<{ verification: OwnerPaymentVerificationDetail }>(
    `/owner/payments/${verificationId}/reject`,
    { rejectionReason }
  );
  return data.verification;
}
