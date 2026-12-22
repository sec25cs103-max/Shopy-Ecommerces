import express from "express";
import {
  getProducts,
  getCategories,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../Controllers/productController.js";
import { verifyToken } from "../Middleware/verifyUser.js";
import { verifyAdmin } from "../Middleware/verifyAdmin.js";
import upload from "../Middleware/multer.js";

const router = express.Router();

// PUBLIC
router.get("/", getProducts);
router.get("/categories/list", getCategories); // keep above "/:productId"
router.get("/:productId", getProduct);

// ADMIN ONLY  (images: up to 5 files, field name "images")
router.post(
  "/",
  verifyToken,
  verifyAdmin,
  upload.array("images", 5),
  createProduct,
);
router.put(
  "/:productId",
  verifyToken,
  verifyAdmin,
  upload.array("images", 5),
  updateProduct,
);
router.delete("/:productId", verifyToken, verifyAdmin, deleteProduct);

export default router;
