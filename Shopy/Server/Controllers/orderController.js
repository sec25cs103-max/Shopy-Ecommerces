import mongoose from "mongoose";
import Order from "../Models/orderModel.js";
import Cart from "../Models/cartModel.js";
import Product from "../Models/productModel.js";
import { errorHandler } from "../Middleware/error.js";

// ---- pricing rules (change these as you like) ----
const FREE_SHIPPING_ABOVE = 500; // free shipping if items total > 500
const SHIPPING_FEE = 50;
const TAX_RATE = 0.05; // 5%

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * POST /api/order
 * Creates an order from the logged-in user's cart.
 * body: { shippingAddress: {fullName, phone, address, city, state, postalCode, country}, paymentMethod }
 */
export const createOrder = async (req, res, next) => {
  // products whose stock we already reduced (so we can roll back on failure)
  const reserved = [];

  try {
    const { shippingAddress, paymentMethod } = req.body;

    const required = ["fullName", "phone", "address", "city", "postalCode"];
    if (!shippingAddress || required.some((f) => !shippingAddress[f])) {
      return next(
        errorHandler(400, `Shipping address requires: ${required.join(", ")}`)
      );
    }

    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
    if (!cart || cart.items.length === 0)
      return next(errorHandler(400, "Your cart is empty"));

    const orderItems = [];

    for (const item of cart.items) {
      if (!item.product) {
        throw errorHandler(400, "A product in your cart is no longer available");
      }

      // atomic stock decrement: only succeeds if enough stock exists
      const updated = await Product.findOneAndUpdate(
        { _id: item.product._id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        throw errorHandler(
          400,
          `Not enough stock for "${item.product.name}"`
        );
      }

      reserved.push({ id: item.product._id, quantity: item.quantity });

      orderItems.push({
        product: item.product._id,
        name: item.product.name,
        image: item.product.images?.[0] || "",
        price: item.product.price,
        quantity: item.quantity,
      });
    }

    const itemsPrice = round2(
      orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
    );
    const shippingPrice = itemsPrice > FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
    const taxPrice = round2(itemsPrice * TAX_RATE);
    const totalPrice = round2(itemsPrice + shippingPrice + taxPrice);

    const order = await Order.create({
      user: req.user.id,
      orderItems,
      shippingAddress,
      paymentMethod: paymentMethod || "COD",
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
    });

    // empty the cart after a successful order
    cart.items = [];
    await cart.save();

    res.status(201).json({ success: true, message: "Order placed", order });
  } catch (error) {
    // roll back stock reductions if anything failed
    for (const r of reserved) {
      await Product.findByIdAndUpdate(r.id, { $inc: { stock: r.quantity } });
    }
    next(error);
  }
};

/**
 * GET /api/order/my-orders
 */
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/order/:orderId   (owner or admin)
 */
export const getOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId))
      return next(errorHandler(400, "Invalid order id"));

    const order = await Order.findById(orderId).populate("user", "username email");
    if (!order) return next(errorHandler(404, "Order not found"));

    if (!req.user.isAdmin && order.user._id.toString() !== req.user.id) {
      return next(errorHandler(403, "You are not allowed to view this order"));
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/order/cancel/:orderId   (owner or admin)
 * Only Pending / Processing orders can be cancelled. Stock is restored.
 */
export const cancelOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.isValidObjectId(orderId))
      return next(errorHandler(400, "Invalid order id"));

    const order = await Order.findById(orderId);
    if (!order) return next(errorHandler(404, "Order not found"));

    if (!req.user.isAdmin && order.user.toString() !== req.user.id) {
      return next(errorHandler(403, "You are not allowed to cancel this order"));
    }

    if (!["Pending", "Processing"].includes(order.status)) {
      return next(
        errorHandler(400, `Cannot cancel an order that is ${order.status}`)
      );
    }

    for (const item of order.orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    order.status = "Cancelled";
    await order.save();

    res.status(200).json({ success: true, message: "Order cancelled", order });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/order   (admin) - all orders
 * Query: status, startIndex, limit
 */
export const getAllOrders = async (req, res, next) => {
  try {
    const startIndex = parseInt(req.query.startIndex) || 0;
    const limit = parseInt(req.query.limit) || 20;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [orders, totalOrders, revenueAgg] = await Promise.all([
      Order.find(filter)
        .populate("user", "username email")
        .sort({ createdAt: -1 })
        .skip(startIndex)
        .limit(limit),
      Order.countDocuments(filter),
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      orders,
      totalOrders,
      totalRevenue: revenueAgg[0]?.total || 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/order/status/:orderId   (admin)
 * body: { status }
 */
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(orderId))
      return next(errorHandler(400, "Invalid order id"));

    const allowed = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
    if (!allowed.includes(status))
      return next(errorHandler(400, `Status must be one of: ${allowed.join(", ")}`));

    const order = await Order.findById(orderId);
    if (!order) return next(errorHandler(404, "Order not found"));

    if (order.status === "Cancelled")
      return next(errorHandler(400, "Cancelled orders cannot be updated"));
    if (order.status === "Delivered")
      return next(errorHandler(400, "Delivered orders cannot be updated"));

    // admin cancels -> restore stock
    if (status === "Cancelled") {
      for (const item of order.orderItems) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
    }

    order.status = status;

    if (status === "Delivered") {
      order.deliveredAt = new Date();
      // Cash on Delivery gets paid at delivery
      if (!order.isPaid) {
        order.isPaid = true;
        order.paidAt = new Date();
      }
    }

    await order.save();
    res.status(200).json({ success: true, message: "Order status updated", order });
  } catch (error) {
    next(error);
  }
};