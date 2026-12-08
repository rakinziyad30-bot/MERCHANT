import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

export const FLAT_SHIPPING_PER_STORE = 8.0;
export const FREE_SHIPPING_THRESHOLD = 150.0;

interface CartRow extends RowDataPacket {
  cart_item_id: number;
  quantity: number;
  product_id: number;
  product_name: string;
  product_price: number;
  product_stock: number;
  product_status: string;
  product_image_url: string | null;
  store_id: number;
  store_name: string;
  store_slug: string;
  store_logo_url: string | null;
  store_is_active: number;
}

export function calculateStoreShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_PER_STORE;
}

export async function getCustomerCart(customerId: number) {
  const [rows] = await db.query<CartRow[]>(
    `SELECT
      ci.id AS cart_item_id,
      ci.quantity,
      p.id AS product_id,
      p.name AS product_name,
      p.price AS product_price,
      p.stock AS product_stock,
      p.status AS product_status,
      p.image_url AS product_image_url,
      s.id AS store_id,
      s.name AS store_name,
      s.slug AS store_slug,
      s.logo_url AS store_logo_url,
      s.is_active AS store_is_active
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN stores s ON s.id = p.store_id
     WHERE ci.customer_id = ?
     ORDER BY s.name ASC, ci.created_at ASC`,
    [customerId]
  );

  const groupsMap = new Map<
    number,
    {
      store: {
        id: number;
        name: string;
        slug: string;
        logoUrl: string | null;
        isActive: boolean;
      };
      items: Array<{
        id: number;
        productId: number;
        name: string;
        price: number;
        quantity: number;
        stock: number;
        status: string;
        imageUrl: string | null;
        lineTotal: number;
        isAvailable: boolean;
      }>;
      subtotal: number;
      shippingEstimate: number;
      groupTotal: number;
    }
  >();

  let totalItems = 0;
  let grandSubtotal = 0;

  for (const row of rows) {
    const storeId = Number(row.store_id);
    if (!groupsMap.has(storeId)) {
      groupsMap.set(storeId, {
        store: {
          id: storeId,
          name: row.store_name,
          slug: row.store_slug,
          logoUrl: row.store_logo_url,
          isActive: Boolean(row.store_is_active),
        },
        items: [],
        subtotal: 0,
        shippingEstimate: 0,
        groupTotal: 0,
      });
    }

    const price = Number(row.product_price);
    const quantity = Number(row.quantity);
    const lineTotal = Number((price * quantity).toFixed(2));
    const isAvailable =
      row.product_status === "ACTIVE" &&
      Boolean(row.store_is_active) &&
      Number(row.product_stock) >= quantity;

    const group = groupsMap.get(storeId)!;
    group.items.push({
      id: Number(row.cart_item_id),
      productId: Number(row.product_id),
      name: row.product_name,
      price,
      quantity,
      stock: Number(row.product_stock),
      status: row.product_status,
      imageUrl: row.product_image_url,
      lineTotal,
      isAvailable,
    });

    group.subtotal = Number((group.subtotal + lineTotal).toFixed(2));
    totalItems += quantity;
    grandSubtotal = Number((grandSubtotal + lineTotal).toFixed(2));
  }

  let totalShipping = 0;
  const storeGroups = Array.from(groupsMap.values()).map((group) => {
    const shippingEstimate = calculateStoreShipping(group.subtotal);
    const groupTotal = Number((group.subtotal + shippingEstimate).toFixed(2));
    totalShipping = Number((totalShipping + shippingEstimate).toFixed(2));
    return {
      ...group,
      shippingEstimate,
      groupTotal,
    };
  });

  const grandTotal = Number((grandSubtotal + totalShipping).toFixed(2));

  return {
    storeGroups,
    totalItems,
    storeCount: storeGroups.length,
    grandSubtotal,
    totalShipping,
    grandTotal,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
}

export async function addCartItem(customerId: number, productId: number, quantity: number) {
  const [productRows] = await db.query<RowDataPacket[]>(
    `SELECT p.id, p.name, p.stock, p.status, s.is_active AS store_is_active
     FROM products p
     JOIN stores s ON s.id = p.store_id
     WHERE p.id = ? LIMIT 1`,
    [productId]
  );

  if (productRows.length === 0) {
    throw new AppError("Product not found.", 404, "PRODUCT_NOT_FOUND");
  }

  const product = productRows[0];
  if (product.status !== "ACTIVE" || !product.store_is_active) {
    throw new AppError("This product is currently unavailable.", 400, "PRODUCT_UNAVAILABLE");
  }

  const [existingRows] = await db.query<RowDataPacket[]>(
    "SELECT id, quantity FROM cart_items WHERE customer_id = ? AND product_id = ? LIMIT 1",
    [customerId, productId]
  );

  const currentQty = existingRows.length > 0 ? Number(existingRows[0].quantity) : 0;
  const nextQty = currentQty + quantity;

  if (nextQty > Number(product.stock)) {
    throw new AppError(
      `Only ${product.stock} unit(s) of "${product.name}" are available in stock.`,
      400,
      "INSUFFICIENT_STOCK"
    );
  }

  if (existingRows.length > 0) {
    await db.execute("UPDATE cart_items SET quantity = ? WHERE id = ?", [
      nextQty,
      existingRows[0].id,
    ]);
  } else {
    await db.execute<ResultSetHeader>(
      "INSERT INTO cart_items (customer_id, product_id, quantity) VALUES (?, ?, ?)",
      [customerId, productId, quantity]
    );
  }

  return getCustomerCart(customerId);
}

export async function updateCartItemQuantity(
  customerId: number,
  cartItemId: number,
  quantity: number
) {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT ci.id, p.stock, p.name, p.status, s.is_active AS store_is_active
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN stores s ON s.id = p.store_id
     WHERE ci.id = ? AND ci.customer_id = ?
     LIMIT 1`,
    [cartItemId, customerId]
  );

  if (rows.length === 0) {
    throw new AppError("Cart item not found.", 404, "CART_ITEM_NOT_FOUND");
  }

  if (quantity === 0) {
    await db.execute("DELETE FROM cart_items WHERE id = ? AND customer_id = ?", [
      cartItemId,
      customerId,
    ]);
    return getCustomerCart(customerId);
  }

  const row = rows[0];
  if (row.status !== "ACTIVE" || !row.store_is_active) {
    throw new AppError("This product is no longer available.", 400, "PRODUCT_UNAVAILABLE");
  }

  if (quantity > Number(row.stock)) {
    throw new AppError(
      `Only ${row.stock} unit(s) of "${row.name}" are available in stock.`,
      400,
      "INSUFFICIENT_STOCK"
    );
  }

  await db.execute("UPDATE cart_items SET quantity = ? WHERE id = ? AND customer_id = ?", [
    quantity,
    cartItemId,
    customerId,
  ]);

  return getCustomerCart(customerId);
}

export async function removeCartItem(customerId: number, cartItemId: number) {
  const [result] = await db.execute<ResultSetHeader>(
    "DELETE FROM cart_items WHERE id = ? AND customer_id = ?",
    [cartItemId, customerId]
  );

  if (result.affectedRows === 0) {
    throw new AppError("Cart item not found.", 404, "CART_ITEM_NOT_FOUND");
  }

  return getCustomerCart(customerId);
}

export async function clearCustomerCart(customerId: number) {
  await db.execute("DELETE FROM cart_items WHERE customer_id = ?", [customerId]);
  return getCustomerCart(customerId);
}
