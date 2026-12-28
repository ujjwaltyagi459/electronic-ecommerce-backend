import express from "express";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  markRazorpayFailed,
  confirmCodPayment,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  validateCreateRazorpayOrder,
  validateVerifyRazorpay,
  validateCodPayment,
} from "../validators/paymentValidator.js";

const router = express.Router();

router.use(protect);

router.post("/razorpay/order", validateCreateRazorpayOrder, createRazorpayOrder);
router.post("/razorpay/verify", validateVerifyRazorpay, verifyRazorpayPayment);
router.post("/razorpay/failed", markRazorpayFailed);
router.post("/cod", validateCodPayment, confirmCodPayment);

export default router;
