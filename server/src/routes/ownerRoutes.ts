import { Router } from "express";
import * as orderController from "../controllers/orderController.js";
import * as ownerDashboardController from "../controllers/ownerDashboardController.js";
import * as paymentController from "../controllers/paymentController.js";
import * as productController from "../controllers/productController.js";
import * as storeController from "../controllers/storeController.js";
import { authenticateJWT, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authenticateJWT, requireRole("OWNER"));

router.get("/dashboard", ownerDashboardController.getDashboard);

router.get("/stores", storeController.listOwnerStores);
router.post("/stores", storeController.createOwnerStore);
router.get("/stores/:storeId", storeController.getOwnerStore);
router.put("/stores/:storeId", storeController.updateOwnerStore);
router.delete("/stores/:storeId", storeController.deleteOwnerStore);

router.get("/products", productController.listOwnerProducts);
router.post("/products", productController.createOwnerProduct);
router.put("/products/:productId", productController.updateOwnerProduct);
router.delete("/products/:productId", productController.deleteOwnerProduct);

router.get("/orders", orderController.listOwnerOrders);
router.get("/orders/:storeOrderId", orderController.getOwnerOrderDetail);
router.patch("/orders/:storeOrderId/status", orderController.updateOwnerOrderStatus);

router.get("/payments", paymentController.listOwnerPayments);
router.get("/payments/:verificationId", paymentController.getOwnerPaymentDetail);
router.post("/payments/:verificationId/approve", paymentController.approveOwnerPayment);
router.post("/payments/:verificationId/reject", paymentController.rejectOwnerPayment);

export default router;
