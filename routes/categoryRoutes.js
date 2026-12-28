import express from "express";
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { validateCategory } from "../validators/categoryValidator.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(getCategories)
  .post(protect, adminOnly, validateCategory, createCategory);

router
  .route("/:id")
  .get(getCategoryById)
  .put(protect, adminOnly, validateCategory, updateCategory)
  .delete(protect, adminOnly, deleteCategory);

export default router;
