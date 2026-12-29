import express from "express";
import {
  createContact,
  getAllContacts,
  updateContactStatus,
  deleteContact,
} from "../controllers/contactController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { validateContact } from "../validators/contactValidator.js";

const router = express.Router();

router.post("/", validateContact, createContact);
router.get("/admin/all", protectAdmin, getAllContacts);
router.put("/admin/:id/status", protectAdmin, updateContactStatus);
router.delete("/admin/:id", protectAdmin, deleteContact);

export default router;
