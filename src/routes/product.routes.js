
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.middleware.js";

import {
  listProducts,
  listAdminProducts,
  getProduct,
  addProduct,
  editProduct,
  removeProduct,
  getProductUploadAuth,
  getInventorySummaryController,
} from "../controllers/product.controller.js";

const router = Router();

// Public routes
router.get("/", listProducts);


// Admin routes
router.get("/admin/all", requireAdmin, listAdminProducts);
router.get("/upload-auth", requireAdmin, getProductUploadAuth);

router.post("/", requireAdmin, addProduct);
router.patch("/:id", requireAdmin, editProduct);
router.delete("/:id", requireAdmin, removeProduct);

router.get("/:id", getProduct);
router.get(
  "/admin/inventory/summary",
  requireAdmin,
  getInventorySummaryController
);

export default router;
