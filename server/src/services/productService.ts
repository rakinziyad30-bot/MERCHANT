import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";
import type { ProductStatus } from "../models/types.js";
import { slugify, withRandomSuffix } from "../utils/slug.js";

interface ProductRow extends RowDataPacket {
  id: number;
  store_id: number;
  category_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  status: ProductStatus;
  image_url: string | null;
  gallery_json: string | string[] | null;
  is_featured: number;
  created_at: Date;
  updated_at: Date;
  store_name: string;
  store_slug: string;
  store_logo_url: string | null;
  category_name: string | null;
  category_slug: string | null;
}

function parseGallery(raw: string | string[] | null): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapProduct(row: ProductRow) {
  return {
    id: Number(row.id),
    storeId: Number(row.store_id),
    categoryId: row.category_id !== null ? Number(row.category_id) : null,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: Number(row.price),
    stock: Number(row.stock),
    status: row.status,
    imageUrl: row.image_url,
    galleryUrls: parseGallery(row.gallery_json),
    isFeatured: Boolean(row.is_featured),
    store: {
      id: Number(row.store_id),
      name: row.store_name,
      slug: row.store_slug,
      logoUrl: row.store_logo_url,
    },
    category: row.category_id
      ? {
          id: Number(row.category_id),
          name: row.category_name || "",
          slug: row.category_slug || "",
        }
      : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function listPublicProducts(params: {
  search?: string;
  category?: string;
  store?: string;
  featured?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const conditions = ["p.status = 'ACTIVE'", "s.is_active = 1"];
  const values: unknown[] = [];

  if (params.search?.trim()) {
    conditions.push("(p.name LIKE ? OR p.description LIKE ? OR s.name LIKE ?)");
    const term = `%${params.search.trim()}%`;
    values.push(term, term, term);
  }

  if (params.category?.trim()) {
    if (/^\d+$/.test(params.category.trim())) {
      conditions.push("p.category_id = ?");
      values.push(Number(params.category.trim()));
    } else {
      conditions.push("c.slug = ?");
      values.push(params.category.trim());
    }
  }

  if (params.store?.trim()) {
    if (/^\d+$/.test(params.store.trim())) {
      conditions.push("p.store_id = ?");
      values.push(Number(params.store.trim()));
    } else {
      conditions.push("s.slug = ?");
      values.push(params.store.trim());
    }
  }

  if (params.featured) {
    conditions.push("p.is_featured = 1");
  }

  let orderBy = "p.created_at DESC";
  switch (params.sort) {
    case "price_asc":
      orderBy = "p.price ASC, p.created_at DESC";
      break;
    case "price_desc":
      orderBy = "p.price DESC, p.created_at DESC";
      break;
    case "name_asc":
      orderBy = "p.name ASC";
      break;
    default:
      orderBy = "p.created_at DESC";
  }

  const limit = Math.min(Math.max(Number(params.limit) || 24, 1), 100);
  const page = Math.max(Number(params.page) || 1, 1);
  const offset = (page - 1) * limit;

  const whereClause = conditions.join(" AND ");

  const [countRows] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM products p
     JOIN stores s ON s.id = p.store_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${whereClause}`,
    values
  );

  const total = Number(countRows[0]?.total || 0);

  const [rows] = await db.query<ProductRow[]>(
    `SELECT
      p.*,
      s.name AS store_name,
      s.slug AS store_slug,
      s.logo_url AS store_logo_url,
      c.name AS category_name,
      c.slug AS category_slug
     FROM products p
     JOIN stores s ON s.id = p.store_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  return {
    items: rows.map(mapProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getPublicProductById(productId: number) {
  const [rows] = await db.query<ProductRow[]>(
    `SELECT
      p.*,
      s.name AS store_name,
      s.slug AS store_slug,
      s.logo_url AS store_logo_url,
      c.name AS category_name,
      c.slug AS category_slug
     FROM products p
     JOIN stores s ON s.id = p.store_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? AND p.status = 'ACTIVE' AND s.is_active = 1
     LIMIT 1`,
    [productId]
  );

  if (rows.length === 0) {
    throw new AppError("Product not found.", 404, "PRODUCT_NOT_FOUND");
  }

  return mapProduct(rows[0]);
}

export async function listOwnerProducts(
  ownerId: number,
  params: { storeId?: number; status?: string; search?: string }
) {
  const conditions = ["s.owner_id = ?"];
  const values: unknown[] = [ownerId];

  if (params.storeId) {
    conditions.push("p.store_id = ?");
    values.push(params.storeId);
  }
  if (params.status && ["ACTIVE", "DRAFT", "ARCHIVED"].includes(params.status)) {
    conditions.push("p.status = ?");
    values.push(params.status);
  }
  if (params.search?.trim()) {
    conditions.push("(p.name LIKE ? OR p.description LIKE ?)");
    const term = `%${params.search.trim()}%`;
    values.push(term, term);
  }

  const [rows] = await db.query<ProductRow[]>(
    `SELECT
      p.*,
      s.name AS store_name,
      s.slug AS store_slug,
      s.logo_url AS store_logo_url,
      c.name AS category_name,
      c.slug AS category_slug
     FROM products p
     JOIN stores s ON s.id = p.store_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY p.created_at DESC`,
    values
  );

  return rows.map(mapProduct);
}

async function assertStoreOwnedByUser(storeId: number, ownerId: number): Promise<void> {
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT id FROM stores WHERE id = ? AND owner_id = ? LIMIT 1",
    [storeId, ownerId]
  );
  if (rows.length === 0) {
    throw new AppError(
      "Selected store was not found or does not belong to your account.",
      403,
      "STORE_FORBIDDEN"
    );
  }
}

async function getOwnerProductById(ownerId: number, productId: number) {
  const [rows] = await db.query<ProductRow[]>(
    `SELECT
      p.*,
      s.name AS store_name,
      s.slug AS store_slug,
      s.logo_url AS store_logo_url,
      c.name AS category_name,
      c.slug AS category_slug
     FROM products p
     JOIN stores s ON s.id = p.store_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? AND s.owner_id = ?
     LIMIT 1`,
    [productId, ownerId]
  );

  if (rows.length === 0) {
    throw new AppError("Product not found or access denied.", 404, "PRODUCT_NOT_FOUND");
  }
  return mapProduct(rows[0]);
}

async function resolveUniqueProductSlug(storeId: number, name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  for (let i = 0; i < 6; i++) {
    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM products WHERE store_id = ? AND slug = ? LIMIT 1",
      [storeId, candidate]
    );
    if (existing.length === 0) {
      return candidate;
    }
    candidate = withRandomSuffix(base);
  }
  return `${base}-${Date.now()}`;
}

export async function createProduct(
  ownerId: number,
  input: {
    storeId: number;
    categoryId?: number | null;
    name: string;
    description?: string | null;
    price: number;
    stock: number;
    status?: ProductStatus;
    imageUrl?: string | null;
    galleryUrls?: string[];
    isFeatured?: boolean;
  }
) {
  await assertStoreOwnedByUser(input.storeId, ownerId);

  if (input.categoryId) {
    const [catRows] = await db.query<RowDataPacket[]>(
      "SELECT id FROM categories WHERE id = ? LIMIT 1",
      [input.categoryId]
    );
    if (catRows.length === 0) {
      throw new AppError("Selected category does not exist.", 400, "INVALID_CATEGORY");
    }
  }

  const slug = await resolveUniqueProductSlug(input.storeId, input.name);
  const galleryJson =
    input.galleryUrls && input.galleryUrls.length > 0
      ? JSON.stringify(input.galleryUrls)
      : null;

  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO products
      (store_id, category_id, name, slug, description, price, stock, status, image_url, gallery_json, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.storeId,
      input.categoryId || null,
      input.name.trim(),
      slug,
      input.description?.trim() || null,
      input.price,
      input.stock,
      input.status || "ACTIVE",
      input.imageUrl?.trim() || null,
      galleryJson,
      input.isFeatured ? 1 : 0,
    ]
  );

  return getOwnerProductById(ownerId, result.insertId);
}

export async function updateProduct(
  ownerId: number,
  productId: number,
  input: {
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
) {
  const existing = await getOwnerProductById(ownerId, productId);

  if (input.storeId && input.storeId !== existing.storeId) {
    await assertStoreOwnedByUser(input.storeId, ownerId);
  }

  const updates: string[] = [];
  const values: Array<string | number | boolean | null> = [];

  if (input.storeId !== undefined) {
    updates.push("store_id = ?");
    values.push(input.storeId);
  }
  if (input.categoryId !== undefined) {
    updates.push("category_id = ?");
    values.push(input.categoryId || null);
  }
  if (input.name !== undefined) {
    updates.push("name = ?");
    values.push(input.name.trim());
  }
  if (input.description !== undefined) {
    updates.push("description = ?");
    values.push(input.description?.trim() || null);
  }
  if (input.price !== undefined) {
    updates.push("price = ?");
    values.push(input.price);
  }
  if (input.stock !== undefined) {
    updates.push("stock = ?");
    values.push(input.stock);
  }
  if (input.status !== undefined) {
    updates.push("status = ?");
    values.push(input.status);
  }
  if (input.imageUrl !== undefined) {
    updates.push("image_url = ?");
    values.push(input.imageUrl?.trim() || null);
  }
  if (input.galleryUrls !== undefined) {
    updates.push("gallery_json = ?");
    values.push(input.galleryUrls.length > 0 ? JSON.stringify(input.galleryUrls) : null);
  }
  if (input.isFeatured !== undefined) {
    updates.push("is_featured = ?");
    values.push(input.isFeatured ? 1 : 0);
  }

  if (updates.length > 0) {
    values.push(productId);
    await db.execute(`UPDATE products SET ${updates.join(", ")} WHERE id = ?`, values);
  }

  return getOwnerProductById(ownerId, productId);
}

export async function deleteProduct(ownerId: number, productId: number) {
  await getOwnerProductById(ownerId, productId);

  const [orderRows] = await db.query<RowDataPacket[]>(
    "SELECT id FROM order_items WHERE product_id = ? LIMIT 1",
    [productId]
  );

  if (orderRows.length > 0) {
    throw new AppError(
      "Cannot permanently delete a product with existing order history. Set its status to ARCHIVED instead.",
      409,
      "PRODUCT_HAS_ORDERS"
    );
  }

  await db.execute("DELETE FROM products WHERE id = ?", [productId]);
  return { deleted: true };
}
