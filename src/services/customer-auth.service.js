
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";

export class CustomerAuthError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = "CustomerAuthError";
        this.statusCode = statusCode;
    }
}

function createAccessToken(customer) {
    return jwt.sign(
        {
            sub: customer._id.toString(),
            role: "customer",
        },
        process.env.JWT_ACCESS_SECRET,
        {
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
        }
    );
}

function getPublicCustomer(customer) {
    return {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
    };
}

export async function registerCustomer(data) {
    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const password = String(data.password || "");

    if (!name || !email || !password) {
        throw new CustomerAuthError(
            "Name, email and password are required"
        );
    }

    if (name.length < 2 || name.length > 100) {
        throw new CustomerAuthError(
            "Name must be between 2 and 100 characters"
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new CustomerAuthError("Please enter a valid email address");
    }

    if (password.length < 8) {
        throw new CustomerAuthError(
            "Password must be at least 8 characters"
        );
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw new CustomerAuthError(
            "Password must not exceed 72 bytes"
        );
    }

    const existingCustomer = await Customer.findOne({ email });

    if (existingCustomer) {
        throw new CustomerAuthError(
            "This email is already registered",
            409
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let customer;

    try {
        customer = await Customer.create({
            name,
            email,
            password: hashedPassword,
            phone: String(data.phone || "").trim(),
            address: String(data.address || "").trim(),
        });
    } catch (error) {
        // Handles simultaneous registrations with the same email.
        if (error.code === 11000) {
            throw new CustomerAuthError(
                "This email is already registered",
                409
            );
        }

        throw error;
    }

    return {
        accessToken: createAccessToken(customer),
        customer: getPublicCustomer(customer),
    };
}

export async function loginCustomer(emailInput, passwordInput) {
    const email = String(emailInput || "").trim().toLowerCase();
    const password = String(passwordInput || "");

    if (!email || !password) {
        throw new CustomerAuthError(
            "Email and password are required"
        );
    }

    const customer = await Customer.findOne({ email }).select("+password");

    if (!customer || !(await bcrypt.compare(password, customer.password))) {
        throw new CustomerAuthError(
            "Invalid email or password",
            401
        );
    }

    if (!customer.isActive) {
        throw new CustomerAuthError(
            "Your account is inactive. Please contact support.",
            403
        );
    }

    return {
        accessToken: createAccessToken(customer),
        customer: getPublicCustomer(customer),
    };
}

export function getCustomerProfile(customer) {
    return getPublicCustomer(customer);
}
// Get all customers for admin
export async function getAllCustomers() {
    const customers = await Customer.find()
        .select("-password")
        .sort({ createdAt: -1 })
        .lean();

    return customers;
}
