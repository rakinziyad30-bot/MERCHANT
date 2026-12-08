import { Router } from "express";
import * as cartController from "../controllers/cartController.js";
import { authenticateJWT, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authenticateJWT, requireRole("CUSTOMER"));

router.get("/", cartController.getCart);
router.post("/items", cartController.addCartItem);
router.patch("/items/:itemId", cartController.updateCartItem);
router.delete("/items/:itemId", cartController.removeCartItem);
router.delete("/", cartController.clearCart);

export default router;
