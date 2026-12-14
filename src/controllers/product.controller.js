
import {
  getProducts,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getImageUploadAuth,
  getInventorySummary,
} from "../services/product.service.js";

export async function listProducts(req, res, next) {
  try {
    const page = Math.max(
      Number.parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(Number.parseInt(req.query.limit, 10) || 12, 1),
      50
    );

    const result = await getProducts({
      page,
      limit,
      category: req.query.category,
      search: req.query.search,
    });

    res.json({
      success: true,
      data: result.products,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function listAdminProducts(req, res, next) {
  try {
    const products = await getAllProducts();

    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProduct(req, res, next) {
  try {
    const product = await getProductById(req.params.id);

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function addProduct(req, res, next) {
  try {
    const product = await createProduct(req.body);

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function editProduct(req, res, next) {
  try {
    const product = await updateProduct(
      req.params.id,
      req.body
    );

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeProduct(req, res, next) {
  try {
    await deleteProduct(req.params.id);

    res.json({
      success: true,
      message: "Product deleted",
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductUploadAuth(req, res, next) {
  try {
    const auth = getImageUploadAuth();

    res.json({
      success: true,
      data: auth,
    });
  } catch (error) {
    next(error);
  }
}

export async function getInventorySummaryController(req, res, next) {
  try {
    const summary = await getInventorySummary();

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

