import { ArrowRight, CreditCard, Package } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StatusBadge } from "../components/StatusBadge";
import { fetchMyOrders } from "../services/orderApi";
import type { OrderListItem } from "../types";
import { formatCurrency, formatDateTime } from "../utils/format";

export function OrdersPage() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <LoadingSpinner fullPage label="Loading your orders..." />;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5E1D8] pb-5">
        <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
          Purchase History
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#171715]">My Orders</h1>
      </div>

      <div className="mt-8">
        {orders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="No orders placed yet"
            description="Once you complete a checkout, you can submit payment proof and track per-store fulfillment statuses here."
            action={
              <Link
                to="/catalog"
                className="rounded-md bg-[#171715] px-5 py-2.5 text-sm font-medium text-white"
              >
                Start Shopping
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const needsAction =
                order.paymentStatus === "PENDING" || order.paymentStatus === "REJECTED";
              return (
                <div
                  key={order.id}
                  className="rounded-lg border border-[#E5E1D8] bg-white p-5 transition-colors hover:border-[#C9C3B6]"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/orders/${order.id}`}
                          className="font-mono text-sm font-semibold text-[#171715] hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <span className="text-[11px] text-[#8C8A82]">Payment:</span>
                        <StatusBadge status={order.paymentStatus} />
                        <span className="text-[11px] text-[#8C8A82]">Fulfillment:</span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="mt-1.5 text-xs text-[#5C5B56]">
                        Placed {formatDateTime(order.createdAt)} · {order.itemCount}{" "}
                        {order.itemCount === 1 ? "item" : "items"} across {order.storeCount}{" "}
                        {order.storeCount === 1 ? "store" : "stores"}
                        {order.paymentReference ? ` · Ref: ${order.paymentReference}` : ""}
                      </p>
                      {order.paymentStatus === "REJECTED" && order.paymentRejectionReason && (
                        <p className="mt-2 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-800">
                          Payment rejected: {order.paymentRejectionReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <span className="block text-[11px] text-[#8C8A82]">Total</span>
                        <span className="font-mono text-base font-semibold text-[#171715]">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/orders/${order.id}/payment`}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                            needsAction
                              ? "bg-[#171715] text-white hover:bg-[#4D5D42]"
                              : "border border-[#E5E1D8] bg-[#FAF9F6] text-[#171715] hover:bg-[#EFECE6]"
                          }`}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          {order.paymentStatus === "PENDING"
                            ? "Pay Now"
                            : order.paymentStatus === "REJECTED"
                              ? "Resubmit Proof"
                              : "Payment"}
                        </Link>
                        <Link
                          to={`/orders/${order.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E1D8] px-3 py-1.5 text-xs font-medium text-[#5C5B56] hover:bg-[#EFECE6] hover:text-[#171715]"
                        >
                          Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
