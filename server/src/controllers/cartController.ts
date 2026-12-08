import type { NextFunction, Request, Response } from "express";
import * as cartService from "../services/cartService.js";
import { addToCartSchema, updateCartItemSchema } from "../utils/validation.js";

export async function getCart(req: Request, res: Response, next: NextFunction) {
  try {
    const cart = await cartService.getCustomerCart(req.user!.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
}

export async function addCartItem(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = addToCartSchema.parse(req.body);
    const cart = await cartService.addCartItem(
      req.user!.id,
      parsed.productId,
      parsed.quantity
    );
    res.status(201).json(cart);
  } catch (err) {
    next(err);
  }
}

export async function updateCartItem(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateCartItemSchema.parse(req.body);
    const cart = await cartService.updateCartItemQuantity(
      req.user!.id,
      Number(req.params.itemId),
      parsed.quantity
    );
    res.json(cart);
  } catch (err) {
    next(err);
  }
}

export async function removeCartItem(req: Request, res: Response, next: NextFunction) {
  try {
    const cart = await cartService.removeCartItem(
      req.user!.id,
      Number(req.params.itemId)
    );
    res.json(cart);
  } catch (err) {
    next(err);
  }
}

export async function clearCart(req: Request, res: Response, next: NextFunction) {
  try {
    const cart = await cartService.clearCustomerCart(req.user!.id);
    res.json(cart);
  } catch (err) {
    next(err);
  }
}
