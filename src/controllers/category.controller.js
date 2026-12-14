import {
  createCategory,
  deleteCategory,
  getActiveCategories,
  getAllCategories,
  updateCategory,
} from "../services/category.service.js";

export async function listCategories(_req, res, next) {
  try {
    const categories = await getActiveCategories();
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
}

export async function listAdminCategories(_req, res, next) {
  try {
    const categories = await getAllCategories();
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
}

export async function addCategory(req, res, next) {
  try {
    const category = await createCategory(req.body);
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function editCategory(req, res, next) {
  try {
    const category = await updateCategory(req.params.id, req.body);
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function removeCategory(req, res, next) {
  try {
    await deleteCategory(req.params.id);
    res.json({ success: true, message: "Category deleted" });
  } catch (error) {
    next(error);
  }
}
