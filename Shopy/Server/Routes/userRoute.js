
import express from "express";

import {
  test,
  updateUser,
  deleteUser,
  signout,
  getUsers,
  getUser
} from "../Controllers/userController.js";

import { verifyToken } from "../Middleware/verifyUser.js";
import { verifyAdmin } from "../Middleware/verifyAdmin.js";
import upload from "../Middleware/multer.js";

const router = express.Router();

router.get("/test", test);

// Update profile
router.put(
  "/update/:userId",
  verifyToken,
  upload.single("profilePicture"),
  updateUser
);

// Delete user (admin only)
router.delete(
  "/delete/:userId",
  verifyToken,
  verifyAdmin,
  deleteUser
);

// Signout
router.post("/signout", verifyToken, signout);

// Get all users (admin only)
router.get(
  "/getusers",
  verifyToken,
  verifyAdmin,
  getUsers
);

// Get one user
router.get("/:userId", getUser);

export default router;
