
import { Router } from "express";

import {
    register,
    login,
    getMe,
    getAllCustomersController,
} from "../controllers/customer-auth.controller.js";

import {
    requireCustomer,
} from "../middleware/customer-auth.middleware.js";

import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

// Public customer routes
router.post("/register", register);
router.post("/login", login);

// Protected customer route
router.get("/me", requireCustomer, getMe);

// Admin customer management
router.get("/admin/all", requireAdmin, getAllCustomersController);

export default router;
