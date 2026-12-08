import { Router } from "express";
import * as orderController from "../controllers/orderController.js";
import { authenticateJWT, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authenticateJWT, requireRole("CUSTOMER"));

router.post("/checkout", orderController.checkout);
router.get("/", orderController.listMyOrders);
router.get("/:orderId", orderController.getMyOrderDetail);

export default router;
