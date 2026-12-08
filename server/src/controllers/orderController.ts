import type { NextFunction, Request, Response } from "express";
import * as orderService from "../services/orderService.js";
import { checkoutSchema, updateStoreOrderStatusSchema } from "../utils/validation.js";

export async function checkout(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = checkoutSchema.parse(req.body);
    const order = await orderService.checkoutCustomerCart(req.user!.id, parsed);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
}

export async function listMyOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const orders = await orderService.listCustomerOrders(req.user!.id);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrderDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getCustomerOrderById(
      req.user!.id,
      Number(req.params.orderId)
    );
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function listOwnerOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const orders = await orderService.listOwnerOrders(req.user!.id, {
      storeId: typeof req.query.storeId === "string" && req.query.storeId ? Number(req.query.storeId) : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      search: typeof req.query.search === "string" ? req.query.search : undefined,
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

export async function getOwnerOrderDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getOwnerOrderDetail(
      req.user!.id,
      Number(req.params.storeOrderId)
    );
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function updateOwnerOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateStoreOrderStatusSchema.parse(req.body);
    const order = await orderService.updateOwnerOrderStatus(
      req.user!.id,
      Number(req.params.storeOrderId),
      parsed.status
    );
    res.json({ order });
  } catch (err) {
    next(err);
  }
}
