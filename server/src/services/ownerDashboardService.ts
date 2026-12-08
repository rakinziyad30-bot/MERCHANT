import type { RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { listOwnerOrders } from "./orderService.js";
import { listOwnerStores } from "./storeService.js";

export async function getOwnerDashboardSummary(ownerId: number) {
  const [metricsRows] = await db.query<RowDataPacket[]>(
    `SELECT
      (SELECT COUNT(*) FROM stores s WHERE s.owner_id = ?) AS total_stores,
      (SELECT COUNT(*) FROM products p JOIN stores s ON s.id = p.store_id WHERE s.owner_id = ?) AS total_products,
      (SELECT COUNT(*) FROM store_orders so JOIN stores s ON s.id = so.store_id WHERE s.owner_id = ?) AS total_orders,
      (SELECT COALESCE(SUM(so.total_amount), 0) FROM store_orders so JOIN stores s ON s.id = so.store_id WHERE s.owner_id = ? AND so.status <> 'CANCELLED') AS total_sales`,
    [ownerId, ownerId, ownerId, ownerId]
  );

  const metrics = metricsRows[0] || {
    total_stores: 0,
    total_products: 0,
    total_orders: 0,
    total_sales: 0,
  };

  const [stores, allOrders] = await Promise.all([
    listOwnerStores(ownerId),
    listOwnerOrders(ownerId, {}),
  ]);

  return {
    metrics: {
      totalStores: Number(metrics.total_stores),
      totalProducts: Number(metrics.total_products),
      totalOrders: Number(metrics.total_orders),
      totalSales: Number(metrics.total_sales),
    },
    stores,
    recentOrders: allOrders.slice(0, 8),
  };
}
