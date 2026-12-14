
import {
    registerCustomer,
    loginCustomer,
    getCustomerProfile,
    getAllCustomers,
} from "../services/customer-auth.service.js";

export async function register(req, res, next) {
    try {
        const result = await registerCustomer(req.body || {});

        res.status(201).json({
            success: true,
            message: "Customer account created successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function login(req, res, next) {
    try {
        const result = await loginCustomer(
            req.body?.email,
            req.body?.password
        );

        res.json({
            success: true,
            message: "Login successful",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export function getMe(req, res) {
    res.json({
        success: true,
        data: getCustomerProfile(req.customer),
    });
}

export async function getAllCustomersController(req, res, next) {
    try {
        const customers = await getAllCustomers();

        res.json({
            success: true,
            data: customers,
        });
    } catch (error) {
        next(error);
    }
}
