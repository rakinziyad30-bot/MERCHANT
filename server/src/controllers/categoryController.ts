import type { NextFunction, Request, Response } from "express";
import type { RowDataPacket } from "mysql2";
import db from "../config/database.js";

export async function listCategories(_req: Request, res: Response, next: NextFunction) {
  try {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.image_url,
        COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.status = 'ACTIVE'
       GROUP BY c.id
       ORDER BY c.name ASC`
    );

    res.json({
      categories: rows.map((row) => ({
        id: Number(row.id),
        name: row.name,
        slug: row.slug,
        description: row.description,
        imageUrl: row.image_url,
        productCount: Number(row.product_count),
      })),
    });
  } catch (err) {
    next(err);
  }
}
