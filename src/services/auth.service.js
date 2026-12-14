import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

export class AuthServiceError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "AuthServiceError";
    this.statusCode = statusCode;
  }
}

function createAccessToken(admin) {
  return jwt.sign(
    { sub: admin._id.toString(), role: "admin" },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m" }
  );
}

function getPublicAdmin(admin) {
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
  };
}

export async function createInitialAdmin() {
  const existingAdmin = await Admin.exists({});
  if (existingAdmin) {
    throw new AuthServiceError(
      "Admin setup has already been completed",
      409
    );
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (
    !ADMIN_NAME ||
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    ADMIN_PASSWORD.length < 12
  ) {
    throw new AuthServiceError(
      "Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in .env",
      500
    );
  }

  const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await Admin.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password,
  });

  return getPublicAdmin(admin);
}

export async function authenticateAdmin(emailInput, passwordInput) {
  const email = String(emailInput || "").trim().toLowerCase();
  const password = String(passwordInput || "");

  if (!email || !password) {
    throw new AuthServiceError("Email and password are required");
  }

  const admin = await Admin.findOne({ email }).select("+password");
  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    throw new AuthServiceError("Invalid email or password", 401);
  }

  return {
    accessToken: createAccessToken(admin),
    admin: getPublicAdmin(admin),
  };
}

export function getAdminProfile(admin) {
  return getPublicAdmin(admin);
}
