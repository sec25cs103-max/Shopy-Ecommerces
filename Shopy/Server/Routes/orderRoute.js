import express from "express";
import {
  createOrder,
  getMyOrders,
  getOrder,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} from "../Controllers/orderController.js";
import { verifyToken } from "../Middleware/verifyUser.js";
import { verifyAdmin } from "../Middleware/verifyAdmin.js";

const router = express.Router();

// USER
router.post("/", verifyToken, createOrder);
router.get("/my-orders", verifyToken, getMyOrders); // keep above "/:orderId"
router.put("/cancel/:orderId", verifyToken, cancelOrder);

// ADMIN
router.get("/", verifyToken, verifyAdmin, getAllOrders);
router.put("/status/:orderId", verifyToken, verifyAdmin, updateOrderStatus);

// OWNER or ADMIN
router.get("/:orderId", verifyToken, getOrder);

export default router;