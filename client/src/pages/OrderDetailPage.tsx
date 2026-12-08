import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  ShieldAlert,
  Store,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StatusBadge } from "../components/StatusBadge";
import { fetchMyOrderDetail } from "../services/orderApi";
import type { CustomerOrderDetail } from "../types";
import {
  formatCurrency,
  formatDateTime,
  paymentMethodLabel,
  resolveMediaUrl,
} from "../utils/format";

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<CustomerOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    fetchMyOrderDetail(Number(orderId))
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return <LoadingSpinner fullPage label="Loading order details..." />;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Order not found"
          description="We could not locate this order under your account."
          action={
            <Link
              to="/orders"
              className="rounded-md bg-[#171715] px-4 py-2 text-sm font-medium text-white"
            >
              Back to Orders
            </Link>
          }
        />
      </div>
    );
  }

  const paymentNeedsUpload =
    order.payment.status === "PENDING" || order.payment.status === "REJECTED";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5B56] hover:text-[#171715]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to My Orders
      </Link>

      {/* Header */}
      <div className="mt-5 flex flex-col justify-between gap-4 rounded-lg border border-[#E5E1D8] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-xl font-semibold text-[#171715]">
              {order.orderNumber}
            </h1>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#8C8A82]">Payment:</span>
              <StatusBadge status={order.payment.status} />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#8C8A82]">Fulfillment:</span>
              <StatusBadge status={order.status} />
            </div>
          </div>
          <p className="mt-1.5 text-xs text-[#5C5B56]">
            Placed on {formatDateTime(order.createdAt)} · {order.storeOrders.length}{" "}
            {order.storeOrders.length === 1 ? "store shipment" : "store shipments"}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="block text-xs text-[#8C8A82]">Order Total</span>
          <span className="font-mono text-2xl font-semibold text-[#171715]">
            {formatCurrency(order.totalAmount)}
          </span>
        </div>
      </div>

      {/* Payment Action Callout */}
      <div className="mt-5 flex flex-col justify-between gap-4 rounded-lg border border-[#E5E1D8] bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          {order.payment.status === "PAID" ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          ) : order.payment.status === "REJECTED" ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
          ) : order.payment.status === "VERIFYING" ? (
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          )}
          <div>
            <p className="text-sm font-semibold text-[#171715]">
              {order.payment.status === "PENDING" &&
                "Payment awaiting transfer and proof upload"}
              {order.payment.status === "VERIFYING" &&
                "Payment proof submitted — waiting for store owner verification"}
              {order.payment.status === "PAID" &&
                "Payment verified — store fulfillment tracks independently"}
              {order.payment.status === "REJECTED" &&
                "Payment proof rejected — resubmission required"}
              {order.payment.status === "EXPIRED" && "Payment window expired"}
              {order.payment.status === "REFUNDED" && "Payment refunded"}
            </p>
            <p className="mt-0.5 text-xs text-[#5C5B56]">
              Reference: <span className="font-mono">{order.payment.paymentReference}</span>
              {order.payment.rejectionReason
                ? ` · Reason: ${order.payment.rejectionReason}`
                : ""}
            </p>
          </div>
        </div>

        <Link
          to={`/orders/${order.id}/payment`}
          className={`inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold ${
            paymentNeedsUpload
              ? "bg-[#171715] text-white hover:bg-[#4D5D42]"
              : "border border-[#E5E1D8] bg-[#FAF9F6] text-[#171715] hover:bg-[#EFECE6]"
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          {order.payment.status === "PENDING"
            ? "Upload Payment Proof"
            : order.payment.status === "REJECTED"
              ? "Resubmit Payment Proof"
              : "View Payment & History"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Store-Level Order Groups */}
      <div className="mt-8 space-y-5">
        <h2 className="text-sm font-semibold tracking-wider text-[#5C5B56] uppercase">
          Fulfillment by Store
        </h2>

        {order.storeOrders.map((so) => (
          <div
            key={so.id}
            className="overflow-hidden rounded-lg border border-[#E5E1D8] bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1D8] bg-[#FAF9F6] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Store className="h-4 w-4 text-[#4D5D42]" />
                <Link
                  to={`/stores/${so.store.slug}`}
                  className="text-sm font-semibold text-[#171715] hover:underline"
                >
                  {so.store.name}
                </Link>
                <span className="font-mono text-xs text-[#8C8A82]">
                  {so.subOrderNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#8C8A82]">Payment:</span>
                <StatusBadge status={so.paymentVerificationStatus} />
                <span className="text-[11px] text-[#8C8A82]">Fulfillment:</span>
                <StatusBadge status={so.status} />
              </div>
            </div>

            <div className="divide-y divide-[#E5E1D8]">
              {so.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={resolveMediaUrl(
                        item.productImageUrl,
                        "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80"
                      )}
                      alt={item.productName}
                      className="h-14 w-12 rounded border border-[#E5E1D8] object-cover"
                    />
                    <div>
                      <Link
                        to={`/products/${item.productId}`}
                        className="text-sm font-medium text-[#171715] hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-[#5C5B56]">
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-medium text-[#171715]">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-6 border-t border-[#E5E1D8] bg-[#FAF9F6] px-5 py-3 text-xs text-[#5C5B56]">
              <span>Subtotal: {formatCurrency(so.subtotalAmount)}</span>
              <span>Shipping: {formatCurrency(so.shippingAmount)}</span>
              <span className="font-mono font-semibold text-[#171715]">
                Store Total: {formatCurrency(so.totalAmount)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Shipping & Payment Info */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-[#E5E1D8] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#171715]">
            <MapPin className="h-4 w-4 text-[#4D5D42]" />
            Shipping Address
          </div>
          <div className="mt-3 space-y-0.5 text-sm text-[#5C5B56]">
            <p className="font-medium text-[#171715]">
              {order.shippingAddress.recipientName}
            </p>
            <p>{order.shippingAddress.phone}</p>
            <p>
              {order.shippingAddress.addressLine1}
              {order.shippingAddress.addressLine2
                ? `, ${order.shippingAddress.addressLine2}`
                : ""}
            </p>
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.province}{" "}
              {order.shippingAddress.postalCode}
            </p>
            <p>{order.shippingAddress.country}</p>
          </div>
          {order.notes && (
            <p className="mt-3 border-t border-[#E5E1D8] pt-3 text-xs text-[#5C5B56]">
              Note: {order.notes}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-[#E5E1D8] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#171715]">
              <CreditCard className="h-4 w-4 text-[#4D5D42]" />
              Payment Details
            </span>
            <StatusBadge status={order.payment.status} />
          </div>
          <div className="mt-3 space-y-2 text-sm text-[#5C5B56]">
            <div className="flex justify-between">
              <span>Method</span>
              <span className="font-medium text-[#171715]">
                {paymentMethodLabel(order.payment.method)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Payment Reference</span>
              <span className="font-mono text-xs text-[#171715]">
                {order.payment.paymentReference || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono text-[#171715]">
                {formatCurrency(order.subtotalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total Shipping</span>
              <span className="font-mono text-[#171715]">
                {formatCurrency(order.shippingAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E5E1D8] pt-2 font-semibold text-[#171715]">
              <span>Order Total</span>
              <span className="font-mono">{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
