
import { errorHandler } from "../Middleware/error.js";
import bcryptjs from "bcryptjs";
import User from "../Models/userModel.js";
import cloudinary from "../cloudinary.js";

// Test API
export const test = (req, res) => {
  res.status(200).json({
    message: "Test API is working"
  });
};

// Update User
export const updateUser = async (req, res, next) => {
  try {
    if (!req.user || req.user.id !== req.params.userId) {
      return next(
        errorHandler(403, "You are not allowed to update this user")
      );
    }

    const currentUser = await User.findById(req.params.userId);

    if (!currentUser) {
      return next(errorHandler(404, "User not found"));
    }

    const updateData = {};

    // Username validation
    if (typeof req.body.username === "string") {
      const username = req.body.username.trim();

      if (username) {
        if (username.length < 7 || username.length > 20) {
          return next(
            errorHandler(400, "Username must be between 7 and 20 characters")
          );
        }

        if (!/^[a-z0-9.]+$/.test(username)) {
          return next(
            errorHandler(
              400,
              "Username must contain lowercase letters, numbers or dots only"
            )
          );
        }

        updateData.username = username;
      }
    }

    // Email validation
    if (typeof req.body.email === "string") {
      const email = req.body.email.trim().toLowerCase();

      if (email) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return next(errorHandler(400, "Invalid email address"));
        }

        updateData.email = email;
      }
    }

    // Password update
    if (
      typeof req.body.password === "string" &&
      req.body.password.trim() !== ""
    ) {
      if (req.body.password.length < 6) {
        return next(
          errorHandler(400, "Password must be at least 6 characters")
        );
      }

      updateData.password = await bcryptjs.hash(req.body.password, 10);
    }

    // Profile picture upload
    if (req.file) {
      try {
        const profilePictureUrl = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "profile_pictures" },
            (error, result) => {
              if (error) return reject(error);
              resolve(result.secure_url);
            }
          );

          stream.end(req.file.buffer);
        });

        updateData.profilePicture = profilePictureUrl;
      } catch (error) {
        console.error("Cloudinary upload error:", error);
        return next(
          errorHandler(500, "Failed to upload profile picture")
        );
      }
    }

    if (Object.keys(updateData).length === 0) {
      return next(errorHandler(400, "No valid fields provided for update"));
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return next(errorHandler(404, "User not found"));
    }

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Update user error:", error);
    next(error);
  }
};

// Get Current User
export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return next(errorHandler(404, "User not found"));
    }

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

// Delete User
export const deleteUser = async (req, res, next) => {
  try {
    if (
      !req.user ||
      (!req.user.isAdmin && req.user.id !== req.params.userId)
    ) {
      return next(
        errorHandler(403, "You are not allowed to delete this user")
      );
    }

    const deletedUser = await User.findByIdAndDelete(req.params.userId);

    if (!deletedUser) {
      return next(errorHandler(404, "User not found"));
    }

    res.status(200).json({
      message: "User has been deleted"
    });
  } catch (error) {
    next(error);
  }
};

// Signout
export const signout = (req, res, next) => {
  try {
    res
      .clearCookie("access_token", {
        httpOnly: true,
        secure:
          process.env.NODE_ENV === "production" ||
          process.env.VERCEL === "1",
        sameSite: "lax",
        path: "/"
      })
      .status(200)
      .json({
        message: "User has been signed out"
      });
  } catch (error) {
    next(error);
  }
};

// Get All Users (Admin Only)
export const getUsers = async (req, res, next) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return next(
        errorHandler(403, "You are not allowed to see all users")
      );
    }

    const startIndex = Math.max(
      0,
      parseInt(req.query.startIndex, 10) || 0
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 9)
    );

    const sortDirection = req.query.sort === "asc" ? 1 : -1;

    const users = await User.find()
      .sort({ createdAt: sortDirection })
      .skip(startIndex)
      .limit(limit)
      .select("-password");

    const totalUsers = await User.countDocuments();

    const now = new Date();

    const oneMonthAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      now.getDate()
    );

    const lastMonthUsers = await User.countDocuments({
      createdAt: { $gte: oneMonthAgo }
    });

    res.status(200).json({
      users,
      totalUsers,
      lastMonthUsers
    });
  } catch (error) {
    next(error);
  }
};

// Get Single User
export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select("-password");

    if (!user) {
      return next(errorHandler(404, "User not found"));
    }

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};
