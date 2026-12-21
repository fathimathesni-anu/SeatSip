
const crypto = require("crypto");
const mongoose = require("mongoose");

const GuestSession = require("../models/shared/GuestSession");
const Product = require("../models/shared/Product");
const Order = require("../models/shared/Order");
const OrderStatusHistory = require("../models/shared/OrderStatusHistory");

// ========================================
// GUEST SESSION ACTIVITY HELPER
// ========================================

const refreshGuestSessionActivity = async (guestSession) => {
  const now = new Date();

  guestSession.lastActivityAt = now;

  guestSession.expiresAt = new Date(
    now.getTime() + 30 * 60 * 1000
  );

  await guestSession.save();
};

// ========================================
// CREATE A GUEST ORDER
// ========================================

const createGuestOrder = async (req, res) => {
  let savedOrder = null;

  try {
    const { items, guestDetails = {} } = req.body;

    // 1. Validate guest session token
    const guestSessionToken = req.headers["x-guest-session-token"];

    if (
      !guestSessionToken ||
      !/^[a-fA-F0-9]{64}$/.test(guestSessionToken)
    ) {
      return res.status(401).json({
        success: false,
        message: "A valid guest session token is required.",
      });
    }

    const sessionTokenHash = crypto
      .createHash("sha256")
      .update(guestSessionToken)
      .digest("hex");

    const guestSession = await GuestSession.findOne({
      sessionTokenHash,
      status: "Active",
      expiresAt: { $gt: new Date() },
    });

    if (!guestSession) {
      return res.status(401).json({
        success: false,
        message:
          "Guest session is invalid or expired. Please scan the QR code again.",
      });
    }

    // 2. Validate order items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one product to your order.",
      });
    }

    const requestedItems = [];

    for (const item of items) {
      if (!mongoose.Types.ObjectId.isValid(item.productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID.",
        });
      }

      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({
          success: false,
          message: "Product quantity must be between 1 and 50.",
        });
      }

      requestedItems.push({
        productId: item.productId,
        quantity,
        selectedSize: item.selectedSize || "Regular",
        instructions:
          typeof item.instructions === "string"
            ? item.instructions.trim().slice(0, 300)
            : "",
      });
    }

    // 3. Fetch available products belonging to this cafe
    const productIds = [
      ...new Set(requestedItems.map((item) => item.productId.toString())),
    ];

    const products = await Product.find({
      _id: { $in: productIds },
      cafeId: guestSession.cafeId,
      isAvailable: true,
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message:
          "One or more products are unavailable or do not belong to this cafe.",
      });
    }

    const productMap = new Map(
      products.map((product) => [
        product._id.toString(),
        product,
      ])
    );

    // 4. Calculate order items and total using database prices
    const orderItems = requestedItems.map((item) => {
      const product = productMap.get(item.productId.toString());
      const unitPrice = Number(product.price);
      const subtotal = unitPrice * item.quantity;

      return {
        productId: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice,
        selectedSize: item.selectedSize,
        addons: [],
        instructions: item.instructions,
        subtotal,
      };
    });

    const totalAmount = orderItems.reduce(
      (total, item) => total + item.subtotal,
      0
    );

    // 5. Generate a unique order number
    const orderNumber =
      `PLT-${Date.now().toString(36).toUpperCase()}-` +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    // 6. Create the order
    savedOrder = new Order({
      orderNumber,
      customerId: null,
      guestSessionId: guestSession._id,

      guestDetails: {
        name:
          typeof guestDetails.name === "string"
            ? guestDetails.name.trim().slice(0, 100)
            : "",
        phone:
          typeof guestDetails.phone === "string"
            ? guestDetails.phone.trim()
            : "",
      },

      cafeId: guestSession.cafeId,
      tableId: guestSession.tableId,
      items: orderItems,
      totalAmount,
      paymentMethod: "Pay at Counter",
      paymentStatus: "Pending",
      orderStatus: "Order Received",
    });

    await savedOrder.save();

    // 7. Create initial order status history
    try {
      await OrderStatusHistory.create({
        orderId: savedOrder._id,
        previousStatus: null,
        newStatus: "Order Received",
        note: "Guest order placed successfully.",
      });
    } catch (historyError) {
      await Order.deleteOne({ _id: savedOrder._id });
      throw historyError;
    }

    // 8. Refresh guest session activity and expiry
    await refreshGuestSessionActivity(guestSession);

    return res.status(201).json({
      success: true,
      message: "Guest order placed successfully.",
      order: {
        orderId: savedOrder._id,
        orderNumber: savedOrder.orderNumber,
        cafeId: savedOrder.cafeId,
        tableId: savedOrder.tableId,
        items: savedOrder.items,
        totalAmount: savedOrder.totalAmount,
        paymentMethod: savedOrder.paymentMethod,
        paymentStatus: savedOrder.paymentStatus,
        orderStatus: savedOrder.orderStatus,
        createdAt: savedOrder.createdAt,
      },
    });
  } catch (error) {
    console.error("Create Guest Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to place your order.",
    });
  }
};

// ========================================
// GET GUEST ORDER TRACKING
// ========================================

const getGuestOrderTracking = async (req, res) => {
  try {
    const { orderId } = req.params;
    const guestSessionToken = req.headers["x-guest-session-token"];

    // 1. Validate order ID
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    // 2. Validate guest session token
    if (
      !guestSessionToken ||
      !/^[a-fA-F0-9]{64}$/.test(guestSessionToken)
    ) {
      return res.status(401).json({
        success: false,
        message: "A valid guest session token is required.",
      });
    }

    const sessionTokenHash = crypto
      .createHash("sha256")
      .update(guestSessionToken)
      .digest("hex");

    const guestSession = await GuestSession.findOne({
      sessionTokenHash,
      status: "Active",
      expiresAt: { $gt: new Date() },
    });

    if (!guestSession) {
      return res.status(401).json({
        success: false,
        message: "Guest session is invalid or expired.",
      });
    }

    // 3. Find an order belonging to this guest session
    const order = await Order.findOne({
      _id: orderId,
      guestSessionId: guestSession._id,
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    // 4. Fetch order status history
    const statusHistory = await OrderStatusHistory.find({
      orderId: order._id,
    })
      .sort({ createdAt: 1 })
      .lean();

    // 5. Refresh guest session activity and expiry
    await refreshGuestSessionActivity(guestSession);

    // 6. Return actual order information
    return res.status(200).json({
      success: true,
      message: "Order tracking details retrieved successfully.",
      order: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        cafeId: order.cafeId,
        tableId: order.tableId,
        items: order.items,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        statusHistory,
      },
    });
  } catch (error) {
    console.error("Get Guest Order Tracking Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve order tracking details.",
    });
  }
};

// ========================================
// CREATE A REGISTERED CUSTOMER ORDER
// ========================================

const createCustomerOrder = async (req, res) => {
  let savedOrder = null;

  try {
    const { items, cafeId, tableId } = req.body;

    if (!req.customer?._id) {
      return res.status(401).json({
        success: false,
        message: "Please log in to place your order.",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(cafeId) ||
      !mongoose.Types.ObjectId.isValid(tableId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid cafe and table details are required.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one product to your order.",
      });
    }

    const requestedItems = [];

    for (const item of items) {
      if (
        !item.productId ||
        !mongoose.Types.ObjectId.isValid(item.productId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID.",
        });
      }

      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Product quantity must be between 1 and 50.",
        });
      }

      requestedItems.push({
        productId: item.productId,
        quantity,
        selectedSize: item.selectedSize || "Regular",
        instructions:
          typeof item.instructions === "string"
            ? item.instructions.trim().slice(0, 300)
            : "",
      });
    }

    const productIds = [
      ...new Set(
        requestedItems.map((item) => item.productId.toString())
      ),
    ];

    const products = await Product.find({
      _id: { $in: productIds },
      cafeId,
      isAvailable: true,
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message:
          "One or more products are unavailable or do not belong to this cafe.",
      });
    }

    const productMap = new Map(
      products.map((product) => [
        product._id.toString(),
        product,
      ])
    );

    const orderItems = requestedItems.map((item) => {
      const product = productMap.get(item.productId.toString());
      const unitPrice = Number(product.price);
      const subtotal = unitPrice * item.quantity;

      return {
        productId: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice,
        selectedSize: item.selectedSize,
        addons: [],
        instructions: item.instructions,
        subtotal,
      };
    });

    const totalAmount = orderItems.reduce(
      (total, item) => total + item.subtotal,
      0
    );

    const orderNumber =
      `PLT-${Date.now().toString(36).toUpperCase()}-` +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    savedOrder = new Order({
      orderNumber,
      customerId: req.customer._id,
      guestSessionId: null,
      cafeId,
      tableId,
      items: orderItems,
      totalAmount,
      paymentMethod: "Pay at Counter",
      paymentStatus: "Pending",
      orderStatus: "Order Received",
    });

    await savedOrder.save();

    try {
      await OrderStatusHistory.create({
        orderId: savedOrder._id,
        previousStatus: null,
        newStatus: "Order Received",
        note: "Registered customer order placed successfully.",
      });
    } catch (historyError) {
      await Order.deleteOne({ _id: savedOrder._id });
      throw historyError;
    }

    return res.status(201).json({
      success: true,
      message: "Your order has been placed successfully.",
      order: {
        orderId: savedOrder._id,
        orderNumber: savedOrder.orderNumber,
        customerId: savedOrder.customerId,
        cafeId: savedOrder.cafeId,
        tableId: savedOrder.tableId,
        items: savedOrder.items,
        totalAmount: savedOrder.totalAmount,
        paymentMethod: savedOrder.paymentMethod,
        paymentStatus: savedOrder.paymentStatus,
        orderStatus: savedOrder.orderStatus,
        createdAt: savedOrder.createdAt,
      },
    });
  } catch (error) {
    console.error("Create Customer Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to place your order.",
    });
  }
};

// ========================================
// GET REGISTERED CUSTOMER ORDER TRACKING
// ========================================

const getCustomerOrderTracking = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      customerId: req.customer._id,
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const statusHistory = await OrderStatusHistory.find({
      orderId: order._id,
    })
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Order tracking details retrieved successfully.",
      order: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        cafeId: order.cafeId,
        tableId: order.tableId,
        items: order.items,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        statusHistory,
      },
    });
  } catch (error) {
    console.error("Get Customer Order Tracking Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve order tracking details.",
    });
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  createGuestOrder,
  getGuestOrderTracking,
  createCustomerOrder,
  getCustomerOrderTracking,
};
