import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { slugify } from "../utils/slugify.js";

export class CategoryServiceError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "CategoryServiceError";
    this.statusCode = statusCode;
  }
}

export async function getActiveCategories() {
  return Category.find({ isActive: true }).sort({ name: 1 });
}

export async function getAllCategories() {
  return Category.find().sort({ createdAt: -1 });
}

export async function createCategory(data) {
  const { name, description = "", image = "", isActive = true } = data;

  if (typeof name !== "string" || !name.trim()) {
    throw new CategoryServiceError("Category name is required");
  }

  return Category.create({
    name: name.trim(),
    slug: slugify(name),
    description,
    image,
    isActive,
  });
}

export async function updateCategory(id, data) {
  const updates = {};

  for (const key of ["name", "description", "image", "isActive"]) {
    if (data[key] !== undefined) updates[key] = data[key];
  }

  if (updates.name !== undefined) {
    if (!String(updates.name).trim()) {
      throw new CategoryServiceError("Category name cannot be empty");
    }

    updates.name = String(updates.name).trim();
    updates.slug = slugify(updates.name);
  }

  const category = await Category.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!category) {
    throw new CategoryServiceError("Category not found", 404);
  }

  return category;
}

export async function deleteCategory(id) {
  const usedByProducts = await Product.exists({ category: id });

  if (usedByProducts) {
    throw new CategoryServiceError(
      "This category has products. Move or delete those products before deleting the category.",
      409
    );
  }

  const category = await Category.findByIdAndDelete(id);

  if (!category) {
    throw new CategoryServiceError("Category not found", 404);
  }

  return category;
}
