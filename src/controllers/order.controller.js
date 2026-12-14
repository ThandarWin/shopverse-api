import {
  createOrder as createOrderService,
  getAllOrders as getAllOrdersService,
  getOrderById as getOrderByIdService,
  updateOrderStatus as updateOrderStatusService,
  updatePaymentStatus as updatePaymentStatusService,
  getOrderStats as getOrderStatsService,
  getMyOrders as getMyOrdersService,
  cancelMyOrder as cancelMyOrderService,
  updateDeliveryInfo as updateDeliveryInfoService,
  cancelOrderByAdmin as cancelOrderByAdminService,
} from "../services/order.service.js";
import catchAsync from "../utils/catchAsync.js";

export async function createOrder(req, res, next) {
  try {
    const order = await createOrderService(
      req.customer._id,
      req.body || {}
    );

    return res.status(201).json({
      success: true,
      message: "Your order has been placed successfully.",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAllOrders(_req, res, next) {
  try {
    const orders = await getAllOrdersService();

    return res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOrderById(req, res, next) {
  try {
    const order = await getOrderByIdService(req.params.id);

    return res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const order = await updateOrderStatusService(
      req.params.id,
      req.body?.status
    );

    return res.json({
      success: true,
      message: "Order status updated successfully.",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updatePaymentStatus(req, res, next) {
  try {
    const order = await updatePaymentStatusService(
      req.params.id,
      req.body?.paymentStatus
    );

    return res.json({
      success: true,
      message: "Payment status updated successfully.",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOrderStats(_req, res, next) {
  try {
    const stats = await getOrderStatsService();

    return res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await getMyOrdersService(req.customer._id);

    return res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    return next(error);
  }
}

export const cancelMyOrder = catchAsync(async (req, res) => {
  const order = await cancelMyOrderService(
    req.customer._id,
    req.params.id
  );

  return res.status(200).json({
    success: true,
    message: "Order cancelled successfully.",
    data: order,
  });
});

export const cancelOrderByAdmin = catchAsync(async (req, res) => {
  const order = await cancelOrderByAdminService(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Order cancelled successfully by admin.",
    data: order,
  });
});


export const updateDeliveryInfo = catchAsync(async (req, res) => {
  const order = await updateDeliveryInfoService(
    req.params.id,
    req.body
  );

  return res.status(200).json({
    success: true,
    message: "Delivery information updated successfully.",
    data: order,
  });
});


