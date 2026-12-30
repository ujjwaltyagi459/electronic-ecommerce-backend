import express from "express";
import {
  getDashboardStats,
  updateProductInventory,
  getAllCustomers,
  updateCustomerStatus,
} from "../controllers/adminController.js";
import { protectAdmin } from "../middleware/authMiddleware.js";
import { validateInventoryUpdate } from "../validators/inventoryValidator.js";
 
const router = express.Router();
 
router.use(protectAdmin);
 
router.get("/dashboard", getDashboardStats);
router.get("/customers", getAllCustomers);
router.put("/customers/:id/status", updateCustomerStatus);
router.patch("/customers/:id/status", updateCustomerStatus);
router.put("/inventory/:productId", validateInventoryUpdate, updateProductInventory);
 
export default router;
 
 
