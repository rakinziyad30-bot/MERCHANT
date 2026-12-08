import type { NextFunction, Request, Response } from "express";
import * as addressService from "../services/addressService.js";
import { addressSchema } from "../utils/validation.js";

export async function listAddresses(req: Request, res: Response, next: NextFunction) {
  try {
    const addresses = await addressService.listUserAddresses(req.user!.id);
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
}

export async function createAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = addressSchema.parse(req.body);
    const address = await addressService.createUserAddress(req.user!.id, parsed);
    res.status(201).json({ address });
  } catch (err) {
    next(err);
  }
}

export async function deleteAddress(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await addressService.deleteUserAddress(
      req.user!.id,
      Number(req.params.id)
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
