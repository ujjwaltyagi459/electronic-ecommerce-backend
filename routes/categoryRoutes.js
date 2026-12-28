import express from "express";
import {
  getCategories,
  getCategoryById,
  getCategoryFields,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { validateCategory } from "../validators/categoryValidator.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(getCategories)
  .post(protect, adminOnly, uploadSingleImage, validateCategory, createCategory);

router.get("/:id/fields", getCategoryFields);

router
  .route("/:id")
  .get(getCategoryById)
  .put(protect, adminOnly, uploadSingleImage, validateCategory, updateCategory)
  .delete(protect, adminOnly, deleteCategory);

export default router;
