import mongoose from "mongoose";
import Address from "../models/Address.js";

// @desc    List current user's addresses
// @route   GET /api/v1/addresses
export const getAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
    res.status(200).json({
      status: "ok",
      count: addresses.length,
      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a new address
// @route   POST /api/v1/addresses
export const addAddress = async (req, res, next) => {
  try {
    const { fullName, phone, street, city, state, postalCode, country, isDefault } = req.body;

    if (isDefault) {
      await Address.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const address = await Address.create({
      user: req.user._id,
      fullName,
      phone,
      street,
      city,
      state,
      postalCode,
      country,
      isDefault: Boolean(isDefault),
    });

    res.status(201).json({
      status: "ok",
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an address (owner only)
// @route   PUT /api/v1/addresses/:id
export const updateAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid address ID" });
    }

    const address = await Address.findOne({ _id: id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ status: "error", message: "Address not found" });
    }

    if (req.body.isDefault === true) {
      await Address.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const fields = ["fullName", "phone", "street", "city", "state", "postalCode", "country", "isDefault"];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        address[field] = req.body[field];
      }
    }

    await address.save();

    res.status(200).json({
      status: "ok",
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an address (owner only)
// @route   DELETE /api/v1/addresses/:id
export const deleteAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid address ID" });
    }

    const address = await Address.findOneAndDelete({ _id: id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ status: "error", message: "Address not found" });
    }

    res.status(200).json({
      status: "ok",
      message: "Address deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
