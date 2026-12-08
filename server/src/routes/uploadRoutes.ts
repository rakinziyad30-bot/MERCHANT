import { Router } from "express";
import { handleImageUpload } from "../controllers/uploadController.js";
import { authenticateJWT, requireRole } from "../middleware/auth.js";
import { uploadImageMiddleware } from "../middleware/upload.js";

const router = Router();

router.post(
  "/image",
  authenticateJWT,
  requireRole("OWNER"),
  uploadImageMiddleware.single("image"),
  handleImageUpload
);

export default router;
