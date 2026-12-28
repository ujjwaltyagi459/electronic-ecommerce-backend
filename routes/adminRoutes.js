import express from "express";
import { getDashboardStats, updateProductInventory } from "../controllers/adminController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { validateInventoryUpdate } from "../validators/inventoryValidator.js";

const router = express.Router();

router.use(protectAdmin);

router.get("/dashboard", getDashboardStats);
router.put("/inventory/:productId", validateInventoryUpdate, updateProductInventory);

export default router;
