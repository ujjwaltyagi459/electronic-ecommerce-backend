import mongoose from "mongoose";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Address from "../models/Address.js";
import Product from "../models/Product.js";

// Helper to validate cart, address, stock and compute backend totals
const prepareOrderSummary = async (userId, addressId) => {
  const [cart, address] = await Promise.all([
    Cart.findOne({ user: userId }).populate("items.product"),
    Address.findOne({ _id: addressId, user: userId }),
  ]);

  if (!address) {
    return { error: { status: 404, message: "Shipping address not found" } };
  }

  if (!cart || cart.items.length === 0) {
    return { error: { status: 400, message: "Cart is empty" } };
  }

  const orderItems = [];
  let itemsTotal = 0;

  for (const item of cart.items) {
    const product = item.product;
    if (!product || product.status !== "active") {
      return {
        error: {
          status: 400,
          message: `Product ${product?.name || "unknown"} is unavailable`,
        },
      };
    }

    if (product.stock < item.quantity) {
      return {
        error: {
          status: 400,
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}`,
        },
      };
    }

    const unitPrice = product.salePrice !== null && product.salePrice !== undefined
      ? product.salePrice
      : product.price;
    const subtotal = unitPrice * item.quantity;
    itemsTotal += subtotal;

    orderItems.push({
      product: product._id,
      name: product.name,
      SKU: product.SKU,
      price: unitPrice,
      quantity: item.quantity,
      subtotal,
    });
  }

  const shippingFee = 0;
  const totalAmount = itemsTotal + shippingFee;

  return {
    cart,
    address,
    orderItems,
    itemsTotal,
    shippingFee,
    totalAmount,
  };
};

// @desc    Checkout preview: validate cart, address, stock and calculate totals
// @route   POST /api/v1/orders/checkout
export const checkout = async (req, res, next) => {
  try {
    const summary = await prepareOrderSummary(req.user._id, req.body.addressId);
    if (summary.error) {
      return res.status(summary.error.status).json({
        status: "error",
        message: summary.error.message,
      });
    }

    res.status(200).json({
      status: "ok",
      data: {
        items: summary.orderItems,
        shippingAddress: summary.address,
        itemsTotal: summary.itemsTotal,
        shippingFee: summary.shippingFee,
        totalAmount: summary.totalAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create order from cart, validate & reduce stock safely
// @route   POST /api/v1/orders
export const createOrder = async (req, res, next) => {
  try {
    const summary = await prepareOrderSummary(req.user._id, req.body.addressId);
    if (summary.error) {
      return res.status(summary.error.status).json({
        status: "error",
        message: summary.error.message,
      });
    }

    // Atomically decrement stock for each item; rollback if any fails
    const decremented = [];
    for (const item of summary.orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        for (const prev of decremented) {
          await Product.findByIdAndUpdate(prev.product, { $inc: { stock: prev.quantity } });
        }
        return res.status(400).json({
          status: "error",
          message: `Insufficient stock for ${item.name}`,
        });
      }

      decremented.push(item);
    }

    const order = await Order.create({
      user: req.user._id,
      items: summary.orderItems,
      shippingAddress: {
        fullName: summary.address.fullName,
        phone: summary.address.phone,
        street: summary.address.street,
        city: summary.address.city,
        state: summary.address.state,
        postalCode: summary.address.postalCode,
        country: summary.address.country,
      },
      itemsTotal: summary.itemsTotal,
      shippingFee: summary.shippingFee,
      totalAmount: summary.totalAmount,
      paymentMethod: req.body.paymentMethod || "COD",
      status: "pending",
    });

    // Clear user's cart after successful order creation
    summary.cart.items = [];
    await summary.cart.save();

    res.status(201).json({
      status: "ok",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List logged-in customer's orders
// @route   GET /api/v1/orders
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      status: "ok",
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order details (owner or admin)
// @route   GET /api/v1/orders/:id
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid order ID" });
    }

    const query = req.user.role === "admin" ? { _id: id } : { _id: id, user: req.user._id };
    const order = await Order.findOne(query).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ status: "error", message: "Order not found" });
    }

    res.status(200).json({
      status: "ok",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel customer's own order (only if pending or confirmed)
// @route   PUT /api/v1/orders/:id/cancel
export const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid order ID" });
    }

    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return res.status(404).json({ status: "error", message: "Order not found" });
    }

    if (!["pending", "confirmed"].includes(order.status)) {
      return res.status(400).json({
        status: "error",
        message: `Cannot cancel order with status '${order.status}'`,
      });
    }

    order.status = "cancelled";
    await order.save();

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }

    res.status(200).json({
      status: "ok",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: list all orders
// @route   GET /api/v1/orders/admin/all
export const getAllOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "ok",
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: update order status
// @route   PUT /api/v1/orders/admin/:id/status
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "error", message: "Invalid order ID" });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ status: "error", message: "Order not found" });
    }

    const previousStatus = order.status;
    order.status = req.body.status;
    await order.save();

    // Restore stock if admin transitions a non-cancelled order to cancelled
    if (previousStatus !== "cancelled" && order.status === "cancelled") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }

    res.status(200).json({
      status: "ok",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};
