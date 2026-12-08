import fs from "node:fs";
import path from "node:path";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import db from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";
import { PROOFS_DIR } from "../middleware/upload.js";
import type {
  AuthUser,
  PaymentMethod,
  PaymentStatus,
  VerificationStatus,
} from "../models/types.js";

export interface PaymentInstructions {
  methodLabel: string;
  accountTitle: string;
  accountNumber: string;
  bankOrProvider: string;
  memoCode: string;
  steps: string[];
}

export function buildPaymentInstructions(
  method: PaymentMethod,
  paymentReference: string,
  amount: number
): PaymentInstructions {
  const formattedAmount = `$${amount.toFixed(2)}`;
  switch (method) {
    case "VIRTUAL_ACCOUNT":
      return {
        methodLabel: "Virtual Account Transfer",
        bankOrProvider: "MERCHANT Clearing Bank (VA)",
        accountTitle: "MERCHANT Escrow Clearing",
        accountNumber: `8800-${paymentReference.replace(/[^A-Z0-9]/g, "").slice(-10)}`,
        memoCode: paymentReference,
        steps: [
          `Select Virtual Account Transfer in your banking app.`,
          `Enter Virtual Account number and verify the exact amount of ${formattedAmount}.`,
          `Complete the transfer and save your confirmation receipt.`,
          `Upload the receipt (JPG, PNG, WEBP, or PDF, max 5 MB) below to submit for owner verification.`,
        ],
      };
    case "EWALLET_MANUAL":
      return {
        methodLabel: "E-Wallet Manual Transfer",
        bankOrProvider: "MERCHANT Pay / Instant Wallet",
        accountTitle: "MERCHANT Studio Commerce",
        accountNumber: "+1-800-555-0194",
        memoCode: paymentReference,
        steps: [
          `Open your e-wallet app and initiate a transfer to +1-800-555-0194.`,
          `Transfer the exact total of ${formattedAmount} and include reference ${paymentReference} in the note.`,
          `Take a screenshot or export the transaction PDF.`,
          `Upload your payment proof below so the store owner(s) can verify it.`,
        ],
      };
    case "BANK_TRANSFER":
    default:
      return {
        methodLabel: "Manual Bank Transfer",
        bankOrProvider: "Mercury Business Checking",
        accountTitle: "MERCHANT Marketplace Escrow LLC",
        accountNumber: "4092-8810-3349",
        memoCode: paymentReference,
        steps: [
          `Send a wire or ACH/bank transfer of ${formattedAmount} to Mercury Business Checking (Acct: 4092-8810-3349).`,
          `Include your payment reference "${paymentReference}" in the transfer memo/description.`,
          `Download or photograph your bank transfer receipt.`,
          `Upload the receipt below and click "SUBMIT PAYMENT PROOF".`,
        ],
      };
  }
}

export async function recordPaymentEvent(
  executor: PoolConnection | typeof db,
  input: {
    paymentId: number;
    storeId?: number | null;
    actorUserId?: number | null;
    eventType: string;
    status: string;
    title: string;
    description?: string | null;
    rejectionReason?: string | null;
  }
): Promise<void> {
  await executor.execute<ResultSetHeader>(
    `INSERT INTO payment_events
      (payment_id, store_id, actor_user_id, event_type, status, title, description, rejection_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.paymentId,
      input.storeId ?? null,
      input.actorUserId ?? null,
      input.eventType,
      input.status,
      input.title,
      input.description ?? null,
      input.rejectionReason ?? null,
    ]
  );
}

async function expirePaymentIfStale(paymentId: number): Promise<void> {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT id, status, expires_at, payment_reference
       FROM payments
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [paymentId]
    );
    if (rows.length > 0) {
      const p = rows[0];
      if (
        p.status === "PENDING" &&
        p.expires_at &&
        new Date(p.expires_at).getTime() <= Date.now()
      ) {
        await conn.execute("UPDATE payments SET status = 'EXPIRED' WHERE id = ?", [paymentId]);
        await recordPaymentEvent(conn, {
          paymentId,
          eventType: "PAYMENT_EXPIRED",
          status: "EXPIRED",
          title: "Payment Window Expired",
          description: `Payment ${p.payment_reference} expired before payment proof was submitted.`,
        });
      }
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

function mapProofRow(row: RowDataPacket) {
  return {
    id: Number(row.id),
    paymentId: Number(row.payment_id),
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    fileSize: Number(row.file_size),
    notes: row.notes || null,
    uploadedAt: new Date(row.uploaded_at).toISOString(),
    verificationStatus: row.verification_status as VerificationStatus,
    rejectionReason: row.rejection_reason || null,
    verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : null,
    fileUrl: `/api/payments/proofs/${row.id}/file`,
  };
}

function mapEventRow(row: RowDataPacket) {
  return {
    id: Number(row.id),
    paymentId: Number(row.payment_id),
    storeId: row.store_id !== null ? Number(row.store_id) : null,
    storeName: row.store_name || null,
    actorName: row.actor_name || null,
    eventType: row.event_type,
    status: row.status,
    title: row.title,
    description: row.description || null,
    rejectionReason: row.rejection_reason || null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function getCustomerPaymentByOrderId(customerId: number, orderId: number) {
  const [orderRows] = await db.query<RowDataPacket[]>(
    `SELECT
      o.id AS order_id,
      o.order_number,
      o.status AS order_status,
      o.subtotal_amount,
      o.shipping_amount,
      o.total_amount,
      o.created_at AS order_created_at,
      p.id AS payment_id,
      p.payment_method,
      p.amount,
      p.status AS payment_status,
      p.payment_reference,
      p.expires_at,
      p.submitted_at,
      p.verified_at,
      p.rejection_reason,
      p.created_at AS payment_created_at
     FROM orders o
     JOIN payments p ON p.order_id = o.id
     WHERE o.id = ? AND o.customer_id = ?
     LIMIT 1`,
    [orderId, customerId]
  );

  if (orderRows.length === 0) {
    throw new AppError("Order payment not found.", 404, "PAYMENT_NOT_FOUND");
  }

  const paymentId = Number(orderRows[0].payment_id);
  await expirePaymentIfStale(paymentId);

  // Re-fetch in case status transitioned to EXPIRED
  const [freshRows] = await db.query<RowDataPacket[]>(
    `SELECT
      o.id AS order_id,
      o.order_number,
      o.status AS order_status,
      o.subtotal_amount,
      o.shipping_amount,
      o.total_amount,
      o.created_at AS order_created_at,
      p.id AS payment_id,
      p.payment_method,
      p.amount,
      p.status AS payment_status,
      p.payment_reference,
      p.expires_at,
      p.submitted_at,
      p.verified_at,
      p.rejection_reason,
      p.created_at AS payment_created_at
     FROM orders o
     JOIN payments p ON p.order_id = o.id
     WHERE o.id = ? AND o.customer_id = ?
     LIMIT 1`,
    [orderId, customerId]
  );
  const row = freshRows[0];

  const [allocRows] = await db.query<RowDataPacket[]>(
    `SELECT
      spv.*,
      so.sub_order_number,
      so.status AS fulfillment_status,
      s.name AS store_name,
      s.slug AS store_slug
     FROM store_payment_verifications spv
     JOIN store_orders so ON so.id = spv.store_order_id
     JOIN stores s ON s.id = spv.store_id
     WHERE spv.payment_id = ?
     ORDER BY spv.id ASC`,
    [paymentId]
  );

  const [proofRows] = await db.query<RowDataPacket[]>(
    `SELECT * FROM payment_proofs WHERE payment_id = ? ORDER BY uploaded_at DESC, id DESC`,
    [paymentId]
  );

  const [eventRows] = await db.query<RowDataPacket[]>(
    `SELECT
      pe.*,
      s.name AS store_name,
      u.full_name AS actor_name
     FROM payment_events pe
     LEFT JOIN stores s ON s.id = pe.store_id
     LEFT JOIN users u ON u.id = pe.actor_user_id
     WHERE pe.payment_id = ?
     ORDER BY pe.created_at ASC, pe.id ASC`,
    [paymentId]
  );

  const method = row.payment_method as PaymentMethod;
  const amount = Number(row.amount);

  return {
    id: paymentId,
    orderId: Number(row.order_id),
    orderNumber: row.order_number,
    orderStatus: row.order_status,
    paymentReference: row.payment_reference,
    paymentMethod: method,
    amount,
    status: row.payment_status as PaymentStatus,
    expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : null,
    rejectionReason: row.rejection_reason || null,
    createdAt: new Date(row.payment_created_at).toISOString(),
    instructions: buildPaymentInstructions(method, row.payment_reference, amount),
    storeAllocations: allocRows.map((a) => ({
      id: Number(a.id),
      storeOrderId: Number(a.store_order_id),
      subOrderNumber: a.sub_order_number,
      storeId: Number(a.store_id),
      storeName: a.store_name,
      storeSlug: a.store_slug,
      allocatedAmount: Number(a.allocated_amount),
      verificationStatus: a.verification_status as VerificationStatus,
      fulfillmentStatus: a.fulfillment_status,
      rejectionReason: a.rejection_reason || null,
      verifiedAt: a.verified_at ? new Date(a.verified_at).toISOString() : null,
    })),
    proofs: proofRows.map(mapProofRow),
    history: eventRows.map(mapEventRow),
  };
}

export async function submitCustomerPaymentProof(
  customerId: number,
  orderId: number,
  file: Express.Multer.File,
  notes?: string | null
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT p.id, p.status, p.expires_at, p.payment_reference, o.order_number
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       WHERE o.id = ? AND o.customer_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderId, customerId]
    );

    if (rows.length === 0) {
      throw new AppError("Order payment not found.", 404, "PAYMENT_NOT_FOUND");
    }

    const payment = rows[0];
    const paymentId = Number(payment.id);

    if (
      payment.status === "PENDING" &&
      payment.expires_at &&
      new Date(payment.expires_at).getTime() <= Date.now()
    ) {
      await conn.execute("UPDATE payments SET status = 'EXPIRED' WHERE id = ?", [paymentId]);
      await recordPaymentEvent(conn, {
        paymentId,
        eventType: "PAYMENT_EXPIRED",
        status: "EXPIRED",
        title: "Payment Window Expired",
        description: `Payment ${payment.payment_reference} expired before proof submission.`,
      });
      await conn.commit();
      throw new AppError(
        "This payment window has expired. Please place a new order.",
        400,
        "PAYMENT_EXPIRED"
      );
    }

    if (payment.status === "PAID") {
      throw new AppError("This payment has already been verified and paid.", 400, "ALREADY_PAID");
    }
    if (payment.status === "EXPIRED") {
      throw new AppError("This payment has expired and can no longer accept proofs.", 400, "PAYMENT_EXPIRED");
    }
    if (payment.status === "REFUNDED") {
      throw new AppError("Refunded payments cannot accept new proofs.", 400, "PAYMENT_REFUNDED");
    }

    const storedFilename = path.basename(file.filename);
    await conn.execute<ResultSetHeader>(
      `INSERT INTO payment_proofs
        (payment_id, file_path, original_filename, mime_type, file_size, notes, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, 'VERIFYING')`,
      [
        paymentId,
        storedFilename,
        file.originalname.slice(0, 255),
        file.mimetype,
        file.size,
        notes?.trim() || null,
      ]
    );

    await conn.execute(
      `UPDATE payments
       SET status = 'VERIFYING',
           submitted_at = NOW(),
           rejection_reason = NULL
       WHERE id = ?`,
      [paymentId]
    );

    // Move non-approved store allocations to VERIFYING; keep already APPROVED store allocations intact
    await conn.execute(
      `UPDATE store_payment_verifications
       SET verification_status = 'VERIFYING',
           rejection_reason = NULL
       WHERE payment_id = ? AND verification_status <> 'APPROVED'`,
      [paymentId]
    );

    await recordPaymentEvent(conn, {
      paymentId,
      actorUserId: customerId,
      eventType: "PROOF_SUBMITTED",
      status: "VERIFYING",
      title: payment.status === "REJECTED" ? "Payment Proof Resubmitted" : "Payment Proof Submitted",
      description: `Uploaded ${file.originalname} for manual store verification.${
        notes?.trim() ? ` Note: ${notes.trim()}` : ""
      }`,
    });

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    // Clean up orphaned file if DB transaction failed
    if (file?.path && fs.existsSync(file.path)) {
      fs.unlink(file.path, () => {});
    }
    throw err;
  } finally {
    conn.release();
  }

  return getCustomerPaymentByOrderId(customerId, orderId);
}

export async function getAuthorizedProofFile(user: AuthUser, proofId: number) {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT
      pp.id,
      pp.file_path,
      pp.original_filename,
      pp.mime_type,
      o.customer_id
     FROM payment_proofs pp
     JOIN payments p ON p.id = pp.payment_id
     JOIN orders o ON o.id = p.order_id
     WHERE pp.id = ?
     LIMIT 1`,
    [proofId]
  );

  if (rows.length === 0) {
    throw new AppError("Payment proof not found.", 404, "PROOF_NOT_FOUND");
  }

  const proof = rows[0];

  if (user.role === "CUSTOMER") {
    if (Number(proof.customer_id) !== user.id) {
      throw new AppError("You do not have permission to view this proof.", 403, "FORBIDDEN");
    }
  } else if (user.role === "OWNER") {
    const [ownerMatch] = await db.query<RowDataPacket[]>(
      `SELECT spv.id
       FROM payment_proofs pp
       JOIN store_payment_verifications spv ON spv.payment_id = pp.payment_id
       JOIN stores s ON s.id = spv.store_id
       WHERE pp.id = ? AND s.owner_id = ?
       LIMIT 1`,
      [proofId, user.id]
    );
    if (ownerMatch.length === 0) {
      throw new AppError("You do not have permission to view this proof.", 403, "FORBIDDEN");
    }
  }

  const safeName = path.basename(proof.file_path);
  const absolutePath = path.resolve(PROOFS_DIR, safeName);
  if (!absolutePath.startsWith(PROOFS_DIR) || !fs.existsSync(absolutePath)) {
    throw new AppError("Uploaded proof file is missing on server.", 404, "FILE_MISSING");
  }

  return {
    absolutePath,
    mimeType: proof.mime_type as string,
    originalFilename: proof.original_filename as string,
  };
}

export async function listOwnerPaymentVerifications(
  ownerId: number,
  params: { status?: string; storeId?: number; search?: string }
) {
  const [summaryRows] = await db.query<RowDataPacket[]>(
    `SELECT
      SUM(CASE WHEN spv.verification_status IN ('PENDING', 'VERIFYING') AND p.status <> 'EXPIRED' THEN 1 ELSE 0 END) AS pending_count,
      SUM(CASE WHEN spv.verification_status = 'VERIFYING' THEN 1 ELSE 0 END) AS verifying_count,
      SUM(CASE WHEN spv.verification_status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_count,
      SUM(CASE WHEN spv.verification_status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_count,
      COALESCE(SUM(CASE WHEN spv.verification_status = 'APPROVED' THEN spv.allocated_amount ELSE 0 END), 0) AS total_verified_amount
     FROM store_payment_verifications spv
     JOIN stores s ON s.id = spv.store_id
     JOIN payments p ON p.id = spv.payment_id
     WHERE s.owner_id = ?`,
    [ownerId]
  );

  const sRow = summaryRows[0] || {};

  const conditions = ["s.owner_id = ?"];
  const values: unknown[] = [ownerId];

  if (params.storeId) {
    conditions.push("spv.store_id = ?");
    values.push(params.storeId);
  }
  if (
    params.status &&
    ["PENDING", "VERIFYING", "APPROVED", "REJECTED"].includes(params.status)
  ) {
    conditions.push("spv.verification_status = ?");
    values.push(params.status);
  }
  if (params.search?.trim()) {
    conditions.push(
      "(o.order_number LIKE ? OR so.sub_order_number LIKE ? OR p.payment_reference LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)"
    );
    const term = `%${params.search.trim()}%`;
    values.push(term, term, term, term, term);
  }

  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT
      spv.id AS verification_id,
      spv.payment_id,
      spv.store_order_id,
      spv.store_id,
      spv.allocated_amount,
      spv.verification_status,
      spv.rejection_reason,
      spv.verified_at,
      spv.created_at,
      so.sub_order_number,
      so.status AS fulfillment_status,
      s.name AS store_name,
      o.id AS order_id,
      o.order_number,
      o.total_amount AS parent_total_amount,
      u.full_name AS customer_name,
      u.email AS customer_email,
      p.payment_method,
      p.payment_reference,
      p.status AS parent_payment_status,
      p.submitted_at,
      p.expires_at,
      (SELECT COUNT(*) FROM store_payment_verifications spv2 WHERE spv2.payment_id = p.id) AS store_allocation_count,
      (SELECT COUNT(*) FROM payment_proofs pp WHERE pp.payment_id = p.id) AS proof_count
     FROM store_payment_verifications spv
     JOIN store_orders so ON so.id = spv.store_order_id
     JOIN stores s ON s.id = spv.store_id
     JOIN payments p ON p.id = spv.payment_id
     JOIN orders o ON o.id = p.order_id
     JOIN users u ON u.id = o.customer_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY
       CASE spv.verification_status
         WHEN 'VERIFYING' THEN 0
         WHEN 'PENDING' THEN 1
         WHEN 'REJECTED' THEN 2
         WHEN 'APPROVED' THEN 3
       END,
       COALESCE(p.submitted_at, spv.created_at) DESC`,
    values
  );

  return {
    metrics: {
      pendingCount: Number(sRow.pending_count || 0),
      verifyingCount: Number(sRow.verifying_count || 0),
      approvedCount: Number(sRow.approved_count || 0),
      rejectedCount: Number(sRow.rejected_count || 0),
      totalVerifiedAmount: Number(sRow.total_verified_amount || 0),
    },
    verifications: rows.map((row) => ({
      id: Number(row.verification_id),
      paymentId: Number(row.payment_id),
      storeOrderId: Number(row.store_order_id),
      storeId: Number(row.store_id),
      storeName: row.store_name,
      orderId: Number(row.order_id),
      orderNumber: row.order_number,
      subOrderNumber: row.sub_order_number,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      allocatedAmount: Number(row.allocated_amount),
      parentTotalAmount: Number(row.parent_total_amount),
      isMultiStore: Number(row.store_allocation_count) > 1,
      storeAllocationCount: Number(row.store_allocation_count),
      paymentMethod: row.payment_method as PaymentMethod,
      paymentReference: row.payment_reference,
      parentPaymentStatus: row.parent_payment_status as PaymentStatus,
      verificationStatus: row.verification_status as VerificationStatus,
      fulfillmentStatus: row.fulfillment_status,
      rejectionReason: row.rejection_reason || null,
      proofCount: Number(row.proof_count),
      submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
      verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : null,
      expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
      createdAt: new Date(row.created_at).toISOString(),
    })),
  };
}

export async function getOwnerPaymentVerificationDetail(
  ownerId: number,
  verificationId: number
) {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT
      spv.*,
      so.sub_order_number,
      so.status AS fulfillment_status,
      so.subtotal_amount AS store_subtotal,
      so.shipping_amount AS store_shipping,
      s.name AS store_name,
      s.slug AS store_slug,
      o.id AS order_id,
      o.order_number,
      o.total_amount AS parent_total_amount,
      o.created_at AS order_created_at,
      u.id AS customer_id,
      u.full_name AS customer_name,
      u.email AS customer_email,
      p.payment_method,
      p.payment_reference,
      p.status AS parent_payment_status,
      p.submitted_at,
      p.expires_at,
      p.verified_at AS parent_verified_at,
      verifier.full_name AS verified_by_name
     FROM store_payment_verifications spv
     JOIN store_orders so ON so.id = spv.store_order_id
     JOIN stores s ON s.id = spv.store_id
     JOIN payments p ON p.id = spv.payment_id
     JOIN orders o ON o.id = p.order_id
     JOIN users u ON u.id = o.customer_id
     LEFT JOIN users verifier ON verifier.id = spv.verified_by
     WHERE spv.id = ? AND s.owner_id = ?
     LIMIT 1`,
    [verificationId, ownerId]
  );

  if (rows.length === 0) {
    throw new AppError(
      "Payment verification record not found or you do not have permission.",
      404,
      "VERIFICATION_NOT_FOUND"
    );
  }

  const row = rows[0];
  const paymentId = Number(row.payment_id);

  const [itemRows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM order_items WHERE store_order_id = ? ORDER BY id ASC",
    [row.store_order_id]
  );

  const [proofRows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM payment_proofs WHERE payment_id = ? ORDER BY uploaded_at DESC, id DESC",
    [paymentId]
  );

  const [siblingRows] = await db.query<RowDataPacket[]>(
    `SELECT spv.id, spv.store_id, s.name AS store_name, spv.allocated_amount, spv.verification_status
     FROM store_payment_verifications spv
     JOIN stores s ON s.id = spv.store_id
     WHERE spv.payment_id = ?
     ORDER BY spv.id ASC`,
    [paymentId]
  );

  const [eventRows] = await db.query<RowDataPacket[]>(
    `SELECT pe.*, s.name AS store_name, u.full_name AS actor_name
     FROM payment_events pe
     LEFT JOIN stores s ON s.id = pe.store_id
     LEFT JOIN users u ON u.id = pe.actor_user_id
     WHERE pe.payment_id = ?
     ORDER BY pe.created_at ASC, pe.id ASC`,
    [paymentId]
  );

  return {
    id: Number(row.id),
    paymentId,
    storeOrderId: Number(row.store_order_id),
    orderId: Number(row.order_id),
    orderNumber: row.order_number,
    subOrderNumber: row.sub_order_number,
    fulfillmentStatus: row.fulfillment_status,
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
    allocatedAmount: Number(row.allocated_amount),
    storeSubtotal: Number(row.store_subtotal),
    storeShipping: Number(row.store_shipping),
    parentTotalAmount: Number(row.parent_total_amount),
    paymentMethod: row.payment_method as PaymentMethod,
    paymentReference: row.payment_reference,
    parentPaymentStatus: row.parent_payment_status as PaymentStatus,
    verificationStatus: row.verification_status as VerificationStatus,
    rejectionReason: row.rejection_reason || null,
    verifiedByName: row.verified_by_name || null,
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : null,
    expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
    orderCreatedAt: new Date(row.order_created_at).toISOString(),
    items: itemRows.map((item) => ({
      id: Number(item.id),
      productName: item.product_name,
      unitPrice: Number(item.unit_price),
      quantity: Number(item.quantity),
      lineTotal: Number(item.line_total),
    })),
    proofs: proofRows.map(mapProofRow),
    allStoreAllocations: siblingRows.map((s) => ({
      id: Number(s.id),
      storeId: Number(s.store_id),
      storeName: s.store_name,
      allocatedAmount: Number(s.allocated_amount),
      verificationStatus: s.verification_status as VerificationStatus,
    })),
    history: eventRows.map(mapEventRow),
  };
}

export async function approveOwnerPaymentVerification(
  ownerId: number,
  verificationId: number
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT
        spv.id,
        spv.payment_id,
        spv.store_id,
        spv.allocated_amount,
        spv.verification_status,
        s.name AS store_name,
        p.status AS parent_payment_status,
        p.payment_reference
       FROM store_payment_verifications spv
       JOIN stores s ON s.id = spv.store_id
       JOIN payments p ON p.id = spv.payment_id
       WHERE spv.id = ? AND s.owner_id = ?
       LIMIT 1
       FOR UPDATE`,
      [verificationId, ownerId]
    );

    if (rows.length === 0) {
      throw new AppError(
        "Payment verification record not found or you do not own this store.",
        403,
        "VERIFICATION_FORBIDDEN"
      );
    }

    const rec = rows[0];
    const paymentId = Number(rec.payment_id);

    if (rec.verification_status === "APPROVED" || rec.parent_payment_status === "PAID") {
      throw new AppError(
        "This store payment allocation has already been approved.",
        409,
        "DUPLICATE_APPROVAL"
      );
    }

    if (rec.parent_payment_status === "EXPIRED" || rec.parent_payment_status === "REFUNDED") {
      throw new AppError(
        `Cannot approve a payment with status ${rec.parent_payment_status}.`,
        400,
        "INVALID_PAYMENT_STATE"
      );
    }

    const [proofRows] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM payment_proofs WHERE payment_id = ? ORDER BY uploaded_at DESC, id DESC LIMIT 1",
      [paymentId]
    );

    if (proofRows.length === 0 || rec.verification_status === "PENDING") {
      throw new AppError(
        "Cannot approve payment before the customer submits payment proof.",
        400,
        "PROOF_REQUIRED"
      );
    }

    if (rec.verification_status === "REJECTED") {
      throw new AppError(
        "This submission was rejected. Wait for the customer to upload a new payment proof.",
        400,
        "AWAITING_RESUBMISSION"
      );
    }

    const latestProofId = Number(proofRows[0].id);

    await conn.execute(
      `UPDATE store_payment_verifications
       SET verification_status = 'APPROVED',
           rejection_reason = NULL,
           verified_by = ?,
           verified_at = NOW()
       WHERE id = ?`,
      [ownerId, verificationId]
    );

    await recordPaymentEvent(conn, {
      paymentId,
      storeId: Number(rec.store_id),
      actorUserId: ownerId,
      eventType: "STORE_APPROVED",
      status: "APPROVED",
      title: `Store Payment Verified (${rec.store_name})`,
      description: `Verified allocated amount of $${Number(rec.allocated_amount).toFixed(2)} for ${rec.store_name}.`,
    });

    // Check if ALL store allocations for this parent payment are now APPROVED
    const [pendingSiblingRows] = await conn.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS remaining
       FROM store_payment_verifications
       WHERE payment_id = ? AND verification_status <> 'APPROVED'`,
      [paymentId]
    );

    const remaining = Number(pendingSiblingRows[0]?.remaining || 0);

    if (remaining === 0) {
      await conn.execute(
        `UPDATE payments
         SET status = 'PAID',
             paid_at = NOW(),
             verified_at = NOW(),
             verified_by = ?,
             rejection_reason = NULL
         WHERE id = ?`,
        [ownerId, paymentId]
      );

      await conn.execute(
        `UPDATE payment_proofs
         SET verification_status = 'APPROVED',
             rejection_reason = NULL,
             verified_by = ?,
             verified_at = NOW()
         WHERE id = ?`,
        [ownerId, latestProofId]
      );

      await recordPaymentEvent(conn, {
        paymentId,
        actorUserId: ownerId,
        eventType: "PAYMENT_VERIFIED",
        status: "PAID",
        title: "Payment Verified",
        description: `All store allocations verified. Payment ${rec.payment_reference} is now PAID. Orders remain in fulfillment PENDING until processed by store owners.`,
      });
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return getOwnerPaymentVerificationDetail(ownerId, verificationId);
}

export async function rejectOwnerPaymentVerification(
  ownerId: number,
  verificationId: number,
  rejectionReason: string
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT
        spv.id,
        spv.payment_id,
        spv.store_id,
        spv.verification_status,
        s.name AS store_name,
        p.status AS parent_payment_status,
        p.payment_reference
       FROM store_payment_verifications spv
       JOIN stores s ON s.id = spv.store_id
       JOIN payments p ON p.id = spv.payment_id
       WHERE spv.id = ? AND s.owner_id = ?
       LIMIT 1
       FOR UPDATE`,
      [verificationId, ownerId]
    );

    if (rows.length === 0) {
      throw new AppError(
        "Payment verification record not found or you do not own this store.",
        403,
        "VERIFICATION_FORBIDDEN"
      );
    }

    const rec = rows[0];
    const paymentId = Number(rec.payment_id);

    if (rec.verification_status === "APPROVED" || rec.parent_payment_status === "PAID") {
      throw new AppError(
        "Approved or paid payments cannot be rejected.",
        400,
        "ALREADY_APPROVED"
      );
    }

    const [proofRows] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM payment_proofs WHERE payment_id = ? ORDER BY uploaded_at DESC, id DESC LIMIT 1",
      [paymentId]
    );

    if (proofRows.length === 0 || rec.verification_status === "PENDING") {
      throw new AppError(
        "Cannot reject before the customer submits a payment proof.",
        400,
        "PROOF_REQUIRED"
      );
    }

    const cleanReason = rejectionReason.trim();
    const latestProofId = Number(proofRows[0].id);

    await conn.execute(
      `UPDATE store_payment_verifications
       SET verification_status = 'REJECTED',
           rejection_reason = ?,
           verified_by = ?,
           verified_at = NOW()
       WHERE id = ?`,
      [cleanReason, ownerId, verificationId]
    );

    await conn.execute(
      `UPDATE payment_proofs
       SET verification_status = 'REJECTED',
           rejection_reason = ?,
           verified_by = ?,
           verified_at = NOW()
       WHERE id = ?`,
      [cleanReason, ownerId, latestProofId]
    );

    await conn.execute(
      `UPDATE payments
       SET status = 'REJECTED',
           rejection_reason = ?,
           verified_by = ?,
           verified_at = NOW()
       WHERE id = ?`,
      [cleanReason, ownerId, paymentId]
    );

    await recordPaymentEvent(conn, {
      paymentId,
      storeId: Number(rec.store_id),
      actorUserId: ownerId,
      eventType: "PAYMENT_REJECTED",
      status: "REJECTED",
      title: `Payment Proof Rejected (${rec.store_name})`,
      description: `Store owner requested a valid payment proof resubmission for ${rec.payment_reference}.`,
      rejectionReason: cleanReason,
    });

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return getOwnerPaymentVerificationDetail(ownerId, verificationId);
}
