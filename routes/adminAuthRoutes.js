import express from "express";
import {
  adminLogin,
  adminLogout,
  adminRefreshToken,
  getAdminProfile,
} from "../controllers/adminAuthController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { validateLogin } from "../validators/authValidator.js";

const router = express.Router();

router.post("/login", validateLogin, adminLogin);
router.post("/logout", adminLogout);
router.post("/refresh-token", adminRefreshToken);
router.get("/profile", protectAdmin, getAdminProfile);

export default router;
