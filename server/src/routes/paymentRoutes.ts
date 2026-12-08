import { Router } from "express";
import * as paymentController from "../controllers/paymentController.js";
import { authenticateJWT, requireRole } from "../middleware/auth.js";
import { uploadPaymentProofMiddleware } from "../middleware/upload.js";

const router = Router();

router.use(authenticateJWT);

// Shared authenticated proof file streaming (Customer owner of order OR Store Owner in order)
router.get(
  "/proofs/:proofId/file",
  requireRole("CUSTOMER", "OWNER"),
  paymentController.streamProofFile
);

// Customer payment endpoints
router.get(
  "/order/:orderId",
  requireRole("CUSTOMER"),
  paymentController.getCustomerOrderPayment
);
router.get(
  "/order/:orderId/history",
  requireRole("CUSTOMER"),
  paymentController.getCustomerOrderPaymentHistory
);
router.post(
  "/order/:orderId/proof",
  requireRole("CUSTOMER"),
  uploadPaymentProofMiddleware.single("proof"),
  paymentController.uploadCustomerPaymentProof
);

export default router;
