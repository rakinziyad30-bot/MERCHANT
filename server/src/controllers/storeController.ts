import type { NextFunction, Request, Response } from "express";
import * as storeService from "../services/storeService.js";
import { createStoreSchema, updateStoreSchema } from "../utils/validation.js";

export async function listPublicStores(req: Request, res: Response, next: NextFunction) {
  try {
    const stores = await storeService.listPublicStores({
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      limit: typeof req.query.limit === "string" ? Number(req.query.limit) : undefined,
    });
    res.json({ stores });
  } catch (err) {
    next(err);
  }
}

export async function getPublicStore(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await storeService.getPublicStoreBySlugOrId(String(req.params.slugOrId));
    res.json({ store });
  } catch (err) {
    next(err);
  }
}

export async function listOwnerStores(req: Request, res: Response, next: NextFunction) {
  try {
    const stores = await storeService.listOwnerStores(req.user!.id);
    res.json({ stores });
  } catch (err) {
    next(err);
  }
}

export async function getOwnerStore(req: Request, res: Response, next: NextFunction) {
  try {
    const store = await storeService.getOwnerStoreById(
      req.user!.id,
      Number(req.params.storeId)
    );
    res.json({ store });
  } catch (err) {
    next(err);
  }
}

export async function createOwnerStore(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createStoreSchema.parse(req.body);
    const store = await storeService.createStore(req.user!.id, parsed);
    res.status(201).json({ store });
  } catch (err) {
    next(err);
  }
}

export async function updateOwnerStore(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateStoreSchema.parse(req.body);
    const store = await storeService.updateStore(
      req.user!.id,
      Number(req.params.storeId),
      parsed
    );
    res.json({ store });
  } catch (err) {
    next(err);
  }
}

export async function deleteOwnerStore(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await storeService.deleteStore(req.user!.id, Number(req.params.storeId));
    res.json(result);
  } catch (err) {
    next(err);
  }
}
