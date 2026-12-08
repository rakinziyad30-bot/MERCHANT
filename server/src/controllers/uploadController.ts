import type { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/errorHandler.js";

export function handleImageUpload(req: Request, res: Response, next: NextFunction) {
  if (!req.file) {
    next(new AppError("No image file provided.", 400, "NO_FILE"));
    return;
  }

  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size,
  });
}
