import express from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "../controllers/cartController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateAddToCart, validateUpdateCart } from "../validators/cartValidator.js";

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getCart)
  .post(validateAddToCart, addToCart)
  .delete(clearCart);

router
  .route("/:productId")
  .put(validateUpdateCart, updateCartItem)
  .delete(removeCartItem);

export default router;
