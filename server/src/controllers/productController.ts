import type { NextFunction, Request, Response } from "express";
import * as productService from "../services/productService.js";
import { createProductSchema, updateProductSchema } from "../utils/validation.js";

export async function listPublicProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productService.listPublicProducts({
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      category: typeof req.query.category === "string" ? req.query.category : undefined,
      store: typeof req.query.store === "string" ? req.query.store : undefined,
      featured: req.query.featured === "true",
      sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
      page: typeof req.query.page === "string" ? Number(req.query.page) : undefined,
      limit: typeof req.query.limit === "string" ? Number(req.query.limit) : undefined,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getPublicProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.getPublicProductById(Number(req.params.id));
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function listOwnerProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const products = await productService.listOwnerProducts(req.user!.id, {
      storeId: typeof req.query.storeId === "string" && req.query.storeId ? Number(req.query.storeId) : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      search: typeof req.query.search === "string" ? req.query.search : undefined,
    });
    res.json({ products });
  } catch (err) {
    next(err);
  }
}

export async function createOwnerProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createProductSchema.parse(req.body);
    const product = await productService.createProduct(req.user!.id, parsed);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
}

export async function updateOwnerProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateProductSchema.parse(req.body);
    const product = await productService.updateProduct(
      req.user!.id,
      Number(req.params.productId),
      parsed
    );
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function deleteOwnerProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productService.deleteProduct(
      req.user!.id,
      Number(req.params.productId)
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
