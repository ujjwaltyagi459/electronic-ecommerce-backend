import express from "express";
import {
  getPublicTeamMembers,
  getAdminTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
} from "../controllers/teamController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../middleware/uploadMiddleware.js";
import { validateTeamMember } from "../validators/teamValidator.js";

const router = express.Router();

router.get("/", getPublicTeamMembers);
router.get("/admin/all", protectAdmin, getAdminTeamMembers);
router.post("/", protectAdmin, uploadSingleImage, validateTeamMember, createTeamMember);
router
  .route("/:id")
  .put(protectAdmin, uploadSingleImage, validateTeamMember, updateTeamMember)
  .delete(protectAdmin, deleteTeamMember);

export default router;
