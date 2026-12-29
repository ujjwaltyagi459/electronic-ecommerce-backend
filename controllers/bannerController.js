import mongoose from "mongoose";
import Banner from "../models/Banner.js";
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} from "../config/cloudinary.js";

// @desc    Public: get active banners sorted by displayOrder
// @route   GET /api/v1/banners
export const getPublicBanners = async (req, res, next) => {
  try {
    const banners = await Banner.find({ isActive: true }).sort({ displayOrder: 1, createdAt: -1 });
    res.status(200).json({
      status: "ok",
      count: banners.length,
      data: banners,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: list all banners
// @route   GET /api/v1/banners/admin/all
export const getAdminBanners = async (req, res, next) => {
  try {
    const banners = await Banner.find().sort({ displayOrder: 1, createdAt: -1 });
    res.status(200).json({
      status: "ok",
      count: banners.length,
      data: banners,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: create a banner (supports multipart/form-data image upload)
// @route   POST /api/v1/banners
export const createBanner = async (req, res, next) => {
  try {
    const { isActive, displayOrder } = req.body;
    let image = req.body.image ?? null;

    if (req.file) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      image = await uploadBufferToCloudinary(req.file.buffer, "ecommerce/banners");
    }

    const banner = await Banner.create({
      image,
      isActive,
      displayOrder,
    });

    res.status(201).json({
      status: "ok",
      data: banner,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: update a banner and optionally replace image
// @route   PUT /api/v1/banners/:id
export const updateBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid banner ID" });
    }

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ status: "error", message: "Banner not found" });
    }

    const { isActive, displayOrder } = req.body;
    if (isActive !== undefined) banner.isActive = isActive;
    if (displayOrder !== undefined) banner.displayOrder = displayOrder;

    const previousPublicId = banner.image?.publicId;
    let uploadedNewImage = false;

    if (req.file) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      banner.image = await uploadBufferToCloudinary(req.file.buffer, "ecommerce/banners");
      uploadedNewImage = true;
    } else if (req.body.image !== undefined) {
      banner.image = req.body.image;
    }

    await banner.save();

    if (uploadedNewImage && previousPublicId) {
      await deleteFromCloudinary(previousPublicId);
    }

    res.status(200).json({
      status: "ok",
      data: banner,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: delete a banner and its Cloudinary image
// @route   DELETE /api/v1/banners/:id
export const deleteBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid banner ID" });
    }

    const banner = await Banner.findByIdAndDelete(id);
    if (!banner) {
      return res.status(404).json({ status: "error", message: "Banner not found" });
    }

    if (banner.image?.publicId && isCloudinaryConfigured()) {
      await deleteFromCloudinary(banner.image.publicId);
    }

    res.status(200).json({
      status: "ok",
      message: "Banner deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
