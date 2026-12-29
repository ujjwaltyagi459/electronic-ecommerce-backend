import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";

// @desc    Public: list active non-expired coupons for storefront UI
// @route   GET /api/v1/coupons/public
export const getPublicCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find({
      isActive: true,
      expiresAt: { $gt: new Date() },
    })
      .select("code discountType discountValue minOrderAmount maxDiscount expiresAt")
      .sort({ createdAt: -1 });

    res.status(200).json({ status: "ok", count: coupons.length, data: coupons });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: list all coupons
// @route   GET /api/v1/coupons
export const getCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.status(200).json({ status: "ok", count: coupons.length, data: coupons });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: create coupon
// @route   POST /api/v1/coupons
export const createCoupon = async (req, res, next) => {
  try {
    const existing = await Coupon.findOne({ code: req.body.code.toUpperCase().trim() });
    if (existing) {
      return res.status(409).json({ status: "error", message: "Coupon code already exists" });
    }

    const coupon = await Coupon.create(req.body);
    res.status(201).json({ status: "ok", data: coupon });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: update coupon
// @route   PUT /api/v1/coupons/:id
export const updateCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid coupon ID" });
    }

    const coupon = await Coupon.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!coupon) {
      return res.status(404).json({ status: "error", message: "Coupon not found" });
    }

    res.status(200).json({ status: "ok", data: coupon });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: delete coupon
// @route   DELETE /api/v1/coupons/:id
export const deleteCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid coupon ID" });
    }

    const coupon = await Coupon.findByIdAndDelete(id);
    if (!coupon) {
      return res.status(404).json({ status: "error", message: "Coupon not found" });
    }

    res.status(200).json({ status: "ok", message: "Coupon deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer: validate and calculate coupon discount on backend
// @route   POST /api/v1/coupons/apply
export const applyCoupon = async (req, res, next) => {
  try {
    const { code, orderAmount } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase().trim() });

    if (!coupon || !coupon.isActive) {
      return res.status(404).json({ status: "error", message: "Invalid or inactive coupon" });
    }

    if (new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ status: "error", message: "Coupon has expired" });
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ status: "error", message: "Coupon usage limit reached" });
    }

    if (coupon.usedBy.some((userId) => userId.toString() === req.user._id.toString())) {
      return res.status(400).json({ status: "error", message: "You have already used this coupon" });
    }

    if (orderAmount < coupon.minOrderAmount) {
      return res.status(400).json({
        status: "error",
        message: `Minimum order amount of ${coupon.minOrderAmount} required`,
      });
    }

    let discount =
      coupon.discountType === "percentage"
        ? (orderAmount * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscount !== null && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }

    discount = Math.min(discount, orderAmount);
    const finalAmount = Math.max(0, orderAmount - discount);

    res.status(200).json({
      status: "ok",
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discount,
        finalAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};
