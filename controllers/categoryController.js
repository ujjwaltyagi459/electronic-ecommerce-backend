import mongoose from "mongoose";
import Category from "../models/Category.js";

// @desc    Get all categories
// @route   GET /api/v1/categories
export const getCategories = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === "true";
    }

    const categories = await Category.find(filter).sort({ name: 1 });
    res.status(200).json({
      status: "ok",
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single category by ID or slug
// @route   GET /api/v1/categories/:id
export const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id.toLowerCase() };

    const category = await Category.findOne(query);
    if (!category) {
      return res.status(404).json({
        status: "error",
        message: "Category not found",
      });
    }

    res.status(200).json({
      status: "ok",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a category
// @route   POST /api/v1/categories
export const createCategory = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    const existing = await Category.findOne({ name: new RegExp(`^${name.trim()}$`, "i") });

    if (existing) {
      return res.status(409).json({
        status: "error",
        message: "Category already exists",
      });
    }

    const category = await Category.create({ name, description, isActive });
    res.status(201).json({
      status: "ok",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a category
// @route   PUT /api/v1/categories/:id
export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid category ID" });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ status: "error", message: "Category not found" });
    }

    const { name, description, isActive } = req.body;
    if (name !== undefined) category.name = name;
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    res.status(200).json({
      status: "ok",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a category
// @route   DELETE /api/v1/categories/:id
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid category ID" });
    }

    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      return res.status(404).json({ status: "error", message: "Category not found" });
    }

    res.status(200).json({
      status: "ok",
      message: "Category deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
