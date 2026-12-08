import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";
import { slugify, withRandomSuffix } from "../utils/slug.js";

interface StoreRow extends RowDataPacket {
  id: number;
  owner_id: number;
  owner_name?: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  is_active: number;
  product_count?: number;
  order_count?: number;
  total_revenue?: number;
  created_at: Date;
  updated_at: Date;
}

function mapStore(row: StoreRow) {
  return {
    id: Number(row.id),
    ownerId: Number(row.owner_id),
    ownerName: row.owner_name ?? undefined,
    name: row.name,
    slug: row.slug,
    description: row.description,
    logoUrl: row.logo_url,
    bannerUrl: row.banner_url,
    isActive: Boolean(row.is_active),
    productCount: row.product_count !== undefined ? Number(row.product_count) : undefined,
    orderCount: row.order_count !== undefined ? Number(row.order_count) : undefined,
    totalRevenue: row.total_revenue !== undefined ? Number(row.total_revenue) : undefined,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function listPublicStores(params: {
  search?: string;
  limit?: number;
}) {
  const conditions = ["s.is_active = 1"];
  const values: unknown[] = [];

  if (params.search?.trim()) {
    conditions.push("(s.name LIKE ? OR s.description LIKE ?)");
    const term = `%${params.search.trim()}%`;
    values.push(term, term);
  }

  const limit = Math.min(Math.max(Number(params.limit) || 24, 1), 100);
  values.push(limit);

  const [rows] = await db.query<StoreRow[]>(
    `SELECT
      s.*,
      u.full_name AS owner_name,
      (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id AND p.status = 'ACTIVE') AS product_count
    FROM stores s
    JOIN users u ON u.id = s.owner_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY product_count DESC, s.created_at DESC
    LIMIT ?`,
    values
  );

  return rows.map(mapStore);
}

export async function getPublicStoreBySlugOrId(slugOrId: string) {
  const isNumeric = /^\d+$/.test(slugOrId);
  const [rows] = await db.query<StoreRow[]>(
    `SELECT
      s.*,
      u.full_name AS owner_name,
      (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id AND p.status = 'ACTIVE') AS product_count
    FROM stores s
    JOIN users u ON u.id = s.owner_id
    WHERE s.is_active = 1 AND ${isNumeric ? "s.id = ?" : "s.slug = ?"}
    LIMIT 1`,
    [isNumeric ? Number(slugOrId) : slugOrId]
  );

  if (rows.length === 0) {
    throw new AppError("Store not found.", 404, "STORE_NOT_FOUND");
  }

  return mapStore(rows[0]);
}

export async function listOwnerStores(ownerId: number) {
  const [rows] = await db.query<StoreRow[]>(
    `SELECT
      s.*,
      (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id) AS product_count,
      (SELECT COUNT(*) FROM store_orders so WHERE so.store_id = s.id) AS order_count,
      (SELECT COALESCE(SUM(so.total_amount), 0) FROM store_orders so WHERE so.store_id = s.id AND so.status <> 'CANCELLED') AS total_revenue
    FROM stores s
    WHERE s.owner_id = ?
    ORDER BY s.created_at DESC`,
    [ownerId]
  );

  return rows.map(mapStore);
}

export async function getOwnerStoreById(ownerId: number, storeId: number) {
  const [rows] = await db.query<StoreRow[]>(
    `SELECT
      s.*,
      (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id) AS product_count,
      (SELECT COUNT(*) FROM store_orders so WHERE so.store_id = s.id) AS order_count,
      (SELECT COALESCE(SUM(so.total_amount), 0) FROM store_orders so WHERE so.store_id = s.id AND so.status <> 'CANCELLED') AS total_revenue
    FROM stores s
    WHERE s.id = ? AND s.owner_id = ?
    LIMIT 1`,
    [storeId, ownerId]
  );

  if (rows.length === 0) {
    throw new AppError("Store not found or you do not have permission to access it.", 404, "STORE_NOT_FOUND");
  }

  return mapStore(rows[0]);
}

async function resolveUniqueStoreSlug(desired: string, excludeStoreId?: number): Promise<string> {
  const base = slugify(desired);
  let candidate = base;

  for (let i = 0; i < 6; i++) {
    const [existing] = await db.query<RowDataPacket[]>(
      excludeStoreId
        ? "SELECT id FROM stores WHERE slug = ? AND id <> ? LIMIT 1"
        : "SELECT id FROM stores WHERE slug = ? LIMIT 1",
      excludeStoreId ? [candidate, excludeStoreId] : [candidate]
    );
    if (existing.length === 0) {
      return candidate;
    }
    candidate = withRandomSuffix(base);
  }
  return `${base}-${Date.now()}`;
}

export async function createStore(
  ownerId: number,
  input: {
    name: string;
    slug?: string;
    description?: string | null;
    logoUrl?: string | null;
    bannerUrl?: string | null;
    isActive?: boolean;
  }
) {
  let finalSlug: string;
  if (input.slug && input.slug.trim()) {
    const clean = slugify(input.slug);
    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM stores WHERE slug = ? LIMIT 1",
      [clean]
    );
    if (existing.length > 0) {
      throw new AppError("That store slug is already taken.", 409, "SLUG_TAKEN");
    }
    finalSlug = clean;
  } else {
    finalSlug = await resolveUniqueStoreSlug(input.name);
  }

  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO stores (owner_id, name, slug, description, logo_url, banner_url, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      ownerId,
      input.name.trim(),
      finalSlug,
      input.description?.trim() || null,
      input.logoUrl?.trim() || null,
      input.bannerUrl?.trim() || null,
      input.isActive === false ? 0 : 1,
    ]
  );

  return getOwnerStoreById(ownerId, result.insertId);
}

export async function updateStore(
  ownerId: number,
  storeId: number,
  input: {
    name?: string;
    slug?: string;
    description?: string | null;
    logoUrl?: string | null;
    bannerUrl?: string | null;
    isActive?: boolean;
  }
) {
  await getOwnerStoreById(ownerId, storeId);

  const updates: string[] = [];
  const values: Array<string | number | boolean | null> = [];

  if (input.name !== undefined) {
    updates.push("name = ?");
    values.push(input.name.trim());
  }
  if (input.slug !== undefined && input.slug.trim()) {
    const clean = slugify(input.slug);
    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM stores WHERE slug = ? AND id <> ? LIMIT 1",
      [clean, storeId]
    );
    if (existing.length > 0) {
      throw new AppError("That store slug is already taken.", 409, "SLUG_TAKEN");
    }
    updates.push("slug = ?");
    values.push(clean);
  }
  if (input.description !== undefined) {
    updates.push("description = ?");
    values.push(input.description?.trim() || null);
  }
  if (input.logoUrl !== undefined) {
    updates.push("logo_url = ?");
    values.push(input.logoUrl?.trim() || null);
  }
  if (input.bannerUrl !== undefined) {
    updates.push("banner_url = ?");
    values.push(input.bannerUrl?.trim() || null);
  }
  if (input.isActive !== undefined) {
    updates.push("is_active = ?");
    values.push(input.isActive ? 1 : 0);
  }

  if (updates.length > 0) {
    values.push(storeId, ownerId);
    await db.execute(
      `UPDATE stores SET ${updates.join(", ")} WHERE id = ? AND owner_id = ?`,
      values
    );
  }

  return getOwnerStoreById(ownerId, storeId);
}

export async function deleteStore(ownerId: number, storeId: number) {
  await getOwnerStoreById(ownerId, storeId);

  const [orderRows] = await db.query<RowDataPacket[]>(
    "SELECT id FROM store_orders WHERE store_id = ? LIMIT 1",
    [storeId]
  );

  if (orderRows.length > 0) {
    throw new AppError(
      "Cannot delete a store that has existing order history. You can deactivate the store instead.",
      409,
      "STORE_HAS_ORDERS"
    );
  }

  await db.execute("DELETE FROM stores WHERE id = ? AND owner_id = ?", [storeId, ownerId]);
  return { deleted: true };
}
