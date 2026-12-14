import { Router } from "express";
import { requireAdmin } from "../middleware/auth.middleware.js";
import {
  getCurrentAdmin,
  loginAdmin,
  setupAdmin,
} from "../controllers/auth.controller.js";

const router = Router();

// One-time bootstrap: creates the first admin using values in .env.
// After an admin exists, this endpoint cannot create another account.
router.post("/setup", setupAdmin);

router.post("/login", loginAdmin);

router.get("/me", requireAdmin, getCurrentAdmin);

export default router;
