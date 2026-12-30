import mongoose from "mongoose";
import Subcategory from "../models/Subcategory.js";
import Category from "../models/Category.js";
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} from "../config/cloudinary.js";

// @desc    Get all subcategories (optional ?category=<id>&isActive=true)
// @route   GET /api/v1/subcategories
export const getSubcategories = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category && mongoose.Types.ObjectId.isValid(req.query.category)) {
      filter.parentCategory = req.query.category;
    }
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === "true";
    }

    const subcategories = await Subcategory.find(filter)
      .populate("parentCategory", "name slug")
      .sort({ name: 1 });

    res.status(200).json({
      status: "ok",
      count: subcategories.length,
      data: subcategories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Public: get active subcategories by parent category ID
// @route   GET /api/v1/subcategories/category/:categoryId
export const getSubcategoriesByCategory = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({ status: "error", message: "Invalid category ID" });
    }

    const subcategories = await Subcategory.find({
      parentCategory: categoryId,
      isActive: true,
    })
      .populate("parentCategory", "name slug")
      .sort({ name: 1 });

    res.status(200).json({
      status: "ok",
      count: subcategories.length,
      data: subcategories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: create subcategory (supports multipart/form-data image)
// @route   POST /api/v1/subcategories
export const createSubcategory = async (req, res, next) => {
  try {
    const { name, parentCategory, isActive } = req.body;

    const categoryExists = await Category.findById(parentCategory);
    if (!categoryExists) {
      return res.status(404).json({ status: "error", message: "Parent category not found" });
    }

    const existing = await Subcategory.findOne({
      parentCategory,
      name: new RegExp(`^${name.trim()}$`, "i"),
    });
    if (existing) {
      return res.status(409).json({
        status: "error",
        message: "Subcategory already exists under this category",
      });
    }

    let image = req.body.image ?? null;
    if (req.file) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      image = await uploadBufferToCloudinary(req.file.buffer, "ecommerce/subcategories");
    }

    const subcategory = await Subcategory.create({
      name,
      parentCategory,
      image,
      isActive,
    });
    await subcategory.populate("parentCategory", "name slug");

    res.status(201).json({
      status: "ok",
      data: subcategory,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: update subcategory (supports multipart/form-data image)
// @route   PUT /api/v1/subcategories/:id
export const updateSubcategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid subcategory ID" });
    }

    const subcategory = await Subcategory.findById(id);
    if (!subcategory) {
      return res.status(404).json({ status: "error", message: "Subcategory not found" });
    }

    const { name, parentCategory, isActive } = req.body;
    if (parentCategory !== undefined) {
      const categoryExists = await Category.findById(parentCategory);
      if (!categoryExists) {
        return res.status(404).json({ status: "error", message: "Parent category not found" });
      }
      subcategory.parentCategory = parentCategory;
    }
    if (name !== undefined) subcategory.name = name;
    if (isActive !== undefined) subcategory.isActive = isActive;

    const previousPublicId = subcategory.image?.publicId;
    let uploadedNewImage = false;

    if (req.file) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      subcategory.image = await uploadBufferToCloudinary(req.file.buffer, "ecommerce/subcategories");
      uploadedNewImage = true;
    } else if (req.body.image !== undefined) {
      subcategory.image = req.body.image;
    }

    await subcategory.save();
    if (uploadedNewImage && previousPublicId) {
      await deleteFromCloudinary(previousPublicId);
    }

    await subcategory.populate("parentCategory", "name slug");

    res.status(200).json({
      status: "ok",
      data: subcategory,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: delete subcategory
// @route   DELETE /api/v1/subcategories/:id
export const deleteSubcategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid subcategory ID" });
    }

    const subcategory = await Subcategory.findByIdAndDelete(id);
    if (!subcategory) {
      return res.status(404).json({ status: "error", message: "Subcategory not found" });
    }

    if (subcategory.image?.publicId && isCloudinaryConfigured()) {
      await deleteFromCloudinary(subcategory.image.publicId);
    }

    res.status(200).json({
      status: "ok",
      message: "Subcategory deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
