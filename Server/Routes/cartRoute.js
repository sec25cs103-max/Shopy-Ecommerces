import express from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../Controllers/cartController.js";
import { verifyToken } from "../Middleware/verifyUser.js";

const router = express.Router();

// all cart routes need a logged-in user
router.get("/", verifyToken, getCart);
router.post("/add", verifyToken, addToCart);
router.put("/update", verifyToken, updateCartItem);
router.delete("/clear", verifyToken, clearCart); // keep above "/remove/:productId" style routes
router.delete("/remove/:productId", verifyToken, removeFromCart);

export default router;