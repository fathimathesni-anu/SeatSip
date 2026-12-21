
const mongoose = require("mongoose");
const Order = require("../../models/shared/Order");

// Get the latest orders for the Admin Dashboard
const getRecentOrders = async (req, res) => {
  try {
    const requestedLimit = Number(req.query.limit) || 5;
    const limit = Math.min(Math.max(requestedLimit, 1), 50);

    const orders = await Order.find()
      .populate("customerId", "name phone")
      .populate("cafeId", "cafeName")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const formattedOrders = orders.map((order) => {
      const customerName =
        order.customerId?.name ||
        order.guestDetails?.name ||
        "Guest";

      return {
        _id: order._id,
        orderNumber: order.orderNumber,
        customerName,
        customerPhone:
          order.customerId?.phone ||
          order.guestDetails?.phone ||
          "",
        cafeName: order.cafeId?.cafeName || "Unknown Cafe",
        totalAmount: order.totalAmount,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        itemCount: order.items.reduce(
          (total, item) => total + item.quantity,
          0
        ),
        createdAt: order.createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedOrders.length,
      data: formattedOrders,
    });
  } catch (error) {
    console.error("Get Recent Admin Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve recent orders.",
    });
  }
};

module.exports = { getRecentOrders };
