import { Router } from "express";
import * as addressController from "../controllers/addressController.js";
import { authenticateJWT, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authenticateJWT, requireRole("CUSTOMER"));

router.get("/", addressController.listAddresses);
router.post("/", addressController.createAddress);
router.delete("/:id", addressController.deleteAddress);

export default router;
