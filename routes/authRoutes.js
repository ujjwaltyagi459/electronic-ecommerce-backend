import express from "express";
import {
  register,
  login,
  logout,
  refreshAccessToken,
  getProfile,
  updateProfile,
  changePassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
} from "../validators/authValidator.js";

const router = express.Router();

router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.post("/logout", logout);
router.post("/refresh-token", refreshAccessToken);

router
  .route("/profile")
  .get(protect, getProfile)
  .put(protect, validateUpdateProfile, updateProfile);

router.put("/change-password", protect, validateChangePassword, changePassword);

export default router;
