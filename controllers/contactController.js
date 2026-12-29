import mongoose from "mongoose";
import Contact from "../models/Contact.js";

// @desc    Public: submit contact message
// @route   POST /api/v1/contacts
export const createContact = async (req, res, next) => {
  try {
    const { fullName, email, phone, subject, message } = req.body;
    const contact = await Contact.create({ fullName, email, phone, subject, message });

    res.status(201).json({
      status: "ok",
      message: "Message sent successfully",
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: list all contact messages
// @route   GET /api/v1/contacts/admin/all
export const getAllContacts = async (req, res, next) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.status(200).json({
      status: "ok",
      count: contacts.length,
      data: contacts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: update contact message status
// @route   PUT /api/v1/contacts/admin/:id/status
export const updateContactStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid contact ID" });
    }

    if (!["new", "read", "resolved"].includes(status)) {
      return res.status(400).json({
        status: "error",
        message: "Status must be one of: new, read, resolved",
      });
    }

    const contact = await Contact.findByIdAndUpdate(id, { status }, { new: true });
    if (!contact) {
      return res.status(404).json({ status: "error", message: "Contact message not found" });
    }

    res.status(200).json({
      status: "ok",
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: delete contact message
// @route   DELETE /api/v1/contacts/admin/:id
export const deleteContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid contact ID" });
    }

    const contact = await Contact.findByIdAndDelete(id);
    if (!contact) {
      return res.status(404).json({ status: "error", message: "Contact message not found" });
    }

    res.status(200).json({
      status: "ok",
      message: "Contact message deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
