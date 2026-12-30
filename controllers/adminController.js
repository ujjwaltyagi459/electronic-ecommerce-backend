import mongoose from "mongoose";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
 
// @desc    Admin: dashboard analytics
// @route   GET /api/v1/admin/dashboard
export const getDashboardStats = async (req, res, next) => {
  try {
    const lowStockThreshold = parseInt(req.query.lowStockThreshold, 10) || 10;
 
    const [salesAgg, totalOrders, totalCustomers, totalProducts, lowStockProducts, recentOrders] =
      await Promise.all([
        Order.aggregate([
          { $match: { status: { $ne: "cancelled" } } },
          { $group: { _id: null, totalSales: { $sum: "$totalAmount" } } },
        ]),
        Order.countDocuments(),
        User.countDocuments({ role: "customer" }),
        Product.countDocuments(),
        Product.find({ stock: { $lte: lowStockThreshold } })
          .select("name SKU stock status price")
          .sort({ stock: 1 })
          .limit(20),
        Order.find()
          .populate("user", "name email")
          .sort({ createdAt: -1 })
          .limit(10),
      ]);
 
    const totalSales = salesAgg.length > 0 ? salesAgg[0].totalSales : 0;
 
    res.status(200).json({
      status: "ok",
      data: {
        totalSales,
        totalOrders,
        totalCustomers,
        totalProducts,
        lowStockProducts,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Admin: update product inventory
// @route   PUT /api/v1/admin/inventory/:productId
export const updateProductInventory = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ status: "error", message: "Invalid product ID" });
    }
 
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ status: "error", message: "Product not found" });
    }
 
    const { stock, adjustment } = req.body;
    const newStock = stock !== undefined ? stock : product.stock + adjustment;
 
    if (newStock < 0) {
      return res.status(400).json({ status: "error", message: "Stock cannot be negative" });
    }
 
    product.stock = newStock;
    if (product.stock === 0) {
      product.status = "out_of_stock";
    } else if (product.status === "out_of_stock") {
      product.status = "active";
    }
 
    await product.save();
 
    res.status(200).json({
      status: "ok",
      data: {
        id: product._id,
        name: product.name,
        SKU: product.SKU,
        stock: product.stock,
        status: product.status,
      },
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Admin: list all registered customers with pagination
// @route   GET /api/v1/admin/customers
export const getAllCustomers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;
 
    const filter = { role: "customer" };
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(req.query.search.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }
 
    const [customers, total] = await Promise.all([
      User.find(filter)
        .select("name email phone isActive createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);
 
    res.status(200).json({
      status: "ok",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Admin: block or activate a customer
// @route   PUT /api/v1/admin/customers/:id/status
export const updateCustomerStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
 
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid customer ID" });
    }
 
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ status: "error", message: "isActive must be a boolean" });
    }
 
    const customer = await User.findOneAndUpdate(
      { _id: id, role: "customer" },
      { isActive },
      { new: true }
    ).select("name email phone isActive createdAt");
 
    if (!customer) {
      return res.status(404).json({ status: "error", message: "Customer not found" });
    }
 
    res.status(200).json({
      status: "ok",
      message: isActive ? "Customer activated" : "Customer blocked",
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};
 
 
