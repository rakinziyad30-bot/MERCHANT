import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errorHandler.js";
import type { AuthUser, UserRole } from "../models/types.js";

interface UserDbRow extends RowDataPacket {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

const SALT_ROUNDS = 10;

function signToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
  );
}

function mapUser(row: Omit<UserDbRow, "password_hash">): AuthUser {
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<{ token: string; user: AuthUser }> {
  const normalizedEmail = input.email.trim().toLowerCase();

  if (input.role !== "OWNER" && input.role !== "CUSTOMER") {
    throw new AppError("Invalid account role specified.", 400, "INVALID_ROLE");
  }

  const [existing] = await db.query<RowDataPacket[]>(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );

  if (existing.length > 0) {
    throw new AppError("An account with this email already exists.", 409, "EMAIL_EXISTS");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const [result] = await db.execute<ResultSetHeader>(
    "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [input.fullName.trim(), normalizedEmail, passwordHash, input.role]
  );

  const [rows] = await db.query<UserDbRow[]>(
    "SELECT id, full_name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
    [result.insertId]
  );

  const user = mapUser(rows[0]);
  const token = signToken(user);

  return { token, user };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const [rows] = await db.query<UserDbRow[]>(
    "SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const row = rows[0];
  const isPasswordValid = await bcrypt.compare(input.password, row.password_hash);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const user = mapUser(row);
  const token = signToken(user);

  return { token, user };
}
