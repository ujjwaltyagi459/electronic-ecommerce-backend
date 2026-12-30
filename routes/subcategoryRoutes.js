import express from "express";
import {
  getSubcategories,
  getSubcategoriesByCategory,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} from "../controllers/subcategoryController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../middleware/uploadMiddleware.js";
import { validateSubcategory } from "../validators/subcategoryValidator.js";

const router = express.Router();

router.get("/category/:categoryId", getSubcategoriesByCategory);
router
  .route("/")
  .get(getSubcategories)
  .post(protectAdmin, uploadSingleImage, validateSubcategory, createSubcategory);

router
  .route("/:id")
  .put(protectAdmin, uploadSingleImage, validateSubcategory, updateSubcategory)
  .delete(protectAdmin, deleteSubcategory);

export default router;
