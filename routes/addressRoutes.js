import express from "express";
import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
} from "../controllers/addressController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateAddress } from "../validators/addressValidator.js";

const router = express.Router();

router.use(protect);

router.route("/").get(getAddresses).post(validateAddress, addAddress);
router
  .route("/:id")
  .put(validateAddress, updateAddress)
  .delete(deleteAddress);

export default router;
