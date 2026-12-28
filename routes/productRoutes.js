import express from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  deleteProductImage,
} from "../controllers/productController.js";
import { validateProduct } from "../validators/productValidator.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { uploadImages } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(getProducts)
  .post(protectAdmin, validateProduct, createProduct);

router
  .route("/:id")
  .get(getProductById)
  .put(protectAdmin, validateProduct, updateProduct)
  .delete(protectAdmin, deleteProduct);

router.post("/:id/images", protectAdmin, uploadImages, uploadProductImages);
router.delete("/:id/images/:publicId", protectAdmin, deleteProductImage);

export default router;
