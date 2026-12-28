import express from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductImage,
} from "../controllers/productController.js";
import { validateProduct } from "../validators/productValidator.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { uploadImages } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(getProducts)
  .post(protectAdmin, uploadImages, validateProduct, createProduct);

router
  .route("/:id")
  .get(getProductById)
  .put(protectAdmin, uploadImages, validateProduct, updateProduct)
  .delete(protectAdmin, deleteProduct);

router.delete("/:id/images/:publicId", protectAdmin, deleteProductImage);

export default router;
