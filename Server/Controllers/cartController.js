import mongoose from "mongoose";
import Cart from "../Models/cartModel.js";
import Product from "../Models/productModel.js";
import { errorHandler } from "../Middleware/error.js";

// helper: build cart response with live prices + totals
const formatCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");

  if (!cart) return { items: [], totalItems: 0, totalPrice: 0 };

  // drop items whose product was deleted
  const validItems = cart.items.filter((i) => i.product);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({
      product: i.product._id,
      quantity: i.quantity,
    }));
    await cart.save();
  }

  const items = validItems.map((i) => ({
    product: i.product,
    quantity: i.quantity,
    subtotal: i.product.price * i.quantity,
  }));

  return {
    items,
    totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
    totalPrice: items.reduce((sum, i) => sum + i.subtotal, 0),
  };
};

/**
 * GET /api/cart
 */
export const getCart = async (req, res, next) => {
  try {
    const cart = await formatCart(req.user.id);
    res.status(200).json({ success: true, cart });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/cart/add   body: { productId, quantity }
 */
export const addToCart = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const quantity = parseInt(req.body.quantity) || 1;

    if (!mongoose.isValidObjectId(productId))
      return next(errorHandler(400, "Invalid product id"));
    if (quantity < 1) return next(errorHandler(400, "Quantity must be at least 1"));

    const product = await Product.findById(productId);
    if (!product) return next(errorHandler(404, "Product not found"));
    if (product.stock < 1) return next(errorHandler(400, "Product is out of stock"));

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) cart = new Cart({ user: req.user.id, items: [] });

    const existing = cart.items.find((i) => i.product.toString() === productId);
    const newQty = (existing ? existing.quantity : 0) + quantity;

    if (newQty > product.stock) {
      return next(
        errorHandler(400, `Only ${product.stock} item(s) available in stock`)
      );
    }

    if (existing) existing.quantity = newQty;
    else cart.items.push({ product: productId, quantity });

    await cart.save();

    res
      .status(200)
      .json({ success: true, message: "Added to cart", cart: await formatCart(req.user.id) });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/cart/update   body: { productId, quantity }
 * Sets the quantity to an exact value.
 */
export const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const quantity = parseInt(req.body.quantity);

    if (!mongoose.isValidObjectId(productId))
      return next(errorHandler(400, "Invalid product id"));
    if (!quantity || quantity < 1)
      return next(errorHandler(400, "Quantity must be at least 1"));

    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return next(errorHandler(404, "Cart not found"));

    const item = cart.items.find((i) => i.product.toString() === productId);
    if (!item) return next(errorHandler(404, "Item not in cart"));

    const product = await Product.findById(productId);
    if (!product) return next(errorHandler(404, "Product not found"));
    if (quantity > product.stock) {
      return next(
        errorHandler(400, `Only ${product.stock} item(s) available in stock`)
      );
    }

    item.quantity = quantity;
    await cart.save();

    res
      .status(200)
      .json({ success: true, message: "Cart updated", cart: await formatCart(req.user.id) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/cart/remove/:productId
 */
export const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId))
      return next(errorHandler(400, "Invalid product id"));

    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return next(errorHandler(404, "Cart not found"));

    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();

    res
      .status(200)
      .json({ success: true, message: "Item removed", cart: await formatCart(req.user.id) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/cart/clear
 */
export const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user.id }, { $set: { items: [] } });
    res.status(200).json({
      success: true,
      message: "Cart cleared",
      cart: { items: [], totalItems: 0, totalPrice: 0 },
    });
  } catch (error) {
    next(error);
  }
};