
const mongoose = require("mongoose");

const Order = require("../../models/shared/Order");
const OrderStatusHistory = require("../../models/shared/OrderStatusHistory");
const Customer = require("../../models/customer/Customer");
const CafeTable = require("../../models/shared/CafeTable");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// ORDER STATUSES
// ========================================

const ORDER_STATUSES = [
  "Order Received",
  "Accepted",
  "Preparing",
  "Ready to Serve",
  "Completed",
  "Cancelled",
];

const ALLOWED_TRANSITIONS = {
  "Order Received": ["Accepted", "Cancelled"],
  Accepted: ["Preparing", "Cancelled"],
  Preparing: ["Ready to Serve", "Cancelled"],
  "Ready to Serve": ["Completed"],
  Completed: [],
  Cancelled: [],
};

const ALLOWED_CUSTOMER_TYPES = [
  "All",
  "Registered",
  "Guest",
];

// ========================================
// HELPER FUNCTIONS
// ========================================

const getAssignedCafeIds = (req) => {
  if (!Array.isArray(req.assignedCafeIds)) {
    return [];
  }

  return req.assignedCafeIds
    .map((id) => id?._id || id)
    .filter(Boolean);
};

const getSafeText = (value) => {
  return typeof value === "string" ? value.trim() : "";
};

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const populateOrderDetails = (query) => {
  return query
    .populate("cafeId", "cafeName address")
    .populate("tableId", "tableNumber")
    .populate("customerId", "name phone");
};

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ========================================
// 1. GET ALL CRM ORDERS
// GET /api/crm/orders
// ========================================

const getCRMOrders = async (req, res) => {
  try {
    const assignedCafeIds = getAssignedCafeIds(req);

    if (assignedCafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "No assigned cafes found for this CRM account.",
      });
    }

    const {
      status,
      search,
      cafeId,
      customerType = "All",
      page = 1,
      limit = 20,
    } = req.query;

    // Validate status
    if (
      status &&
      status !== "All" &&
      !ORDER_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    // Validate customer type
    if (!ALLOWED_CUSTOMER_TYPES.includes(customerType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer type filter.",
      });
    }

    // Base query: assigned cafes only
    const query = {
      cafeId: { $in: assignedCafeIds },
    };

    // Cafe filter
    if (cafeId) {
      if (!isValidObjectId(cafeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid cafe ID.",
        });
      }

      const hasAccess = assignedCafeIds.some(
        (id) => id.toString() === cafeId
      );

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this cafe.",
        });
      }

      query.cafeId = new mongoose.Types.ObjectId(cafeId);
    }

    // Status filter
    if (status && status !== "All") {
      query.orderStatus = status;
    }

    // Customer type filter
    if (customerType === "Registered") {
      query.customerId = {
        $exists: true,
        $ne: null,
      };
    } else if (customerType === "Guest") {
      query.customerId = null;
    }

    // ========================================
    // SEARCH
    // ========================================

    const searchText = getSafeText(search);

    if (searchText) {
      if (searchText.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search text cannot exceed 100 characters.",
        });
      }

      const searchRegex = new RegExp(
        escapeRegex(searchText),
        "i"
      );

      const [matchingCustomers, matchingTables] =
        await Promise.all([
          Customer.find({
            $or: [
              { name: searchRegex },
              { phone: searchRegex },
            ],
          })
            .select("_id")
            .lean(),

          CafeTable.find({
            tableNumber: searchRegex,
          })
            .select("_id")
            .lean(),
        ]);

      const matchingCustomerIds = matchingCustomers.map(
        (customer) => customer._id
      );

      const matchingTableIds = matchingTables.map(
        (table) => table._id
      );

      const searchConditions = [
        { orderNumber: searchRegex },
        { "guestDetails.name": searchRegex },
        { "guestDetails.phone": searchRegex },
        { "items.productName": searchRegex },
      ];

      if (matchingCustomerIds.length > 0) {
        searchConditions.push({
          customerId: { $in: matchingCustomerIds },
        });
      }

      if (matchingTableIds.length > 0) {
        searchConditions.push({
          tableId: { $in: matchingTableIds },
        });
      }

      query.$or = searchConditions;
    }

    // ========================================
    // PAGINATION
    // ========================================

    const currentPage = Math.max(
      parseInt(page, 10) || 1,
      1
    );

    const pageLimit = Math.min(
      Math.max(parseInt(limit, 10) || 20, 1),
      100
    );

    const skip = (currentPage - 1) * pageLimit;

    // ========================================
    // FETCH ORDERS AND COUNT CONCURRENTLY
    // ========================================

    const [orders, totalOrders] = await Promise.all([
      populateOrderDetails(
        Order.find(query)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(pageLimit)
          .lean()
      ),

      Order.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully.",
      orders,
      pagination: {
        currentPage,
        limit: pageLimit,
        totalOrders,
        totalPages: Math.ceil(totalOrders / pageLimit),
      },
    });
  } catch (error) {
    console.error("CRM Get Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
      error: error.message,
    });
  }
};

// ========================================
// 2. GET SINGLE ORDER DETAILS
// GET /api/crm/orders/:orderId
// ========================================

const getCRMOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const assignedCafeIds = getAssignedCafeIds(req);

    if (assignedCafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "No assigned cafes found for this CRM account.",
      });
    }

    const order = await populateOrderDetails(
      Order.findOne({
        _id: orderId,
        cafeId: { $in: assignedCafeIds },
      }).lean()
    );

    if (!order) {
      const orderExists = await Order.exists({
        _id: orderId,
      });

      if (!orderExists) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }

      return res.status(403).json({
        success: false,
        message: "You do not have access to this order.",
      });
    }

    // Fetch status history
    const statusHistory = await OrderStatusHistory.find({
      orderId: order._id,
    })
      .select(
        "orderId previousStatus newStatus updatedBy note updatedAt"
      )
      .populate("updatedBy", "name email")
      .sort({ updatedAt: 1, _id: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Order details fetched successfully.",
      order,
      statusHistory,
    });
  } catch (error) {
    console.error("CRM Get Order Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order details.",
      error: error.message,
    });
  }
};

// ========================================
// 3. UPDATE ORDER STATUS
// PATCH /api/crm/orders/:orderId/status
// ========================================

const updateCRMOrderStatus = async (req, res) => {
  let session;

  try {
    const { orderId } = req.params;

    const {
      status,
      orderStatus,
      note,
      cancellationReason,
      preparationTime,
    } = req.body;

    const newStatus = orderStatus || status;

    // Validate order ID
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    // Validate new status
    if (
      !newStatus ||
      !ORDER_STATUSES.includes(newStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid order status.",
      });
    }

    const assignedCafeIds = getAssignedCafeIds(req);

    if (assignedCafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "No assigned cafes found for this CRM account.",
      });
    }

    // Validate preparation time
    let parsedPreparationTime;

    if (
      preparationTime !== undefined &&
      preparationTime !== null
    ) {
      parsedPreparationTime = Number(preparationTime);

      if (
        !Number.isInteger(parsedPreparationTime) ||
        parsedPreparationTime < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Preparation time must be a positive whole number.",
        });
      }
    }

    const cleanNote = getSafeText(note);

    const cleanCancellationReason = getSafeText(
      cancellationReason
    );

    if (
      newStatus === "Cancelled" &&
      !cleanCancellationReason &&
      !cleanNote
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a cancellation reason.",
      });
    }

    const updatedBy =
      req.crmUser?._id || req.crmUser?.id || null;

    if (!updatedBy) {
      return res.status(401).json({
        success: false,
        message: "CRM authentication information is missing.",
      });
    }

    const historyNote =
      cleanNote || cleanCancellationReason || "";

    // ========================================
    // TRANSACTION
    // ========================================

    session = await mongoose.startSession();

    let updateError = null;
    let updatedOrderId = null;

    await session.withTransaction(async () => {
      updateError = null;
      updatedOrderId = null;

      // Read order inside transaction
      const order = await Order.findOne({
        _id: orderId,
        cafeId: { $in: assignedCafeIds },
      }).session(session);

      if (!order) {
        updateError = {
          status: 404,
          message: "Order not found or you do not have access to it.",
        };
        return;
      }

      const previousStatus = order.orderStatus;

      // Validate status transition
      const allowedNextStatuses =
        ALLOWED_TRANSITIONS[previousStatus] || [];

      if (!allowedNextStatuses.includes(newStatus)) {
        updateError = {
          status: 400,
          message: `Cannot change order status from ${previousStatus} to ${newStatus}.`,
        };
        return;
      }

      // Build update fields
      const updateFields = {
        orderStatus: newStatus,
      };

      if (parsedPreparationTime !== undefined) {
        updateFields.preparationTime =
          parsedPreparationTime;
      }

      if (newStatus === "Cancelled") {
        updateFields.cancellationReason =
          cleanCancellationReason || cleanNote;
      }

      if (newStatus === "Completed") {
        updateFields.completedAt = new Date();
      }

      // Conditional update prevents stale status overwrites
      const updatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          cafeId: { $in: assignedCafeIds },
          orderStatus: previousStatus,
        },
        {
          $set: updateFields,
        },
        {
          new: true,
          runValidators: true,
          session,
        }
      );

      if (!updatedOrder) {
        updateError = {
          status: 409,
          message:
            "This order was updated by another user. Please refresh and try again.",
        };
        return;
      }

      // ========================================
      // CREATE ORDER STATUS HISTORY
      // ========================================

      await OrderStatusHistory.create(
        [
          {
            orderId: order._id,
            previousStatus,
            newStatus,
            updatedBy,
            note: historyNote,
            updatedAt: new Date(),
          },
        ],
        { session }
      );

      // ========================================
      // CREATE CRM ACTIVITY LOG
      // ========================================

      const orderReference =
        order.orderNumber || order._id.toString();

      let description =
        `CRM user updated order ${orderReference} status from ${previousStatus} to ${newStatus}.`;

      if (newStatus === "Cancelled") {
        description +=
          ` Reason: ${cleanCancellationReason || cleanNote}`;
      }

      await ActivityLog.create(
        [
          {
            actorId: updatedBy,
            actorRole: "CRM",
            cafeId: order.cafeId,

            action: "CRM_ORDER_STATUS_UPDATED",

            description,

            changes: {
              orderId: order._id,
              orderNumber: order.orderNumber || "",

              previousStatus,
              newStatus,

              before: {
                orderStatus: previousStatus,
                preparationTime:
                  order.preparationTime ?? null,
                cancellationReason:
                  order.cancellationReason || "",
              },

              after: {
                orderStatus: newStatus,
                preparationTime:
                  updatedOrder.preparationTime ?? null,
                cancellationReason:
                  updatedOrder.cancellationReason || "",
              },

              note: historyNote,
              updatedBy,
            },
          },
        ],
        { session }
      );

      updatedOrderId = updatedOrder._id;
    });

    if (updateError) {
      return res.status(updateError.status).json({
        success: false,
        message: updateError.message,
      });
    }

    // ========================================
    // FETCH UPDATED ORDER AFTER COMMIT
    // ========================================

    const updatedOrder = await populateOrderDetails(
      Order.findOne({
        _id: updatedOrderId,
        cafeId: { $in: assignedCafeIds },
      }).lean()
    );

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${newStatus}.`,
      order: updatedOrder,
    });
  } catch (error) {
    console.error("CRM Update Order Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status.",
      error: error.message,
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ========================================
// EXPORT CONTROLLER FUNCTIONS
// ========================================

module.exports = {
  getCRMOrders,
  getCRMOrderById,
  updateCRMOrderStatus,
};
