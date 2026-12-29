import express from "express";
import {
  getPublicBanners,
  getAdminBanners,
  createBanner,
  updateBanner,
  deleteBanner,
} from "../controllers/bannerController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../middleware/uploadMiddleware.js";
import { validateBanner } from "../validators/bannerValidator.js";

const router = express.Router();

router.get("/", getPublicBanners);
router.get("/admin/all", protectAdmin, getAdminBanners);
router.post("/", protectAdmin, uploadSingleImage, validateBanner, createBanner);
router
  .route("/:id")
  .put(protectAdmin, uploadSingleImage, validateBanner, updateBanner)
  .delete(protectAdmin, deleteBanner);

export default router;
