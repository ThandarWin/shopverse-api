import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export class OrderServiceError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "OrderServiceError";
    this.statusCode = statusCode;
  }
}

async function runWithOrderError(message, operation) {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw error;
    }

    console.error(message, error);
    throw new OrderServiceError(message, 500);
  }
}

export async function createOrder(customerId, data = {}) {
  const { items, delivery } = data;
  const requiredFields = ["fullName", "phone", "address", "city"];

  if (
    !delivery ||
    requiredFields.some(
      (field) =>
        typeof delivery[field] !== "string" ||
        !delivery[field].trim()
    )
  ) {
    throw new OrderServiceError(
      "Please provide all required delivery details."
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderServiceError("Your cart is empty.");
  }

  const quantities = new Map();

  for (const item of items) {
    const productId = item?.productId;
    const quantity = Number(item?.quantity);

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      throw new OrderServiceError("Invalid product or quantity.");
    }

    quantities.set(
      productId,
      (quantities.get(productId) || 0) + quantity
    );
  }

  const stockUpdates = [];

  try {
    const productIds = [...quantities.keys()];
    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
    });

    if (products.length !== productIds.length) {
      throw new OrderServiceError(
        "One or more products are unavailable."
      );
    }

    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );
    const orderItems = [];
    let subtotal = 0;

    for (const [productId, quantity] of quantities) {
      const product = productMap.get(productId);

      if (!product || product.stock < quantity) {
        throw new OrderServiceError(
          `Not enough stock for ${product?.name || "a product"}.`
        );
      }

      const price = product.price;
      const total = price * quantity;

      subtotal += total;
      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0] || "",
        price,
        quantity,
        total,
      });
    }

    for (const item of orderItems) {
      const result = await Product.updateOne(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity },
        }
      );

      if (result.modifiedCount !== 1) {
        throw new OrderServiceError(
          `${item.name} is out of stock or has insufficient stock.`,
          409
        );
      }

      stockUpdates.push(item);
    }

    return await Order.create({
      customer: customerId,
      items: orderItems,
      delivery: {
        fullName: delivery.fullName.trim(),
        phone: delivery.phone.trim(),
        address: delivery.address.trim(),
        city: delivery.city.trim(),
        notes: String(delivery.notes || "").trim(),
      },
      subtotal,
      shippingFee: 0,
      total: subtotal,
      paymentMethod: "cod",
      paymentStatus: "pending",
      status: "pending",
    });
  } catch (error) {
    for (const item of stockUpdates) {
      try {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } }
        );
      } catch (rollbackError) {
        console.error("Stock rollback failed:", rollbackError);
      }
    }

    if (error instanceof OrderServiceError) {
      throw error;
    }

    console.error("Create order error:", error);
    throw new OrderServiceError(
      "Unable to place your order. Please try again.",
      500
    );
  }
}

export async function getAllOrders() {
  return runWithOrderError("Unable to load orders.", () =>
    Order.find()
      .populate("customer", "name email phone")
      .sort({ createdAt: -1 })
      .lean()
  );
}

export async function getOrderById(id) {
  return runWithOrderError("Unable to load order details.", async () => {
    const order = await Order.findById(id)
      .populate("customer", "name email phone")
      .populate("items.product", "name slug");

    if (!order) {
      throw new OrderServiceError("Order not found.", 404);
    }

    return order;
  });
}


const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export async function updateOrderStatus(id, status) {
  if (!ORDER_STATUSES.includes(status)) {
    throw new OrderServiceError("Invalid order status.");
  }

  return runWithOrderError("Unable to update order status.", async () => {
    const order = await Order.findById(id);

    if (!order) {
      throw new OrderServiceError("Order not found.", 404);
    }

    if (!ALLOWED_TRANSITIONS[order.status]?.includes(status)) {
      throw new OrderServiceError(
        `Cannot change order from ${order.status} to ${status}.`
      );
    }

    if (status === "shipped") {
      if (!order.deliveryService?.trim() || !order.trackingNumber?.trim()) {
        throw new OrderServiceError(
          "Please enter the delivery service and tracking number before shipping."
        );
      }
    }

    order.status = status;

    if (status === "shipped") {
      order.shippedAt = new Date();
    }

    if (status === "delivered") {
      order.deliveredAt = new Date();
    }

    await order.save();

    return Order.findById(order._id)
      .populate("customer", "name email phone");
  });
}


export async function updateDeliveryInfo(id, data = {}) {
  const deliveryService = String(data.deliveryService || "").trim();
  const trackingNumber = String(data.trackingNumber || "").trim();

  if (!deliveryService || !trackingNumber) {
    throw new OrderServiceError(
      "Delivery service and tracking number are required."
    );
  }

  return runWithOrderError(
    "Unable to update delivery information.",
    async () => {
      const order = await Order.findOneAndUpdate(
        {
          _id: id,
          status: "processing",
        },
        {
          $set: {
            deliveryService,
            trackingNumber,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      ).populate("customer", "name email phone");

      if (!order) {
        throw new OrderServiceError(
          "Order not found or is not being processed.",
          404
        );
      }

      return order;
    }
  );
}

export async function cancelMyOrder(customerId, orderId) {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new OrderServiceError("Invalid order ID.");
  }

  return runWithOrderError(
    "Unable to cancel order.",
    async () => {
      const session = await mongoose.startSession();
      let cancelledOrder;

      try {
        await session.withTransaction(async () => {
          const order = await Order.findOne({
            _id: orderId,
            customer: customerId,
          }).session(session);

          if (!order) {
            throw new OrderServiceError("Order not found.", 404);
          }

          if (!["pending", "confirmed"].includes(order.status)) {
            throw new OrderServiceError(
              "This order can no longer be cancelled."
            );
          }

          // Restore stock inside the same transaction.
          for (const item of order.items) {
            const result = await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session }
            );

            if (result.modifiedCount !== 1) {
              throw new OrderServiceError(
                `Unable to restore stock for ${item.name}.`,
                409
              );
            }
          }

          order.status = "cancelled";
          await order.save({ session });

          cancelledOrder = order;
        });

        return cancelledOrder;
      } finally {
        await session.endSession();
      }
    }
  );
}

export const cancelOrderByAdmin = async (orderId) => {
  return runWithOrderError(
    "Unable to cancel order by admin.",
    async () => {
      const session = await mongoose.startSession();

      try {
        let cancelledOrder;

        await session.withTransaction(async () => {
          const order = await Order.findById(orderId).session(session);

          if (!order) {
            throw new OrderServiceError("Order not found.", 404);
          }

          if (
            !["pending", "confirmed", "processing"].includes(order.status)
          ) {
            throw new OrderServiceError(
              "This order cannot be cancelled.",
              400
            );
          }

          // Restore product stock
          for (const item of order.items) {
            const result = await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session }
            );

            if (result.modifiedCount !== 1) {
              throw new OrderServiceError(
                `Unable to restore stock for ${item.name}.`,
                409
              );
            }
          }

          // Update order status
          order.status = "cancelled";

          await order.save({ session });

          cancelledOrder = order;
        });

        return cancelledOrder;
      } finally {
        await session.endSession();
      }
    }
  );
};



export async function updatePaymentStatus(id, paymentStatus) {
  if (!["pending", "paid"].includes(paymentStatus)) {
    throw new OrderServiceError("Invalid payment status.");
  }

  return runWithOrderError("Unable to update payment status.", async () => {
    const order = await Order.findById(id);

    if (!order) {
      throw new OrderServiceError("Order not found.", 404);
    }

    if (paymentStatus === "paid" && order.status !== "delivered") {
      throw new OrderServiceError(
        "COD payment can only be marked paid after delivery."
      );
    }

    order.paymentStatus = paymentStatus;
    await order.save();

    return order.populate("customer", "name email phone");
  });
}

export async function getOrderStats() {
  return runWithOrderError("Unable to load order statistics.", async () => {
    const [totalOrders, pendingOrders, shippedOrders, deliveredOrders, sales] =
      await Promise.all([
        Order.countDocuments(),
        Order.countDocuments({ status: "pending" }),
        Order.countDocuments({ status: "shipped" }),
        Order.countDocuments({ status: "delivered" }),
        Order.aggregate([
          { $match: { status: "delivered" } },
          { $group: { _id: null, total: { $sum: "$total" } } },
        ]),
      ]);

    return {
      totalOrders,
      pendingOrders,
      shippedOrders,
      deliveredOrders,
      totalSales: sales[0]?.total || 0,
    };
  });
}

export async function getMyOrders(customerId) {
  return runWithOrderError("Unable to load orders.", () =>
    Order.find({ customer: customerId })
      .sort({ createdAt: -1 })
      .lean()
  );
}
