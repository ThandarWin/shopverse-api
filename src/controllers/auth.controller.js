import {
  authenticateAdmin,
  createInitialAdmin,
  getAdminProfile,
} from "../services/auth.service.js";

export async function setupAdmin(_req, res, next) {
  try {
    const admin = await createInitialAdmin();

    res.status(201).json({
      success: true,
      message: "Initial admin account created. You can now log in.",
      data: admin,
    });
  } catch (error) {
    next(error);
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const result = await authenticateAdmin(
      req.body.email,
      req.body.password
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export function getCurrentAdmin(req, res) {
  res.json({
    success: true,
    data: getAdminProfile(req.admin),
  });
}
