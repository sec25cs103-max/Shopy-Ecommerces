import mongoose from "mongoose";
import Product from "../Models/productModel.js";
import cloudinary from "../cloudinary.js";
import { errorHandler } from "../Middleware/error.js";

// helper: upload one buffer to cloudinary
const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "products" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

/**
 * GET /api/product
 * Query: search, category, minPrice, maxPrice, sort, page, limit
 * sort: newest | oldest | price_asc | price_desc
 */
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 100);
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.search) {
      const regex = new RegExp(
        req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    if (req.query.category) filter.category = req.query.category;

    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
    };
    const sort = sortMap[req.query.sort] || sortMap.newest;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limit),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      products,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/product/categories/list
 */
export const getCategories = async (req, res, next) => {
  try {
    const categories = await Product.distinct("category");
    res.status(200).json({ success: true, categories });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/product/:productId   (product details page)
 */
export const getProduct = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId))
      return next(errorHandler(400, "Invalid product id"));

    const product = await Product.findById(productId);
    if (!product) return next(errorHandler(404, "Product not found"));

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/product   (admin)
 * multipart/form-data -> images (up to 5 files)
 */
export const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, category, brand, stock } = req.body;

    if (!name || !description || price === undefined || !category) {
      return next(
        errorHandler(400, "name, description, price and category are required")
      );
    }
    if (Number(price) < 0) return next(errorHandler(400, "Invalid price"));

    let images = [];
    if (req.files && req.files.length > 0) {
      try {
        images = await Promise.all(
          req.files.map((file) => uploadToCloudinary(file.buffer))
        );
      } catch (err) {
        console.error("Cloudinary upload error:", err);
        return next(errorHandler(500, "Failed to upload product images"));
      }
    }

    const product = await Product.create({
      name,
      description,
      price: Number(price),
      category,
      brand,
      stock: Number(stock) || 0,
      images,
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/product/:productId   (admin)
 * New images are ADDED to existing ones. To remove images send
 * removeImages=<url> (one or many) in the body.
 */
export const updateProduct = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId))
      return next(errorHandler(400, "Invalid product id"));

    const product = await Product.findById(productId);
    if (!product) return next(errorHandler(404, "Product not found"));

    const { name, description, price, category, brand, stock, removeImages } =
      req.body;

    if (typeof name === "string" && name.trim() !== "") product.name = name;
    if (typeof description === "string" && description.trim() !== "")
      product.description = description;
    if (price !== undefined && price !== "") {
      if (Number(price) < 0) return next(errorHandler(400, "Invalid price"));
      product.price = Number(price);
    }
    if (typeof category === "string" && category.trim() !== "")
      product.category = category;
    if (typeof brand === "string") product.brand = brand;
    if (stock !== undefined && stock !== "") {
      if (Number(stock) < 0) return next(errorHandler(400, "Invalid stock"));
      product.stock = Number(stock);
    }

    if (removeImages) {
      const toRemove = Array.isArray(removeImages) ? removeImages : [removeImages];
      product.images = product.images.filter((img) => !toRemove.includes(img));
    }

    if (req.files && req.files.length > 0) {
      try {
        const newImages = await Promise.all(
          req.files.map((file) => uploadToCloudinary(file.buffer))
        );
        product.images.push(...newImages);
      } catch (err) {
        console.error("Cloudinary upload error:", err);
        return next(errorHandler(500, "Failed to upload product images"));
      }
    }

    await product.save();
    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/product/:productId   (admin)
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId))
      return next(errorHandler(400, "Invalid product id"));

    const product = await Product.findByIdAndDelete(productId);
    if (!product) return next(errorHandler(404, "Product not found"));

    res.status(200).json({ success: true, message: "Product has been deleted" });
  } catch (error) {
    next(error);
  }
};