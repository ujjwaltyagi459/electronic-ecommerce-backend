import express from "express";
import {
  getPublicCoupons,
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  applyCoupon,
} from "../controllers/couponController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { validateCoupon, validateApplyCoupon } from "../validators/couponValidator.js";

const router = express.Router();

// Public route for storefront UI
router.get("/public", getPublicCoupons);

router.use(protect);

// Customer route
router.post("/apply", validateApplyCoupon, applyCoupon);

// Admin routes
router
  .route("/")
  .get(adminOnly, getCoupons)
  .post(adminOnly, validateCoupon, createCoupon);

router
  .route("/:id")
  .put(adminOnly, validateCoupon, updateCoupon)
  .delete(adminOnly, deleteCoupon);

export default router;
