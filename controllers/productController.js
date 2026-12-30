import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} from "../config/cloudinary.js";

// @desc    Get all products with pagination, search, category & price filtering, and sorting
// @route   GET /api/v1/products
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    // Search by name, description, or SKU
    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(req.query.search.trim(), "i");
      filter.$or = [{ name: searchRegex }, { description: searchRegex }, { SKU: searchRegex }];
    }

    // Category filtering (accepts ObjectId, slug, or name)
    if (req.query.category) {
      const catParam = req.query.category.trim();
      if (mongoose.Types.ObjectId.isValid(catParam)) {
        filter.category = catParam;
      } else {
        const categoryDoc = await Category.findOne({
          $or: [{ slug: catParam.toLowerCase() }, { name: new RegExp(`^${catParam}$`, "i") }],
        });
        if (!categoryDoc) {
          return res.status(200).json({
            status: "ok",
            page,
            limit,
            total: 0,
            totalPages: 0,
            data: [],
          });
        }
        filter.category = categoryDoc._id;
      }
    }

    // Price filtering
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      filter.price = {};
      if (req.query.minPrice !== undefined && !Number.isNaN(Number(req.query.minPrice))) {
        filter.price.$gte = Number(req.query.minPrice);
      }
      if (req.query.maxPrice !== undefined && !Number.isNaN(Number(req.query.maxPrice))) {
        filter.price.$lte = Number(req.query.maxPrice);
      }
      if (Object.keys(filter.price).length === 0) {
        delete filter.price;
      }
    }

    // Public APIs show only active products
    filter.status = "active";

    if (req.query.featured === "true") {
      filter.isFeatured = true;
    }
    if (req.query.trending === "true") {
      filter.isTrending = true;
    }
    if (req.query.bestSeller === "true") {
      filter.isBestSeller = true;
    }
    if (req.query.specialDeal === "true") {
      filter.isSpecialDeal = true;
    }
    if (req.query.recommended === "true") {
      filter.isRecommended = true;
    }

    if (req.query.subcategory) {
      const subParam = req.query.subcategory.trim();
      if (mongoose.Types.ObjectId.isValid(subParam)) {
        filter.subcategory = subParam;
      }
    }

    // Sorting
    let sortBy = "-createdAt";
    if (req.query.sort === "latest") {
      sortBy = "-createdAt";
    } else if (req.query.sort === "bestselling") {
      sortBy = "-salesCount";
    } else if (req.query.sort) {
      sortBy = req.query.sort.split(",").join(" ");
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .populate("subcategory", "name slug")
        .sort(sortBy)
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      status: "ok",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by ID
// @route   GET /api/v1/products/:id
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    const product = await Product.findOne({ _id: id, status: "active" })
      .populate("category", "name slug")
      .populate("subcategory", "name slug");
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }

    res.status(200).json({
      status: "ok",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product
// @route   POST /api/v1/products
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      price,
      salePrice,
      images,
      SKU,
      stock,
      status,
      attributes,
    } = req.body;

    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(404).json({ status: "error", message: "Category not found" });
    }

    const existingSku = await Product.findOne({ SKU: SKU.trim().toUpperCase() });
    if (existingSku) {
      return res.status(409).json({ status: "error", message: "Product with this SKU already exists" });
    }

    let productImages = Array.isArray(images) ? images : [];
    if (req.files && req.files.length > 0) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      const uploaded = await Promise.all(
        req.files.map((file) => uploadBufferToCloudinary(file.buffer, "ecommerce/products"))
      );
      productImages = [...productImages, ...uploaded];
    }

    const product = await Product.create({
      name,
      description,
      category,
      subcategory: req.body.subcategory || null,
      price,
      salePrice,
      images: productImages,
      SKU,
      stock,
      status,
      isFeatured: req.body.isFeatured,
      isTrending: req.body.isTrending,
      isBestSeller: req.body.isBestSeller,
      isSpecialDeal: req.body.isSpecialDeal,
      isRecommended: req.body.isRecommended,
      attributes: attributes || {},
    });

    await product.populate("category", "name slug");
    await product.populate("subcategory", "name slug");

    res.status(201).json({
      status: "ok",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product
// @route   PUT /api/v1/products/:id
export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }

    const updatableFields = [
      "name",
      "description",
      "category",
      "subcategory",
      "price",
      "salePrice",
      "images",
      "SKU",
      "stock",
      "status",
      "isFeatured",
      "isTrending",
      "isBestSeller",
      "isSpecialDeal",
      "isRecommended",
      "attributes",
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    }

    if (!product.subcategory) {
      const subName = product.attributes?.Subcategory || product.attributes?.subcategory;
      if (typeof subName === "string" && subName.trim()) {
        const matchedSub = await Subcategory.findOne({
          parentCategory: product.category,
          name: new RegExp(`^${subName.trim()}$`, "i"),
        });
        if (matchedSub) {
          product.subcategory = matchedSub._id;
        }
      }
    }

    if (req.files && req.files.length > 0) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      const uploaded = await Promise.all(
        req.files.map((file) => uploadBufferToCloudinary(file.buffer, "ecommerce/products"))
      );
      product.images.push(...uploaded);
    }

    if (req.body.category !== undefined) {
      const categoryExists = await Category.findById(req.body.category);
      if (!categoryExists) {
        return res.status(404).json({ status: "error", message: "Category not found" });
      }
    }

    await product.save();
    await product.populate("category", "name slug");
    await product.populate("subcategory", "name slug");

    res.status(200).json({
      status: "ok",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/v1/products/:id
export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }

    res.status(200).json({
      status: "ok",
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: upload product images to Cloudinary
// @route   POST /api/v1/products/:id/images
export const uploadProductImages = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(500).json({
        status: "error",
        message: "Cloudinary credentials are not configured on the server",
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ status: "error", message: "No image files provided" });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }

    const uploaded = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, "ecommerce/products"))
    );

    product.images.push(...uploaded);
    await product.save();

    res.status(200).json({
      status: "ok",
      data: product.images,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: delete a product image from Cloudinary and product
// @route   DELETE /api/v1/products/:id/images/:publicId
export const deleteProductImage = async (req, res, next) => {
  try {
    const { id, publicId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }

    const decodedPublicId = decodeURIComponent(publicId);
    if (isCloudinaryConfigured()) {
      await deleteFromCloudinary(decodedPublicId);
    }

    product.images = product.images.filter(
      (img) => !(typeof img === "object" && img !== null && img.publicId === decodedPublicId)
    );
    await product.save();

    res.status(200).json({
      status: "ok",
      message: "Image removed successfully",
      data: product.images,
    });
  } catch (error) {
    next(error);
  }
};
