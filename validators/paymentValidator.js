import mongoose from "mongoose";

export const validateCreateRazorpayOrder = (req, res, next) => {
  const { orderId } = req.body;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    return res.status(400).json({ status: "error", message: "A valid orderId is required." });
  }
  next();
};

export const validateVerifyRazorpay = (req, res, next) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      status: "error",
      message: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
    });
  }
  next();
};

export const validateCodPayment = (req, res, next) => {
  const { orderId } = req.body;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    return res.status(400).json({ status: "error", message: "A valid orderId is required." });
  }
  next();
};
