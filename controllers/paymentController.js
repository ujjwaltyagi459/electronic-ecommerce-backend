import crypto from "crypto";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";

// @desc    Create Razorpay payment order
// @route   POST /api/v1/payments/razorpay/order
export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return res.status(500).json({
        status: "error",
        message: "Razorpay credentials are not configured on the server",
      });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res.status(404).json({ status: "error", message: "Order not found" });
    }

    if (order.status === "cancelled") {
      return res.status(400).json({ status: "error", message: "Cannot pay for a cancelled order" });
    }

    const existingPaid = await Payment.findOne({ order: order._id, status: "paid" });
    if (existingPaid) {
      return res.status(409).json({ status: "error", message: "Order is already paid" });
    }

    const amountInPaise = Math.round(order.totalAmount * 100);
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt: `order_${order._id}`,
      }),
    });

    if (!rzpResponse.ok) {
      const errBody = await rzpResponse.text();
      return res.status(502).json({
        status: "error",
        message: "Failed to create Razorpay order",
        details: errBody,
      });
    }

    const rzpOrder = await rzpResponse.json();

    await Payment.create({
      order: order._id,
      user: req.user._id,
      method: "RAZORPAY",
      amount: order.totalAmount,
      currency: rzpOrder.currency,
      razorpayOrderId: rzpOrder.id,
      status: "pending",
    });

    // Never expose keySecret
    res.status(201).json({
      status: "ok",
      data: {
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay payment signature
// @route   POST /api/v1/payments/razorpay/verify
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return res.status(500).json({ status: "error", message: "Razorpay secret not configured" });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, user: req.user._id });
    if (!payment) {
      return res.status(404).json({ status: "error", message: "Payment record not found" });
    }

    if (payment.status === "paid") {
      return res.status(409).json({ status: "error", message: "Payment already verified" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid =
      expectedSignature.length === razorpay_signature.length &&
      crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(razorpay_signature));

    if (!isValid) {
      payment.status = "failed";
      await payment.save();
      return res.status(400).json({ status: "error", message: "Invalid payment signature" });
    }

    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = "paid";
    await payment.save();

    await Order.findByIdAndUpdate(payment.order, {
      status: "confirmed",
      paymentMethod: "RAZORPAY",
    });

    res.status(200).json({
      status: "ok",
      message: "Payment verified successfully",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record Razorpay payment failure
// @route   POST /api/v1/payments/razorpay/failed
export const markRazorpayFailed = async (req, res, next) => {
  try {
    const { razorpay_order_id } = req.body;
    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id, user: req.user._id, status: { $ne: "paid" } },
      { status: "failed" },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({ status: "error", message: "Pending payment record not found" });
    }

    res.status(200).json({
      status: "ok",
      message: "Payment marked as failed",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm Cash on Delivery (COD) payment
// @route   POST /api/v1/payments/cod
export const confirmCodPayment = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findOne({ _id: orderId, user: req.user._id });

    if (!order) {
      return res.status(404).json({ status: "error", message: "Order not found" });
    }

    if (order.status === "cancelled") {
      return res.status(400).json({ status: "error", message: "Cannot confirm COD for a cancelled order" });
    }

    const existingPaid = await Payment.findOne({ order: order._id, status: "paid" });
    if (existingPaid) {
      return res.status(409).json({ status: "error", message: "Order is already paid" });
    }

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      method: "COD",
      amount: order.totalAmount,
      status: "pending",
    });

    order.paymentMethod = "COD";
    if (order.status === "pending") {
      order.status = "confirmed";
    }
    await order.save();

    res.status(200).json({
      status: "ok",
      message: "COD order confirmed",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};
