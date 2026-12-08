import type { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/errorHandler.js";
import * as paymentService from "../services/paymentService.js";
import { rejectPaymentSchema, submitPaymentProofSchema } from "../utils/validation.js";

export async function getCustomerOrderPayment(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const payment = await paymentService.getCustomerPaymentByOrderId(
      req.user!.id,
      Number(req.params.orderId)
    );
    res.json({ payment });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerOrderPaymentHistory(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const payment = await paymentService.getCustomerPaymentByOrderId(
      req.user!.id,
      Number(req.params.orderId)
    );
    res.json({
      paymentId: payment.id,
      status: payment.status,
      history: payment.history,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadCustomerPaymentProof(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.file) {
      throw new AppError(
        "Please select a payment proof file (JPG, JPEG, PNG, WEBP, or PDF).",
        400,
        "PROOF_FILE_REQUIRED"
      );
    }
    const parsed = submitPaymentProofSchema.parse(req.body || {});
    const payment = await paymentService.submitCustomerPaymentProof(
      req.user!.id,
      Number(req.params.orderId),
      req.file,
      parsed.notes
    );
    res.status(201).json({ payment });
  } catch (err) {
    next(err);
  }
}

export async function streamProofFile(req: Request, res: Response, next: NextFunction) {
  try {
    const file = await paymentService.getAuthorizedProofFile(
      req.user!,
      Number(req.params.proofId)
    );
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(file.originalFilename)}"`
    );
    res.sendFile(file.absolutePath);
  } catch (err) {
    next(err);
  }
}

export async function listOwnerPayments(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await paymentService.listOwnerPaymentVerifications(req.user!.id, {
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      storeId:
        typeof req.query.storeId === "string" && req.query.storeId
          ? Number(req.query.storeId)
          : undefined,
      search: typeof req.query.search === "string" ? req.query.search : undefined,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOwnerPaymentDetail(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const verification = await paymentService.getOwnerPaymentVerificationDetail(
      req.user!.id,
      Number(req.params.verificationId)
    );
    res.json({ verification });
  } catch (err) {
    next(err);
  }
}

export async function approveOwnerPayment(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const verification = await paymentService.approveOwnerPaymentVerification(
      req.user!.id,
      Number(req.params.verificationId)
    );
    res.json({ verification });
  } catch (err) {
    next(err);
  }
}

export async function rejectOwnerPayment(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = rejectPaymentSchema.parse(req.body);
    const verification = await paymentService.rejectOwnerPaymentVerification(
      req.user!.id,
      Number(req.params.verificationId),
      parsed.rejectionReason
    );
    res.json({ verification });
  } catch (err) {
    next(err);
  }
}
