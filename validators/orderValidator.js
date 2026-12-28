import mongoose from "mongoose";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export const validateCheckoutOrOrder = (req, res, next) => {
  const { addressId } = req.body;

  if (!addressId || !mongoose.Types.ObjectId.isValid(addressId)) {
    return res.status(400).json({
      status: "error",
      message: "A valid addressId is required.",
    });
  }

  next();
};

export const validateOrderStatus = (req, res, next) => {
  const { status } = req.body;

  if (!status || !ORDER_STATUSES.includes(status)) {
    return res.status(400).json({
      status: "error",
      message: `Status must be one of: ${ORDER_STATUSES.join(", ")}.`,
    });
  }

  next();
};
