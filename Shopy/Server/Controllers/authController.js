import { errorHandler } from "../Middleware/error.js";
import User from "../Models/userModel.js";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";

const COOKIE_DAYS = Math.max(1, Number(process.env.COOKIE_EXPIRES_IN || 7));
const TOKEN_EXPIRES_IN = process.env.JWT_EXPIRES_IN || `${COOKIE_DAYS}d`;

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
  // Frontend calls /api through a Netlify same-origin proxy, so Lax is enough
  // and avoids relying on third-party cookies.
  sameSite: "lax",
  path: "/",
  maxAge: COOKIE_DAYS * 24 * 60 * 60 * 1000,
});

const createAuthToken = (user) => {
  if (!process.env.JWT_SECRET_KEY) {
    throw new Error("JWT_SECRET_KEY is missing from environment variables");
  }

  return jwt.sign(
    { id: user._id.toString(), isAdmin: Boolean(user.isAdmin) },
    process.env.JWT_SECRET_KEY,
    { expiresIn: TOKEN_EXPIRES_IN }
  );
};

const sendSignedInUser = (res, user) => {
  const token = createAuthToken(user);
  const { password, ...safeUser } = user.toObject
    ? user.toObject()
    : user._doc;

  return res
    .status(200)
    .cookie("access_token", token, getCookieOptions())
    .json({ success: true, ...safeUser });
};

// SIGNUP
export const signup = async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with that email or username already exists",
      });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    const newUser = await User.create({
      username,
      email: email.toLowerCase(),
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "Signup successful. Please sign in.",
      userId: newUser._id,
    });
  } catch (error) {
    return next(error);
  }
};

// SIGNIN
export const signin = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const validUser = await User.findOne({ email: email.toLowerCase() });

    if (!validUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const validPassword = await bcryptjs.compare(password, validUser.password);

    if (!validPassword) {
      return res.status(400).json({
        success: false,
        message: "Invalid password",
      });
    }

    return sendSignedInUser(res, validUser);
  } catch (error) {
    return next(error);
  }
};

// GOOGLE AUTH
export const googleAuth = async (req, res, next) => {
  try {
    const { email, name, googlePhotoUrl } = req.body || {};

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: "Google account email and name are required",
      });
    }

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      const generatedPassword =
        `${Math.random().toString(36).slice(-10)}${Math.random()
          .toString(36)
          .slice(-10)}`;

      const hashedPassword = await bcryptjs.hash(generatedPassword, 10);
      const baseUsername = name.toLowerCase().replace(/\s+/g, "");
      const username = `${baseUsername}${Math.random()
        .toString(10)
        .slice(-4)}`;

      user = await User.create({
        username,
        email: email.toLowerCase(),
        password: hashedPassword,
        profilePicture: googlePhotoUrl,
      });
    }

    return sendSignedInUser(res, user);
  } catch (error) {
    return next(error);
  }
};
