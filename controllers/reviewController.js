import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";

// @desc    Public: list reviews for a product
// @route   GET /api/v1/reviews/product/:productId
export const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    const reviews = await Review.find({ product: productId })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "ok",
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer: add review for a product
// @route   POST /api/v1/reviews/product/:productId
export const addReview = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }

    const existing = await Review.findOne({ user: req.user._id, product: productId });
    if (existing) {
      return res.status(409).json({ status: "error", message: "You have already reviewed this product" });
    }

    const review = await Review.create({
      user: req.user._id,
      product: productId,
      rating: req.body.rating,
      comment: req.body.comment,
    });

    await review.populate("user", "name");

    res.status(201).json({
      status: "ok",
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer: update own review
// @route   PUT /api/v1/reviews/:id
export const updateReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid review ID" });
    }

    const review = await Review.findOne({ _id: id, user: req.user._id });
    if (!review) {
      return res.status(404).json({ status: "error", message: "Review not found" });
    }

    if (req.body.rating !== undefined) review.rating = req.body.rating;
    if (req.body.comment !== undefined) review.comment = req.body.comment;

    await review.save();
    await review.populate("user", "name");

    res.status(200).json({
      status: "ok",
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer: delete own review
// @route   DELETE /api/v1/reviews/:id
export const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid review ID" });
    }

    const review = await Review.findOneAndDelete({ _id: id, user: req.user._id });
    if (!review) {
      return res.status(404).json({ status: "error", message: "Review not found" });
    }

    res.status(200).json({
      status: "ok",
      message: "Review deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
