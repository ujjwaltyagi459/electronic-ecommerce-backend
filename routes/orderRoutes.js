import express from "express";
import {
  checkout,
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { validateCheckoutOrOrder, validateOrderStatus } from "../validators/orderValidator.js";

const router = express.Router();

router.use(protect);

// Admin routes
router.get("/admin/all", adminOnly, getAllOrders);
router.put("/admin/:id/status", adminOnly, validateOrderStatus, updateOrderStatus);

// Customer routes
router.post("/checkout", validateCheckoutOrOrder, checkout);
router
  .route("/")
  .get(getMyOrders)
  .post(validateCheckoutOrOrder, createOrder);

router.get("/:id", getOrderById);
router.put("/:id/cancel", cancelOrder);

export default router;
