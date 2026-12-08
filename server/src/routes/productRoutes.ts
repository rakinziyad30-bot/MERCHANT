import { Router } from "express";
import * as productController from "../controllers/productController.js";

const router = Router();

router.get("/", productController.listPublicProducts);
router.get("/:id", productController.getPublicProduct);

export default router;
