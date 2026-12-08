import { api } from "./api";
import type {
  Address,
  CustomerOrderDetail,
  CustomerPaymentDetail,
  OrderListItem,
  PaymentEvent,
  PaymentMethod,
  PaymentStatus,
} from "../types";

export async function fetchAddresses(): Promise<Address[]> {
  const { data } = await api.get<{ addresses: Address[] }>("/addresses");
  return data.addresses;
}

export async function createAddress(payload: Address): Promise<Address> {
  const { data } = await api.post<{ address: Address }>("/addresses", payload);
  return data.address;
}

export async function deleteAddress(id: number): Promise<void> {
  await api.delete(`/addresses/${id}`);
}

export async function checkoutOrder(payload: {
  addressId?: number;
  shippingAddress?: Omit<Address, "id" | "isDefault">;
  saveAddress?: boolean;
  paymentMethod: PaymentMethod;
  notes?: string;
}): Promise<CustomerOrderDetail> {
  const { data } = await api.post<{ order: CustomerOrderDetail }>("/orders/checkout", payload);
  return data.order;
}

export async function fetchMyOrders(): Promise<OrderListItem[]> {
  const { data } = await api.get<{ orders: OrderListItem[] }>("/orders");
  return data.orders;
}

export async function fetchMyOrderDetail(orderId: number): Promise<CustomerOrderDetail> {
  const { data } = await api.get<{ order: CustomerOrderDetail }>(`/orders/${orderId}`);
  return data.order;
}

export async function fetchOrderPayment(orderId: number): Promise<CustomerPaymentDetail> {
  const { data } = await api.get<{ payment: CustomerPaymentDetail }>(
    `/payments/order/${orderId}`
  );
  return data.payment;
}

export async function fetchOrderPaymentHistory(orderId: number): Promise<{
  paymentId: number;
  status: PaymentStatus;
  history: PaymentEvent[];
}> {
  const { data } = await api.get<{
    paymentId: number;
    status: PaymentStatus;
    history: PaymentEvent[];
  }>(`/payments/order/${orderId}/history`);
  return data;
}

export async function submitPaymentProof(
  orderId: number,
  file: File,
  notes?: string
): Promise<CustomerPaymentDetail> {
  const formData = new FormData();
  formData.append("proof", file);
  if (notes?.trim()) {
    formData.append("notes", notes.trim());
  }
  const { data } = await api.post<{ payment: CustomerPaymentDetail }>(
    `/payments/order/${orderId}/proof`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return data.payment;
}
