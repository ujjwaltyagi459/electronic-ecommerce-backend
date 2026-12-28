import express from "express";
import {
  getProductReviews,
  addReview,
  updateReview,
  deleteReview,
} from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateReview } from "../validators/reviewValidator.js";

const router = express.Router();

router
  .route("/product/:productId")
  .get(getProductReviews)
  .post(protect, validateReview, addReview);

router
  .route("/:id")
  .put(protect, validateReview, updateReview)
  .delete(protect, deleteReview);

export default router;
