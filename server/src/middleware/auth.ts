import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import db from "../config/database.js";
import type { AuthUser, JwtPayload, UserRole } from "../models/types.js";
import { AppError } from "./errorHandler.js";
import type { RowDataPacket } from "mysql2";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface UserRow extends RowDataPacket {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: Date;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

export async function authenticateJWT(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError("Authentication required. Please log in.", 401, "UNAUTHORIZED");
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret) as unknown as JwtPayload;
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new AppError("Your session has expired. Please log in again.", 401, "TOKEN_EXPIRED");
      }
      throw new AppError("Invalid authentication token.", 401, "INVALID_TOKEN");
    }

    const [rows] = await db.query<UserRow[]>(
      "SELECT id, full_name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
      [decoded.sub]
    );

    if (rows.length === 0) {
      throw new AppError("Account no longer exists.", 401, "ACCOUNT_NOT_FOUND");
    }

    const userRow = rows[0];
    req.user = {
      id: Number(userRow.id),
      fullName: userRow.full_name,
      email: userRow.email,
      role: userRow.role,
      createdAt: new Date(userRow.created_at).toISOString(),
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required.", 401, "UNAUTHORIZED"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. This action requires ${allowedRoles.join(" or ")} permissions.`,
          403,
          "FORBIDDEN"
        )
      );
      return;
    }
    next();
  };
}
