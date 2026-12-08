import { Eye, Loader2, Search, ShoppingCart, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { StatusBadge } from "../../components/StatusBadge";
import { useToast } from "../../hooks/useToast";
import { getApiErrorMessage } from "../../services/api";
import {
  fetchOwnerOrderDetail,
  fetchOwnerOrders,
  fetchOwnerStores,
  updateOwnerOrderStatus,
} from "../../services/ownerApi";
import type {
  OwnerOrderDetail,
  OwnerOrderSummary,
  Store,
  StoreOrderStatus,
} from "../../types";
import {
  formatCurrency,
  formatDateTime,
  paymentMethodLabel,
  resolveMediaUrl,
} from "../../utils/format";

const ORDER_STATUS_OPTIONS: StoreOrderStatus[] = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export function OwnerOrdersPage() {
  const { showToast } = useToast();
  const [stores, setStores] = useState<Store[]>([]);
  const [orders, setOrders] = useState<OwnerOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterStoreId, setFilterStoreId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const [selectedOrder, setSelectedOrder] = useState<OwnerOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  async function loadInitial() {
    setLoading(true);
    try {
      const [st, ord] = await Promise.all([fetchOwnerStores(), fetchOwnerOrders()]);
      setStores(st);
      setOrders(ord);
    } catch (err) {
      showToast("Failed to load orders", "error", getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  async function refreshOrders() {
    try {
      const ord = await fetchOwnerOrders({
        storeId: filterStoreId ? Number(filterStoreId) : undefined,
        status: filterStatus || undefined,
        search: search.trim() || undefined,
      });
      setOrders(ord);
    } catch (err) {
      showToast("Failed to filter orders", "error", getApiErrorMessage(err));
    }
  }

  useEffect(() => {
    if (loading) return;
    const t = window.setTimeout(() => {
      refreshOrders();
    }, 180);
    return () => window.clearTimeout(t);
  }, [filterStoreId, filterStatus, search]);

  async function openOrderDetail(storeOrderId: number) {
    setDetailLoading(true);
    try {
      const detail = await fetchOwnerOrderDetail(storeOrderId);
      setSelectedOrder(detail);
    } catch (err) {
      showToast("Failed to load order details", "error", getApiErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleStatusChange(nextStatus: StoreOrderStatus) {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateOwnerOrderStatus(selectedOrder.id, nextStatus);
      setSelectedOrder(updated);
      showToast("Order status updated", "success", `Marked as ${nextStatus}`);
      await refreshOrders();
    } catch (err) {
      showToast("Status update failed", "error", getApiErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  }

  if (loading) {
    return <LoadingSpinner fullPage label="Loading incoming orders..." />;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E1D8] pb-5">
        <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
          Fulfillment
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">Orders</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or customer..."
            className="w-full rounded-md border border-[#E5E1D8] bg-white py-1.5 pr-3 pl-9 text-sm focus:border-[#4D5D42] focus:outline-none"
          />
        </div>

        <select
          value={filterStoreId}
          onChange={(e) => setFilterStoreId(e.target.value)}
          className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All My Stores</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-5 w-5" />}
          title="No orders found"
          description="Incoming customer orders for your stores will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E5E1D8] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E1D8] bg-[#FAF9F6] text-xs font-medium text-[#5C5B56]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Store</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfillment</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-[#171715]">
                      {order.subOrderNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#171715]">{order.storeName}</td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-[#171715]">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-[#8C8A82]">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5C5B56]">
                      {order.itemCount}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.verificationStatus || order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[#8C8A82]">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#171715]">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderDetail(order.id)}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E1D8] px-2.5 py-1 text-xs font-medium text-[#171715] hover:bg-[#EFECE6]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {(selectedOrder || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171715]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#E5E1D8] bg-white p-6 shadow-lg">
            {detailLoading || !selectedOrder ? (
              <LoadingSpinner label="Loading order details..." />
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b border-[#E5E1D8] pb-4">
                  <div>
                    <p className="font-mono text-xs text-[#8C8A82]">
                      Parent Order: {selectedOrder.orderNumber}
                    </p>
                    <h2 className="mt-0.5 font-mono text-lg font-semibold text-[#171715]">
                      {selectedOrder.subOrderNumber}
                    </h2>
                    <p className="mt-1 text-xs text-[#5C5B56]">
                      {selectedOrder.store.name} · {formatDateTime(selectedOrder.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="rounded p-1 text-[#5C5B56] hover:bg-[#EFECE6]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Status Update Bar */}
                <div className="space-y-3 rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-[#5C5B56]">Payment:</span>
                        <StatusBadge
                          status={
                            selectedOrder.payment.verificationStatus ||
                            selectedOrder.payment.status
                          }
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-[#5C5B56]">
                          Fulfillment:
                        </span>
                        <StatusBadge status={selectedOrder.status} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {updatingStatus && <Loader2 className="h-4 w-4 animate-spin text-[#4D5D42]" />}
                      <select
                        disabled={updatingStatus || selectedOrder.status === "CANCELLED"}
                        value={selectedOrder.status}
                        onChange={(e) => handleStatusChange(e.target.value as StoreOrderStatus)}
                        className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#171715] focus:border-[#4D5D42] focus:outline-none disabled:opacity-60"
                      >
                        {ORDER_STATUS_OPTIONS.map((st) => (
                          <option
                            key={st}
                            value={st}
                            disabled={
                              ["PROCESSING", "SHIPPED", "DELIVERED"].includes(st) &&
                              selectedOrder.payment.verificationStatus !== "APPROVED" &&
                              selectedOrder.payment.status !== "PAID"
                            }
                          >
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedOrder.payment.verificationStatus !== "APPROVED" &&
                    selectedOrder.payment.status !== "PAID" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E1D8] pt-2.5 text-xs text-amber-800">
                        <span>
                          Verify payment before moving fulfillment to Processing / Shipped.
                        </span>
                        <Link
                          to="/owner/payments"
                          className="font-semibold text-[#4D5D42] underline underline-offset-2"
                        >
                          Go to Payment Verification →
                        </Link>
                      </div>
                    )}
                </div>

                {/* Customer & Shipping */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-[#E5E1D8] p-4">
                    <p className="text-xs font-semibold text-[#171715]">Customer</p>
                    <p className="mt-1.5 text-sm font-medium text-[#171715]">
                      {selectedOrder.customer.fullName}
                    </p>
                    <p className="text-xs text-[#5C5B56]">{selectedOrder.customer.email}</p>
                    <p className="mt-2 text-xs text-[#8C8A82]">
                      {paymentMethodLabel(selectedOrder.payment.method)} (
                      {selectedOrder.payment.status})
                    </p>
                  </div>

                  <div className="rounded-md border border-[#E5E1D8] p-4">
                    <p className="text-xs font-semibold text-[#171715]">Shipping Destination</p>
                    <div className="mt-1.5 space-y-0.5 text-xs text-[#5C5B56]">
                      <p className="font-medium text-[#171715]">
                        {selectedOrder.shippingAddress.recipientName}
                      </p>
                      <p>{selectedOrder.shippingAddress.phone}</p>
                      <p>
                        {selectedOrder.shippingAddress.addressLine1}
                        {selectedOrder.shippingAddress.addressLine2
                          ? `, ${selectedOrder.shippingAddress.addressLine2}`
                          : ""}
                      </p>
                      <p>
                        {selectedOrder.shippingAddress.city},{" "}
                        {selectedOrder.shippingAddress.province}{" "}
                        {selectedOrder.shippingAddress.postalCode}
                      </p>
                      <p>{selectedOrder.shippingAddress.country}</p>
                    </div>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-4 py-3 text-xs text-[#5C5B56]">
                    <span className="font-semibold text-[#171715]">Customer note: </span>
                    {selectedOrder.notes}
                  </div>
                )}

                {/* Items */}
                <div className="overflow-hidden rounded-md border border-[#E5E1D8]">
                  <div className="border-b border-[#E5E1D8] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#171715]">
                    Order Items
                  </div>
                  <div className="divide-y divide-[#E5E1D8]">
                    {selectedOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(
                              item.productImageUrl,
                              "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80"
                            )}
                            alt={item.productName}
                            className="h-10 w-10 rounded border border-[#E5E1D8] object-cover"
                          />
                          <div>
                            <p className="text-xs font-medium text-[#171715]">
                              {item.productName}
                            </p>
                            <p className="font-mono text-[11px] text-[#5C5B56]">
                              {item.quantity} × {formatCurrency(item.unitPrice)}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#171715]">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end gap-5 border-t border-[#E5E1D8] bg-[#FAF9F6] px-4 py-3 text-xs">
                    <span className="text-[#5C5B56]">
                      Subtotal: {formatCurrency(selectedOrder.subtotalAmount)}
                    </span>
                    <span className="text-[#5C5B56]">
                      Shipping: {formatCurrency(selectedOrder.shippingAmount)}
                    </span>
                    <span className="font-mono font-semibold text-[#171715]">
                      Total: {formatCurrency(selectedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
