import crypto from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";
import type {
  ParentOrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingAddressInput,
  StoreOrderStatus,
  VerificationStatus,
} from "../models/types.js";
import { calculateStoreShipping } from "./cartService.js";
import { recordPaymentEvent } from "./paymentService.js";

interface LockedCartProductRow extends RowDataPacket {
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
  store_is_active: number;
}

function generateOrderNumber(prefix = "MRC"): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${randPart}`;
}

function parseJsonObject<T>(raw: string | T): T {
  if (typeof raw === "string") {
    return JSON.parse(raw) as T;
  }
  return raw;
}

function deriveParentOrderStatus(storeStatuses: StoreOrderStatus[]): ParentOrderStatus {
  if (storeStatuses.length === 0) return "PENDING";
  if (storeStatuses.every((s) => s === "CANCELLED")) return "CANCELLED";

  const activeStatuses = storeStatuses.filter((s) => s !== "CANCELLED");
  if (activeStatuses.every((s) => s === "DELIVERED")) return "DELIVERED";
  if (activeStatuses.every((s) => s === "SHIPPED" || s === "DELIVERED")) {
    return activeStatuses.some((s) => s === "DELIVERED") ? "PARTIALLY_SHIPPED" : "SHIPPED";
  }
  if (activeStatuses.some((s) => s === "SHIPPED" || s === "DELIVERED")) {
    return "PARTIALLY_SHIPPED";
  }
  if (activeStatuses.some((s) => s === "PROCESSING")) {
    return "PROCESSING";
  }
  return "PENDING";
}

export async function checkoutCustomerCart(
  customerId: number,
  input: {
    addressId?: number;
    shippingAddress?: ShippingAddressInput;
    saveAddress?: boolean;
    paymentMethod: PaymentMethod;
    notes?: string | null;
  }
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Resolve shipping address snapshot
    let resolvedAddressId: number | null = null;
    let shippingSnapshot: ShippingAddressInput;

    if (input.addressId) {
      const [addrRows] = await conn.query<RowDataPacket[]>(
        "SELECT * FROM addresses WHERE id = ? AND user_id = ? LIMIT 1",
        [input.addressId, customerId]
      );
      if (addrRows.length === 0) {
        throw new AppError("Selected shipping address was not found.", 404, "ADDRESS_NOT_FOUND");
      }
      const a = addrRows[0];
      resolvedAddressId = Number(a.id);
      shippingSnapshot = {
        recipientName: a.recipient_name,
        phone: a.phone,
        addressLine1: a.address_line1,
        addressLine2: a.address_line2,
        city: a.city,
        province: a.province,
        postalCode: a.postal_code,
        country: a.country,
      };
    } else if (input.shippingAddress) {
      shippingSnapshot = input.shippingAddress;
      if (input.saveAddress) {
        const [addrRes] = await conn.execute<ResultSetHeader>(
          `INSERT INTO addresses
            (user_id, recipient_name, phone, address_line1, address_line2, city, province, postal_code, country, is_default)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            customerId,
            shippingSnapshot.recipientName.trim(),
            shippingSnapshot.phone.trim(),
            shippingSnapshot.addressLine1.trim(),
            shippingSnapshot.addressLine2?.trim() || null,
            shippingSnapshot.city.trim(),
            shippingSnapshot.province.trim(),
            shippingSnapshot.postalCode.trim(),
            shippingSnapshot.country.trim(),
          ]
        );
        resolvedAddressId = addrRes.insertId;
      }
    } else {
      throw new AppError("A shipping address is required to complete checkout.", 400, "ADDRESS_REQUIRED");
    }

    // 2. Lock cart items and product rows FOR UPDATE
    const [cartRows] = await conn.query<LockedCartProductRow[]>(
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
        s.is_active AS store_is_active
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE ci.customer_id = ?
       ORDER BY s.id ASC, ci.id ASC
       FOR UPDATE`,
      [customerId]
    );

    if (cartRows.length === 0) {
      throw new AppError("Your shopping cart is empty.", 400, "CART_EMPTY");
    }

    // 3. Validate availability & stock, and group by store
    const storeGroups = new Map<
      number,
      {
        storeId: number;
        storeName: string;
        items: LockedCartProductRow[];
        subtotal: number;
        shippingAmount: number;
        totalAmount: number;
      }
    >();

    for (const item of cartRows) {
      if (item.product_status !== "ACTIVE" || !item.store_is_active) {
        throw new AppError(
          `"${item.product_name}" is no longer available for purchase.`,
          400,
          "PRODUCT_UNAVAILABLE"
        );
      }
      if (Number(item.product_stock) < Number(item.quantity)) {
        throw new AppError(
          `Insufficient stock for "${item.product_name}". Only ${item.product_stock} remaining.`,
          400,
          "INSUFFICIENT_STOCK"
        );
      }

      const storeId = Number(item.store_id);
      if (!storeGroups.has(storeId)) {
        storeGroups.set(storeId, {
          storeId,
          storeName: item.store_name,
          items: [],
          subtotal: 0,
          shippingAmount: 0,
          totalAmount: 0,
        });
      }
      const group = storeGroups.get(storeId)!;
      group.items.push(item);
      group.subtotal = Number(
        (group.subtotal + Number(item.product_price) * Number(item.quantity)).toFixed(2)
      );
    }

    let grandSubtotal = 0;
    let grandShipping = 0;
    for (const group of storeGroups.values()) {
      group.shippingAmount = calculateStoreShipping(group.subtotal);
      group.totalAmount = Number((group.subtotal + group.shippingAmount).toFixed(2));
      grandSubtotal = Number((grandSubtotal + group.subtotal).toFixed(2));
      grandShipping = Number((grandShipping + group.shippingAmount).toFixed(2));
    }
    const grandTotal = Number((grandSubtotal + grandShipping).toFixed(2));

    // 4. Create parent order (Fulfillment starts as PENDING, separate from payment)
    const orderNumber = generateOrderNumber("MRC");
    const [orderRes] = await conn.execute<ResultSetHeader>(
      `INSERT INTO orders
        (order_number, customer_id, address_id, shipping_snapshot_json, subtotal_amount, shipping_amount, total_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      [
        orderNumber,
        customerId,
        resolvedAddressId,
        JSON.stringify(shippingSnapshot),
        grandSubtotal,
        grandShipping,
        grandTotal,
        input.notes?.trim() || null,
      ]
    );
    const parentOrderId = orderRes.insertId;

    // 5. Create store-level order groups, order_items, and decrement stock
    const createdStoreOrders: Array<{
      storeOrderId: number;
      storeId: number;
      totalAmount: number;
    }> = [];

    let storeIndex = 1;
    for (const group of storeGroups.values()) {
      const subOrderNumber = `${orderNumber}-S${storeIndex}`;
      storeIndex += 1;

      const [storeOrderRes] = await conn.execute<ResultSetHeader>(
        `INSERT INTO store_orders
          (order_id, store_id, sub_order_number, subtotal_amount, shipping_amount, total_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`,
        [
          parentOrderId,
          group.storeId,
          subOrderNumber,
          group.subtotal,
          group.shippingAmount,
          group.totalAmount,
        ]
      );
      const storeOrderId = storeOrderRes.insertId;
      createdStoreOrders.push({
        storeOrderId,
        storeId: group.storeId,
        totalAmount: group.totalAmount,
      });

      for (const item of group.items) {
        const unitPrice = Number(item.product_price);
        const qty = Number(item.quantity);
        const lineTotal = Number((unitPrice * qty).toFixed(2));

        await conn.execute<ResultSetHeader>(
          `INSERT INTO order_items
            (order_id, store_order_id, store_id, product_id, product_name, product_image_url, unit_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            parentOrderId,
            storeOrderId,
            group.storeId,
            item.product_id,
            item.product_name,
            item.product_image_url,
            unitPrice,
            qty,
            lineTotal,
          ]
        );

        await conn.execute(
          "UPDATE products SET stock = stock - ? WHERE id = ?",
          [qty, item.product_id]
        );
      }
    }

    // 6. Create PENDING manual payment record (never auto-marked PAID)
    const paymentRef = `PAY-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    const [paymentRes] = await conn.execute<ResultSetHeader>(
      `INSERT INTO payments
        (order_id, payment_method, amount, status, payment_reference, expires_at, is_simulated)
       VALUES (?, ?, ?, 'PENDING', ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0)`,
      [parentOrderId, input.paymentMethod, grandTotal, paymentRef]
    );
    const paymentId = paymentRes.insertId;

    // 7. Create store-level payment verification allocations
    for (const so of createdStoreOrders) {
      await conn.execute<ResultSetHeader>(
        `INSERT INTO store_payment_verifications
          (payment_id, store_order_id, store_id, allocated_amount, verification_status)
         VALUES (?, ?, ?, ?, 'PENDING')`,
        [paymentId, so.storeOrderId, so.storeId, so.totalAmount]
      );
    }

    // 8. Record initial payment history event
    await recordPaymentEvent(conn, {
      paymentId,
      actorUserId: customerId,
      eventType: "PAYMENT_CREATED",
      status: "PENDING",
      title: "Payment Created",
      description: `Payment ${paymentRef} created for $${grandTotal.toFixed(2)}. Awaiting customer payment and proof upload within 24 hours.`,
    });

    // 9. Clear customer cart
    await conn.execute("DELETE FROM cart_items WHERE customer_id = ?", [customerId]);

    await conn.commit();

    return getCustomerOrderById(customerId, parentOrderId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function listCustomerOrders(customerId: number) {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT
      o.id,
      o.order_number,
      o.subtotal_amount,
      o.shipping_amount,
      o.total_amount,
      o.status,
      o.created_at,
      p.id AS payment_id,
      p.payment_method,
      p.status AS payment_status,
      p.payment_reference,
      p.expires_at AS payment_expires_at,
      p.submitted_at AS payment_submitted_at,
      p.verified_at AS payment_verified_at,
      p.rejection_reason AS payment_rejection_reason,
      (SELECT COUNT(*) FROM store_orders so WHERE so.order_id = o.id) AS store_count,
      (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
     FROM orders o
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.customer_id = ?
     ORDER BY o.created_at DESC`,
    [customerId]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    orderNumber: row.order_number,
    subtotalAmount: Number(row.subtotal_amount),
    shippingAmount: Number(row.shipping_amount),
    totalAmount: Number(row.total_amount),
    status: row.status as ParentOrderStatus,
    paymentId: row.payment_id ? Number(row.payment_id) : null,
    paymentMethod: row.payment_method,
    paymentStatus: (row.payment_status || "PENDING") as PaymentStatus,
    paymentReference: row.payment_reference,
    paymentExpiresAt: row.payment_expires_at
      ? new Date(row.payment_expires_at).toISOString()
      : null,
    paymentSubmittedAt: row.payment_submitted_at
      ? new Date(row.payment_submitted_at).toISOString()
      : null,
    paymentVerifiedAt: row.payment_verified_at
      ? new Date(row.payment_verified_at).toISOString()
      : null,
    paymentRejectionReason: row.payment_rejection_reason || null,
    storeCount: Number(row.store_count),
    itemCount: Number(row.item_count),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function getCustomerOrderById(customerId: number, orderId: number) {
  const [orderRows] = await db.query<RowDataPacket[]>(
    `SELECT
      o.*,
      p.id AS payment_id,
      p.payment_method,
      p.status AS payment_status,
      p.payment_reference,
      p.expires_at AS payment_expires_at,
      p.submitted_at AS payment_submitted_at,
      p.verified_at AS payment_verified_at,
      p.rejection_reason AS payment_rejection_reason,
      p.is_simulated,
      p.paid_at
     FROM orders o
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.id = ? AND o.customer_id = ?
     LIMIT 1`,
    [orderId, customerId]
  );

  if (orderRows.length === 0) {
    throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  const order = orderRows[0];

  const [storeOrderRows] = await db.query<RowDataPacket[]>(
    `SELECT
      so.*,
      s.name AS store_name,
      s.slug AS store_slug,
      s.logo_url AS store_logo_url,
      spv.verification_status AS payment_verification_status
     FROM store_orders so
     JOIN stores s ON s.id = so.store_id
     LEFT JOIN store_payment_verifications spv ON spv.store_order_id = so.id
     WHERE so.order_id = ?
     ORDER BY so.id ASC`,
    [orderId]
  );

  const [itemRows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC",
    [orderId]
  );

  const itemsByStoreOrder = new Map<number, Array<Record<string, unknown>>>();
  for (const item of itemRows) {
    const soId = Number(item.store_order_id);
    if (!itemsByStoreOrder.has(soId)) {
      itemsByStoreOrder.set(soId, []);
    }
    itemsByStoreOrder.get(soId)!.push({
      id: Number(item.id),
      productId: Number(item.product_id),
      productName: item.product_name,
      productImageUrl: item.product_image_url,
      unitPrice: Number(item.unit_price),
      quantity: Number(item.quantity),
      lineTotal: Number(item.line_total),
    });
  }

  return {
    id: Number(order.id),
    orderNumber: order.order_number,
    subtotalAmount: Number(order.subtotal_amount),
    shippingAmount: Number(order.shipping_amount),
    totalAmount: Number(order.total_amount),
    status: order.status as ParentOrderStatus,
    notes: order.notes,
    shippingAddress: parseJsonObject<ShippingAddressInput>(order.shipping_snapshot_json),
    payment: {
      id: order.payment_id ? Number(order.payment_id) : null,
      method: order.payment_method,
      status: (order.payment_status || "PENDING") as PaymentStatus,
      paymentReference: order.payment_reference,
      expiresAt: order.payment_expires_at
        ? new Date(order.payment_expires_at).toISOString()
        : null,
      submittedAt: order.payment_submitted_at
        ? new Date(order.payment_submitted_at).toISOString()
        : null,
      verifiedAt: order.payment_verified_at
        ? new Date(order.payment_verified_at).toISOString()
        : null,
      rejectionReason: order.payment_rejection_reason || null,
      isSimulated: Boolean(order.is_simulated),
      paidAt: order.paid_at ? new Date(order.paid_at).toISOString() : null,
    },
    storeOrders: storeOrderRows.map((so) => ({
      id: Number(so.id),
      subOrderNumber: so.sub_order_number,
      status: so.status as StoreOrderStatus,
      paymentVerificationStatus: (so.payment_verification_status || "PENDING") as VerificationStatus,
      subtotalAmount: Number(so.subtotal_amount),
      shippingAmount: Number(so.shipping_amount),
      totalAmount: Number(so.total_amount),
      store: {
        id: Number(so.store_id),
        name: so.store_name,
        slug: so.store_slug,
        logoUrl: so.store_logo_url,
      },
      items: itemsByStoreOrder.get(Number(so.id)) || [],
      createdAt: new Date(so.created_at).toISOString(),
    })),
    createdAt: new Date(order.created_at).toISOString(),
  };
}

export async function listOwnerOrders(
  ownerId: number,
  params: { storeId?: number; status?: string; search?: string }
) {
  const conditions = ["s.owner_id = ?"];
  const values: unknown[] = [ownerId];

  if (params.storeId) {
    conditions.push("so.store_id = ?");
    values.push(params.storeId);
  }
  if (
    params.status &&
    ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].includes(params.status)
  ) {
    conditions.push("so.status = ?");
    values.push(params.status);
  }
  if (params.search?.trim()) {
    conditions.push("(so.sub_order_number LIKE ? OR o.order_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)");
    const term = `%${params.search.trim()}%`;
    values.push(term, term, term, term);
  }

  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT
      so.id,
      so.sub_order_number,
      so.order_id,
      so.store_id,
      so.subtotal_amount,
      so.shipping_amount,
      so.total_amount,
      so.status,
      so.created_at,
      o.order_number,
      s.name AS store_name,
      s.slug AS store_slug,
      u.full_name AS customer_name,
      u.email AS customer_email,
      p.status AS payment_status,
      p.payment_reference,
      spv.id AS verification_id,
      spv.verification_status,
      (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.store_order_id = so.id) AS item_count
     FROM store_orders so
     JOIN stores s ON s.id = so.store_id
     JOIN orders o ON o.id = so.order_id
     JOIN users u ON u.id = o.customer_id
     LEFT JOIN payments p ON p.order_id = o.id
     LEFT JOIN store_payment_verifications spv ON spv.store_order_id = so.id
     WHERE ${conditions.join(" AND ")}
     ORDER BY so.created_at DESC`,
    values
  );

  return rows.map((row) => ({
    id: Number(row.id),
    subOrderNumber: row.sub_order_number,
    orderId: Number(row.order_id),
    orderNumber: row.order_number,
    storeId: Number(row.store_id),
    storeName: row.store_name,
    storeSlug: row.store_slug,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    itemCount: Number(row.item_count),
    subtotalAmount: Number(row.subtotal_amount),
    shippingAmount: Number(row.shipping_amount),
    totalAmount: Number(row.total_amount),
    status: row.status as StoreOrderStatus,
    paymentStatus: (row.payment_status || "PENDING") as PaymentStatus,
    paymentReference: row.payment_reference || null,
    verificationId: row.verification_id ? Number(row.verification_id) : null,
    verificationStatus: (row.verification_status || "PENDING") as VerificationStatus,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function getOwnerOrderDetail(ownerId: number, storeOrderId: number) {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT
      so.*,
      o.order_number,
      o.shipping_snapshot_json,
      o.notes,
      s.name AS store_name,
      s.slug AS store_slug,
      u.id AS customer_id,
      u.full_name AS customer_name,
      u.email AS customer_email,
      p.payment_method,
      p.status AS payment_status,
      p.payment_reference,
      p.verified_at AS payment_verified_at,
      p.is_simulated,
      spv.id AS verification_id,
      spv.verification_status
     FROM store_orders so
     JOIN stores s ON s.id = so.store_id
     JOIN orders o ON o.id = so.order_id
     JOIN users u ON u.id = o.customer_id
     LEFT JOIN payments p ON p.order_id = o.id
     LEFT JOIN store_payment_verifications spv ON spv.store_order_id = so.id
     WHERE so.id = ? AND s.owner_id = ?
     LIMIT 1`,
    [storeOrderId, ownerId]
  );

  if (rows.length === 0) {
    throw new AppError("Order not found or you do not have access to it.", 404, "ORDER_NOT_FOUND");
  }

  const row = rows[0];
  const [itemRows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM order_items WHERE store_order_id = ? ORDER BY id ASC",
    [storeOrderId]
  );

  return {
    id: Number(row.id),
    subOrderNumber: row.sub_order_number,
    orderId: Number(row.order_id),
    orderNumber: row.order_number,
    status: row.status as StoreOrderStatus,
    subtotalAmount: Number(row.subtotal_amount),
    shippingAmount: Number(row.shipping_amount),
    totalAmount: Number(row.total_amount),
    notes: row.notes,
    store: {
      id: Number(row.store_id),
      name: row.store_name,
      slug: row.store_slug,
    },
    customer: {
      id: Number(row.customer_id),
      fullName: row.customer_name,
      email: row.customer_email,
    },
    shippingAddress: parseJsonObject<ShippingAddressInput>(row.shipping_snapshot_json),
    payment: {
      method: row.payment_method,
      status: (row.payment_status || "PENDING") as PaymentStatus,
      paymentReference: row.payment_reference,
      verificationId: row.verification_id ? Number(row.verification_id) : null,
      verificationStatus: (row.verification_status || "PENDING") as VerificationStatus,
      verifiedAt: row.payment_verified_at
        ? new Date(row.payment_verified_at).toISOString()
        : null,
      isSimulated: Boolean(row.is_simulated),
    },
    items: itemRows.map((item) => ({
      id: Number(item.id),
      productId: Number(item.product_id),
      productName: item.product_name,
      productImageUrl: item.product_image_url,
      unitPrice: Number(item.unit_price),
      quantity: Number(item.quantity),
      lineTotal: Number(item.line_total),
    })),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function updateOwnerOrderStatus(
  ownerId: number,
  storeOrderId: number,
  nextStatus: StoreOrderStatus
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT
        so.id,
        so.order_id,
        so.status,
        p.status AS payment_status,
        spv.verification_status
       FROM store_orders so
       JOIN stores s ON s.id = so.store_id
       LEFT JOIN payments p ON p.order_id = so.order_id
       LEFT JOIN store_payment_verifications spv ON spv.store_order_id = so.id
       WHERE so.id = ? AND s.owner_id = ?
       LIMIT 1
       FOR UPDATE`,
      [storeOrderId, ownerId]
    );

    if (rows.length === 0) {
      throw new AppError("Order not found or you do not have access to it.", 404, "ORDER_NOT_FOUND");
    }

    const current = rows[0];
    const previousStatus = current.status as StoreOrderStatus;
    const parentOrderId = Number(current.order_id);

    if (previousStatus === "CANCELLED" && nextStatus !== "CANCELLED") {
      throw new AppError(
        "Cancelled orders cannot be reopened.",
        400,
        "INVALID_STATUS_TRANSITION"
      );
    }

    if (
      ["PROCESSING", "SHIPPED", "DELIVERED"].includes(nextStatus) &&
      current.verification_status !== "APPROVED" &&
      current.payment_status !== "PAID"
    ) {
      throw new AppError(
        "Payment must be verified before processing or shipping this order.",
        400,
        "PAYMENT_NOT_VERIFIED"
      );
    }

    if (previousStatus !== "CANCELLED" && nextStatus === "CANCELLED") {
      const [items] = await conn.query<RowDataPacket[]>(
        "SELECT product_id, quantity FROM order_items WHERE store_order_id = ?",
        [storeOrderId]
      );
      for (const item of items) {
        await conn.execute("UPDATE products SET stock = stock + ? WHERE id = ?", [
          Number(item.quantity),
          Number(item.product_id),
        ]);
      }
    }

    await conn.execute("UPDATE store_orders SET status = ? WHERE id = ?", [
      nextStatus,
      storeOrderId,
    ]);

    const [siblingRows] = await conn.query<RowDataPacket[]>(
      "SELECT status FROM store_orders WHERE order_id = ?",
      [parentOrderId]
    );
    const parentStatus = deriveParentOrderStatus(
      siblingRows.map((r) => r.status as StoreOrderStatus)
    );
    await conn.execute("UPDATE orders SET status = ? WHERE id = ?", [
      parentStatus,
      parentOrderId,
    ]);

    await conn.commit();
    return getOwnerOrderDetail(ownerId, storeOrderId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
