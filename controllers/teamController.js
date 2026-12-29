import mongoose from "mongoose";
import TeamMember from "../models/TeamMember.js";
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} from "../config/cloudinary.js";

// @desc    Public: get all active team members
// @route   GET /api/v1/teams
export const getPublicTeamMembers = async (req, res, next) => {
  try {
    const members = await TeamMember.find({ isActive: true }).sort({ createdAt: 1 });
    res.status(200).json({
      status: "ok",
      count: members.length,
      data: members,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: list all team members
// @route   GET /api/v1/teams/admin/all
export const getAdminTeamMembers = async (req, res, next) => {
  try {
    const members = await TeamMember.find().sort({ createdAt: -1 });
    res.status(200).json({
      status: "ok",
      count: members.length,
      data: members,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: create a team member (supports multipart/form-data image upload)
// @route   POST /api/v1/teams
export const createTeamMember = async (req, res, next) => {
  try {
    const { name, designation, isActive } = req.body;
    let image = req.body.image ?? null;

    if (req.file) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      image = await uploadBufferToCloudinary(req.file.buffer, "ecommerce/teams");
    }

    const member = await TeamMember.create({
      name,
      designation,
      image,
      isActive,
    });

    res.status(201).json({
      status: "ok",
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: update a team member (supports multipart/form-data image upload)
// @route   PUT /api/v1/teams/:id
export const updateTeamMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid team member ID" });
    }

    const member = await TeamMember.findById(id);
    if (!member) {
      return res.status(404).json({ status: "error", message: "Team member not found" });
    }

    const { name, designation, isActive } = req.body;
    if (name !== undefined) member.name = name;
    if (designation !== undefined) member.designation = designation;
    if (isActive !== undefined) member.isActive = isActive;

    const previousPublicId = member.image?.publicId;
    let uploadedNewImage = false;

    if (req.file) {
      if (!isCloudinaryConfigured()) {
        return res.status(500).json({
          status: "error",
          message: "Cloudinary credentials are not configured on the server",
        });
      }
      member.image = await uploadBufferToCloudinary(req.file.buffer, "ecommerce/teams");
      uploadedNewImage = true;
    } else if (req.body.image !== undefined) {
      member.image = req.body.image;
    }

    await member.save();

    if (uploadedNewImage && previousPublicId) {
      await deleteFromCloudinary(previousPublicId);
    }

    res.status(200).json({
      status: "ok",
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: delete a team member
// @route   DELETE /api/v1/teams/:id
export const deleteTeamMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid team member ID" });
    }

    const member = await TeamMember.findByIdAndDelete(id);
    if (!member) {
      return res.status(404).json({ status: "error", message: "Team member not found" });
    }

    if (member.image?.publicId && isCloudinaryConfigured()) {
      await deleteFromCloudinary(member.image.publicId);
    }

    res.status(200).json({
      status: "ok",
      message: "Team member deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
