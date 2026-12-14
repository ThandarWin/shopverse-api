import { Router } from "express";

import {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  updatePaymentStatus,
  getOrderStats,
  getMyOrders,
  cancelMyOrder,
  updateDeliveryInfo,
  cancelOrderByAdmin,
} from "../controllers/order.controller.js";

import { requireCustomer } from "../middleware/customer-auth.middleware.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();

// Customer
router.post("/", requireCustomer, createOrder);
router.get("/my-orders", requireCustomer, getMyOrders);
//cancel own order
router.patch(
  "/:id/cancel",
  requireCustomer,
  cancelMyOrder
);

// Admin
router.get("/admin/stats", requireAdmin, getOrderStats);
router.get("/admin/all", requireAdmin, getAllOrders);
router.get("/admin/:id", requireAdmin, getOrderById);
router.patch("/admin/:id/status", requireAdmin, updateOrderStatus);
router.patch("/admin/:id/payment", requireAdmin, updatePaymentStatus);
//save courier details
router.patch(
  "/admin/:id/delivery",
  requireAdmin,
  updateDeliveryInfo
);
router.patch(
  "/admin/:id/cancel",
  requireAdmin,
  cancelOrderByAdmin
);





export default router;