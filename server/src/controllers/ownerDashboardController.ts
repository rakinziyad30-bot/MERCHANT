import type { NextFunction, Request, Response } from "express";
import * as ownerDashboardService from "../services/ownerDashboardService.js";

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await ownerDashboardService.getOwnerDashboardSummary(req.user!.id);
    res.json(summary);
  } catch (err) {
    next(err);
  }
}
