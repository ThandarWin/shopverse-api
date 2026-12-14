
import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";

export async function requireCustomer(req, res, next) {
  try {
    const header = req.headers.authorization || "";

    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Customer authentication required",
      });
    }

    const payload = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );

    // Reject admin tokens and other token types.
    if (payload.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Customer access only",
      });
    }

    const customer = await Customer.findById(payload.sub);

    if (!customer || !customer.isActive) {
      return res.status(401).json({
        success: false,
        message: "Customer account not found or inactive",
      });
    }

    req.customer = customer;

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired customer access token",
    });
  }
}
