import { Router } from "express";
import * as authController from "../controllers/authController.js";
import { authenticateJWT } from "../middleware/auth.js";

const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/me", authenticateJWT, authController.me);
router.post("/logout", authenticateJWT, authController.logout);

export default router;
