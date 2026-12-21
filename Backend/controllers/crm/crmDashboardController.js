
const mongoose = require("mongoose");

const Order = require("../../models/shared/Order");
const CafeTable = require("../../models/shared/CafeTable");
const Product = require("../../models/shared/Product");

// ========================================
// GET CRM DASHBOARD
// GET /api/crm/dashboard
// ========================================

const getCRMDashboard = async (req, res) => {
  try {
    // Assigned cafe IDs supplied by CRM authentication middleware
    const assignedCafeIds = req.assignedCafeIds;

    if (!Array.isArray(assignedCafeIds) || assignedCafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "No cafes assigned to this CRM user.",
      });
    }

    const cafeIds = assignedCafeIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    // ========================================
    // BASE FILTER
    // ========================================

    const cafeFilter = {
      cafeId: { $in: cafeIds },
    };

    // Only verified payments count as sales
    const paidOrderFilter = {
      ...cafeFilter,
      paymentStatus: "Paid",
      orderStatus: { $ne: "Cancelled" },
    };

    // Include pending payments for best sellers
    const bestSellerFilter = {
      ...cafeFilter,
      orderStatus: { $ne: "Cancelled" },
      paymentStatus: { $in: ["Pending", "Paid"] },
    };

    // ========================================
    // DASHBOARD SUMMARY
    // ========================================

    const [
      totalOrders,
      newOrders,
      preparingOrders,
      readyOrders,
      completedOrders,
      totalTables,
      salesResult,
    ] = await Promise.all([
      Order.countDocuments(cafeFilter),

      Order.countDocuments({
        ...cafeFilter,
        orderStatus: "Order Received",
      }),

      Order.countDocuments({
        ...cafeFilter,
        orderStatus: "Preparing",
      }),

      Order.countDocuments({
        ...cafeFilter,
        orderStatus: "Ready to Serve",
      }),

      Order.countDocuments({
        ...cafeFilter,
        orderStatus: "Completed",
      }),

      CafeTable.countDocuments(cafeFilter),

      Order.aggregate([
        {
          $match: paidOrderFilter,
        },
        {
          $group: {
            _id: null,
            totalSales: { $sum: "$totalAmount" },
          },
        },
      ]),
    ]);

    const totalSales = salesResult[0]?.totalSales || 0;

    // ========================================
    // RECENT ORDERS
    // ========================================

    const recentOrders = await Order.find(cafeFilter)
      .populate("tableId", "tableNumber")
      .populate("customerId", "name mobile")
      .populate("cafeId", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // ========================================
    // BEST SELLING PRODUCTS
    // ========================================

    const bestSellingProducts = await Order.aggregate([
      {
        $match: bestSellerFilter,
      },
      {
        $unwind: "$items",
      },
      {
        $group: {
          _id: "$items.productId",

          productName: {
            $first: "$items.productName",
          },

          unitsSold: {
            $sum: "$items.quantity",
          },

          totalSales: {
            $sum: "$items.subtotal",
          },
        },
      },
      {
        $sort: {
          unitsSold: -1,
          totalSales: -1,
        },
      },
      {
        $limit: 5,
      },
      {
        $lookup: {
          from: Product.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: {
          path: "$product",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          productId: "$_id",
          productName: 1,
          unitsSold: 1,
          totalSales: 1,
          image: {
            $ifNull: ["$product.image", ""],
          },
        },
      },
    ]);

    // ========================================
    // WEEKLY SALES
    // Monday to Sunday - Indian Time
    // ========================================

    const weeklySalesResult = await Order.aggregate([
      {
        $match: paidOrderFilter,
      },
      {
        $match: {
          createdAt: {
            $gte: new Date(
              Date.now() - 7 * 24 * 60 * 60 * 1000
            ),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Asia/Kolkata",
            },
          },
          sales: {
            $sum: "$totalAmount",
          },
          orders: {
            $sum: 1,
          },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // ========================================
    // DASHBOARD RESPONSE
    // ========================================

    return res.status(200).json({
      success: true,

      message: "CRM dashboard loaded successfully.",

      data: {
        summary: {
          totalOrders,
          newOrders,
          preparingOrders,
          readyOrders,
          completedOrders,
          totalSales,
          totalTables,
        },

        recentOrders,
        bestSellingProducts,
        weeklySales: weeklySalesResult,
      },
    });
  } catch (error) {
    console.error("CRM Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load CRM dashboard.",
      error: error.message,
    });
  }
};

module.exports = {
  getCRMDashboard,
};
