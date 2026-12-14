import { Router } from "express";
import { requireAdmin } from "../middleware/auth.middleware.js";
import {
  addCategory,
  editCategory,
  listAdminCategories,
  listCategories,
  removeCategory,
} from "../controllers/category.controller.js";

const router = Router();

// Public: list active categories for the storefront.
router.get("/", listCategories);

// Admin: include inactive categories.
router.get("/admin/all", requireAdmin, listAdminCategories);

router.post("/", requireAdmin, addCategory);

router.patch("/:id", requireAdmin, editCategory);

router.delete("/:id", requireAdmin, removeCategory);

export default router;
