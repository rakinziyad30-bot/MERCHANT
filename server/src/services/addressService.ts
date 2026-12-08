import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";
import type { ShippingAddressInput } from "../models/types.js";

interface AddressRow extends RowDataPacket {
  id: number;
  user_id: number;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  province: string;
  postal_code: string;
  country: string;
  is_default: number;
  created_at: Date;
}

function mapAddress(row: AddressRow) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    recipientName: row.recipient_name,
    phone: row.phone,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    province: row.province,
    postalCode: row.postal_code,
    country: row.country,
    isDefault: Boolean(row.is_default),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function listUserAddresses(userId: number) {
  const [rows] = await db.query<AddressRow[]>(
    "SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC",
    [userId]
  );
  return rows.map(mapAddress);
}

export async function createUserAddress(
  userId: number,
  input: ShippingAddressInput & { isDefault?: boolean }
) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    if (input.isDefault) {
      await conn.execute("UPDATE addresses SET is_default = 0 WHERE user_id = ?", [userId]);
    }

    const [result] = await conn.execute<ResultSetHeader>(
      `INSERT INTO addresses
        (user_id, recipient_name, phone, address_line1, address_line2, city, province, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        input.recipientName.trim(),
        input.phone.trim(),
        input.addressLine1.trim(),
        input.addressLine2?.trim() || null,
        input.city.trim(),
        input.province.trim(),
        input.postalCode.trim(),
        input.country.trim(),
        input.isDefault ? 1 : 0,
      ]
    );

    await conn.commit();

    const [rows] = await db.query<AddressRow[]>(
      "SELECT * FROM addresses WHERE id = ? LIMIT 1",
      [result.insertId]
    );
    return mapAddress(rows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteUserAddress(userId: number, addressId: number) {
  const [result] = await db.execute<ResultSetHeader>(
    "DELETE FROM addresses WHERE id = ? AND user_id = ?",
    [addressId, userId]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Address not found.", 404, "ADDRESS_NOT_FOUND");
  }
  return { deleted: true };
}
