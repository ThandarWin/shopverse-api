
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import imagekit from "../config/imagekit.js";
import { slugify } from "../utils/slugify.js";

export class ProductServiceError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "ProductServiceError";
    this.statusCode = statusCode;
  }
}

function validateImages(images, imageFileIds) {
  if (!Array.isArray(images) ||
    !images.every((item) => typeof item === "string")) {
    throw new ProductServiceError("Images must be an array of URLs");
  }

  if (!Array.isArray(imageFileIds) ||
    !imageFileIds.every((item) => typeof item === "string")) {
    throw new ProductServiceError("Image file IDs must be an array");
  }

  if (images.length !== imageFileIds.length) {
    throw new ProductServiceError(
      "Each image must have a matching ImageKit file ID"
    );
  }
}


function validateInventoryFields(data) {
  if (data.lowStockThreshold !== undefined) {
    const threshold = Number(data.lowStockThreshold);

    if (!Number.isInteger(threshold) || threshold < 0) {
      throw new ProductServiceError(
        "Low stock threshold must be a non-negative whole number"
      );
    }
  }

  if (data.trackInventory !== undefined &&
    typeof data.trackInventory !== "boolean") {
    throw new ProductServiceError(
      "Track inventory must be true or false"
    );
  }

  if (data.expiryDate !== undefined &&
    data.expiryDate !== null &&
    data.expiryDate !== "") {
    const date = new Date(data.expiryDate);

    if (Number.isNaN(date.getTime())) {
      throw new ProductServiceError("Invalid expiry date");
    }
  }
}


async function validateCategory(category) {
  if (
    !mongoose.isValidObjectId(category) ||
    !(await Category.exists({ _id: category }))
  ) {
    throw new ProductServiceError("A valid category is required");
  }
}

export async function getProducts({ page = 1, limit = 12, category, search } = {}) {
  const filter = { isActive: true };

  if (category) {
    if (!mongoose.isValidObjectId(category)) {
      throw new ProductServiceError("Invalid category ID");
    }
    filter.category = category;
  }

  if (search?.trim()) {
    filter.$text = { $search: search.trim() };
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function getAllProducts() {
  return Product.find()
    .populate("category", "name slug")
    .sort({ createdAt: -1 });
}

export async function getProductById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ProductServiceError("Invalid product ID");
  }

  const product = await Product.findOne({
    _id: id,
    isActive: true,
  }).populate("category", "name slug");

  if (!product) {
    throw new ProductServiceError("Product not found", 404);
  }

  return product;
}

export async function createProduct(data) {
  const {
    name,
    description,
    price,
    compareAtPrice,
    category,
    images = [],
    imageFileIds = [],
    stock = 0,
    sku = "",
    isActive = true,
    isFeatured = false,
    lowStockThreshold = 5,
    trackInventory = true,
    expiryDate = null,
  } = data;

  if (!name?.trim() || !description?.trim() ||
    price === undefined || !category) {
    throw new ProductServiceError(
      "Name, description, price and category are required"
    );
  }

  if (
    !Number.isFinite(Number(price)) ||
    Number(price) < 0 ||
    !Number.isInteger(Number(stock)) ||
    Number(stock) < 0
  ) {
    throw new ProductServiceError("Price or stock value is invalid");
  }

  if (
    compareAtPrice !== undefined &&
    compareAtPrice !== null &&
    compareAtPrice !== "" &&
    (!Number.isFinite(Number(compareAtPrice)) ||
      Number(compareAtPrice) < 0)
  ) {
    throw new ProductServiceError("Compare-at price is invalid");
  }

  validateInventoryFields({
    lowStockThreshold,
    trackInventory,
    expiryDate,
  });
  await validateCategory(category);
  validateImages(images, imageFileIds);

  return Product.create({
    name: name.trim(),
    slug: slugify(name),
    description: description.trim(),
    price: Number(price),
    compareAtPrice:
      compareAtPrice === "" || compareAtPrice == null
        ? null
        : Number(compareAtPrice),
    category,
    images,
    imageFileIds,
    stock: Number(stock),
    sku,
    isActive,
    isFeatured,
    lowStockThreshold: Number(lowStockThreshold),
    trackInventory,
    expiryDate: expiryDate ? new Date(expiryDate) : null,
  });
}

export async function updateProduct(id, data) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ProductServiceError("Invalid product ID");
  }

  const product = await Product.findById(id);

  if (!product) {
    throw new ProductServiceError("Product not found", 404);
  }

  const allowed = [
    "name",
    "description",
    "price",
    "compareAtPrice",
    "category",
    "images",
    "imageFileIds",
    "stock",
    "sku",
    "isActive",
    "isFeatured",
    "lowStockThreshold",
    "trackInventory",
    "expiryDate",
  ];

  const updates = {};


  for (const key of allowed) {
    if (data[key] !== undefined) {
      updates[key] = data[key];
    }
  }

  validateInventoryFields(updates);

  if (updates.name !== undefined) {
    if (!String(updates.name).trim()) {
      throw new ProductServiceError("Product name cannot be empty");
    }

    updates.name = String(updates.name).trim();
    updates.slug = slugify(updates.name);
  }

  if (updates.category !== undefined) {
    await validateCategory(updates.category);
  }

  if (
    updates.price !== undefined &&
    (!Number.isFinite(Number(updates.price)) ||
      Number(updates.price) < 0)
  ) {
    throw new ProductServiceError("Price is invalid");
  }

  if (
    updates.compareAtPrice !== undefined &&
    updates.compareAtPrice !== null &&
    updates.compareAtPrice !== "" &&
    (!Number.isFinite(Number(updates.compareAtPrice)) ||
      Number(updates.compareAtPrice) < 0)
  ) {
    throw new ProductServiceError("Compare-at price is invalid");
  }

  if (
    updates.stock !== undefined &&
    (!Number.isInteger(Number(updates.stock)) ||
      Number(updates.stock) < 0)
  ) {
    throw new ProductServiceError(
      "Stock must be a non-negative whole number"
    );
  }

  if (updates.images !== undefined || updates.imageFileIds !== undefined) {
    const images = updates.images ?? product.images;
    const fileIds = updates.imageFileIds ?? product.imageFileIds ?? [];

    validateImages(images, fileIds);
  }

  if (updates.price !== undefined) {
    updates.price = Number(updates.price);
  }

  if (updates.stock !== undefined) {
    updates.stock = Number(updates.stock);
  }

  if (updates.compareAtPrice === "") {
    updates.compareAtPrice = null;
  } else if (updates.compareAtPrice != null) {
    updates.compareAtPrice = Number(updates.compareAtPrice);
  }

  if (updates.lowStockThreshold !== undefined) {
    updates.lowStockThreshold = Number(updates.lowStockThreshold);
  }

  if (updates.expiryDate !== undefined) {
    updates.expiryDate = updates.expiryDate
      ? new Date(updates.expiryDate)
      : null;
  }

  return Product.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate("category", "name slug");
}

export async function deleteProduct(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ProductServiceError("Invalid product ID");
  }

  const product = await Product.findByIdAndDelete(id);

  if (!product) {
    throw new ProductServiceError("Product not found", 404);
  }

  return product;
}

export function getImageUploadAuth() {
  if (!process.env.IMAGEKIT_PUBLIC_KEY) {
    throw new ProductServiceError(
      "ImageKit public key is not configured",
      500
    );
  }

  if (!process.env.IMAGEKIT_PRIVATE_KEY) {
    throw new ProductServiceError(
      "ImageKit private key is not configured",
      500
    );
  }

  const { token, expire, signature } =
    imagekit.helper.getAuthenticationParameters();

  return {
    token,
    expire,
    signature,
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  };
}

export async function getInventorySummary() {
  const now = new Date();

  const next30Days = new Date(now);
  next30Days.setDate(next30Days.getDate() + 30);

  const [
    totalProducts,
    totalStock,
    lowStockProducts,
    outOfStockProducts,
    expiringSoonProducts,
  ] = await Promise.all([
    Product.countDocuments(),

    Product.aggregate([
      { $group: { _id: null, total: { $sum: "$stock" } } },
    ]),

    Product.countDocuments({
      trackInventory: true,
      stock: { $gt: 0 },
      $expr: { $lte: ["$stock", "$lowStockThreshold"] },
    }),

    Product.countDocuments({
      trackInventory: true,
      stock: 0,
    }),

    Product.countDocuments({
      expiryDate: {
        $gte: now,
        $lte: next30Days,
      },
    }),
  ]);

  return {
    totalProducts,
    totalStock: totalStock[0]?.total || 0,
    lowStockProducts,
    outOfStockProducts,
    expiringSoonProducts,
  };
}

