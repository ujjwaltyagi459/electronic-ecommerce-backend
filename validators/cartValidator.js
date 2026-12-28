import mongoose from "mongoose";

export const validateAddToCart = (req, res, next) => {
  const { productId, quantity } = req.body;
  const errors = [];

  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
    errors.push("A valid productId is required.");
  }

  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 1)) {
    errors.push("Quantity must be a positive integer.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};

export const validateUpdateCart = (req, res, next) => {
  const { quantity } = req.body;

  if (quantity === undefined || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({
      status: "error",
      message: "Quantity must be a positive integer.",
    });
  }

  next();
};
