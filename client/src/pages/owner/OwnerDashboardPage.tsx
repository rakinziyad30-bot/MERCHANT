import { ArrowRight, Box, DollarSign, ShoppingCart, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { StatusBadge } from "../../components/StatusBadge";
import { fetchOwnerDashboard } from "../../services/ownerApi";
import type {
  OwnerDashboardMetrics,
  OwnerOrderSummary,
  Store as StoreType,
} from "../../types";
import { formatCurrency, formatDateTime, resolveMediaUrl } from "../../utils/format";

export function OwnerDashboardPage() {
  const [metrics, setMetrics] = useState<OwnerDashboardMetrics | null>(null);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [recentOrders, setRecentOrders] = useState<OwnerOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOwnerDashboard()
      .then((data) => {
        setMetrics(data.metrics);
        setStores(data.stores);
        setRecentOrders(data.recentOrders);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <LoadingSpinner fullPage label="Loading Owner Studio..." />;
  }

  const statCards = [
    {
      label: "Total Sales",
      value: formatCurrency(metrics?.totalSales ?? 0),
      icon: DollarSign,
    },
    {
      label: "Total Orders",
      value: String(metrics?.totalOrders ?? 0),
      icon: ShoppingCart,
    },
    {
      label: "Total Products",
      value: String(metrics?.totalProducts ?? 0),
      icon: Box,
    },
    {
      label: "Active Stores",
      value: String(metrics?.totalStores ?? 0),
      icon: Store,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E1D8] pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
            Owner Studio
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">
            Dashboard Overview
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/owner/stores"
            className="rounded-md border border-[#E5E1D8] bg-white px-3.5 py-2 text-xs font-medium text-[#171715] hover:bg-[#EFECE6]"
          >
            Manage Stores
          </Link>
          <Link
            to="/owner/products"
            className="rounded-md bg-[#171715] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#4D5D42]"
          >
            Add Product
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-lg border border-[#E5E1D8] bg-white p-5"
            >
              <div className="flex items-center justify-between text-[#8C8A82]">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="h-4 w-4 text-[#4D5D42]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-semibold text-[#171715]">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Stores Quick List */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#171715]">Your Stores</h2>
          <Link
            to="/owner/stores"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4D5D42] hover:underline"
          >
            View all stores
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {stores.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="Launch your first store"
              description="Create a storefront to start publishing products and receiving customer orders."
              action={
                <Link
                  to="/owner/stores"
                  className="rounded-md bg-[#4D5D42] px-4 py-2 text-xs font-medium text-white"
                >
                  Create Store
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
            {stores.slice(0, 3).map((store) => (
              <div
                key={store.id}
                className="flex items-center justify-between rounded-lg border border-[#E5E1D8] bg-white p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-[#E5E1D8] bg-[#EFECE6]">
                    {store.logoUrl ? (
                      <img
                        src={resolveMediaUrl(store.logoUrl)}
                        alt={store.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Store className="h-4 w-4 text-[#5C5B56]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#171715]">
                      {store.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#8C8A82]">
                      {store.productCount ?? 0} products · {store.orderCount ?? 0} orders
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-medium text-[#3B4832]">
                  {formatCurrency(store.totalRevenue ?? 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Orders */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#171715]">Recent Orders</h2>
          <Link
            to="/owner/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4D5D42] hover:underline"
          >
            Manage orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-[#E5E1D8] bg-white">
          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C5B56]">
              No incoming orders yet. Orders placed across your stores will appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E1D8] bg-[#FAF9F6] text-xs font-medium text-[#5C5B56]">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Store</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E1D8]">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-[#171715]">
                        {order.subOrderNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#171715]">{order.storeName}</td>
                      <td className="px-4 py-3 text-xs text-[#5C5B56]">
                        {order.customerName}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
