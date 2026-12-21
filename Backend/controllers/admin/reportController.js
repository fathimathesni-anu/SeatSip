
const Order = require("../../models/shared/Order");
const Customer = require("../../models/customer/Customer");

// ========================================
// CONSTANTS
// ========================================

const ALLOWED_PERIODS = [
  "today",
  "7days",
  "30days",
  "thisMonth",
  "all",
];

const DEFAULT_PERIOD = "30days";
const TIMEZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 330 * 60 * 1000;

// ========================================
// DATE HELPERS
// ========================================

const getISTMidnight = (date) => {
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);

  return new Date(
    Date.UTC(
      istDate.getUTCFullYear(),
      istDate.getUTCMonth(),
      istDate.getUTCDate()
    ) - IST_OFFSET_MS
  );
};

const getDateRange = (period) => {
  const now = new Date();

  if (period === "all") {
    return null;
  }

  const todayStart = getISTMidnight(now);

  switch (period) {
    case "today":
      return {
        $gte: todayStart,
        $lte: now,
      };

    case "7days": {
      const start = new Date(todayStart);
      start.setUTCDate(start.getUTCDate() - 6);

      return {
        $gte: start,
        $lte: now,
      };
    }

    case "30days": {
      const start = new Date(todayStart);
      start.setUTCDate(start.getUTCDate() - 29);

      return {
        $gte: start,
        $lte: now,
      };
    }

    case "thisMonth": {
      const istDate = new Date(now.getTime() + IST_OFFSET_MS);

      const start = new Date(
        Date.UTC(
          istDate.getUTCFullYear(),
          istDate.getUTCMonth(),
          1
        ) - IST_OFFSET_MS
      );

      return {
        $gte: start,
        $lte: now,
      };
    }

    default:
      return null;
  }
};

// ========================================
// ORDER REPORT AGGREGATION
// ========================================

const getOrderAnalytics = async (dateRange) => {
  const matchStage = dateRange
    ? { createdAt: dateRange }
    : {};

  const result = await Order.aggregate([
    {
      $match: matchStage,
    },
    {
      $facet: {
        // ------------------------------------
        // ORDER SUMMARY
        // ------------------------------------

        orderSummary: [
          {
            $group: {
              _id: null,

              totalOrders: {
                $sum: 1,
              },

              completedOrders: {
                $sum: {
                  $cond: [
                    { $eq: ["$orderStatus", "Completed"] },
                    1,
                    0,
                  ],
                },
              },

              cancelledOrders: {
                $sum: {
                  $cond: [
                    { $eq: ["$orderStatus", "Cancelled"] },
                    1,
                    0,
                  ],
                },
              },

              pendingOrders: {
                $sum: {
                  $cond: [
                    {
                      $not: [
                        {
                          $in: [
                            "$orderStatus",
                            ["Completed", "Cancelled"],
                          ],
                        },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          {
            $project: {
              _id: 0,
              totalOrders: 1,
              completedOrders: 1,
              cancelledOrders: 1,
              pendingOrders: 1,
            },
          },
        ],

        // ------------------------------------
        // REVENUE SUMMARY
        // ------------------------------------

        revenueSummary: [
          {
            $match: {
              paymentStatus: "Paid",
            },
          },
          {
            $group: {
              _id: null,

              paidOrders: {
                $sum: 1,
              },

              totalRevenue: {
                $sum: "$totalAmount",
              },
            },
          },
          {
            $project: {
              _id: 0,
              paidOrders: 1,
              totalRevenue: 1,
            },
          },
        ],

        // ------------------------------------
        // SHOP PERFORMANCE
        // ------------------------------------

        shopPerformance: [
          {
            $match: {
              paymentStatus: "Paid",
            },
          },
          {
            $group: {
              _id: "$cafeId",

              totalOrders: {
                $sum: 1,
              },

              totalRevenue: {
                $sum: "$totalAmount",
              },
            },
          },
          {
            $lookup: {
              from: "cafes",
              localField: "_id",
              foreignField: "_id",
              as: "cafe",
            },
          },
          {
            $unwind: {
              path: "$cafe",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 0,
              cafeId: "$_id",

              cafeName: {
                $ifNull: ["$cafe.cafeName", "Unknown Shop"],
              },

              totalOrders: 1,
              totalRevenue: 1,
            },
          },
          {
            $sort: {
              totalRevenue: -1,
            },
          },
        ],

        // ------------------------------------
        // TOP PRODUCTS
        // Include Pending and Paid orders
        // Exclude Cancelled orders
        // ------------------------------------

        topProducts: [
          {
            $match: {
              paymentStatus: {
                $in: ["Pending", "Paid"],
              },
              orderStatus: {
                $ne: "Cancelled",
              },
            },
          },

          {
            $unwind: "$items",
          },

          // Group products by product ID.
          {
            $group: {
              _id: "$items.productId",

              orderProductName: {
                $first: "$items.productName",
              },

              quantitySold: {
                $sum: "$items.quantity",
              },

              // Count revenue only from paid orders.
              totalSales: {
                $sum: {
                  $cond: [
                    { $eq: ["$paymentStatus", "Paid"] },
                    { $ifNull: ["$items.subtotal", 0] },
                    0,
                  ],
                },
              },
            },
          },

          // Fetch actual menu product details.
          {
            $lookup: {
              from: "products",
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

          // Fetch associated cafe details.
          {
            $lookup: {
              from: "cafes",
              localField: "product.cafeId",
              foreignField: "_id",
              as: "cafe",
            },
          },

          {
            $unwind: {
              path: "$cafe",
              preserveNullAndEmptyArrays: true,
            },
          },

          // Rank by quantity ordered.
          {
            $sort: {
              quantitySold: -1,
              totalSales: -1,
            },
          },

          {
            $limit: 10,
          },

          // Return frontend-compatible fields.
          {
            $project: {
              _id: 0,

              productId: "$_id",

              productName: {
                $ifNull: [
                  "$product.name",
                  "$orderProductName",
                ],
              },

              productDescription: {
                $ifNull: ["$product.description", ""],
              },

              productImage: {
                $ifNull: ["$product.image", ""],
              },

              productPrice: {
                $ifNull: ["$product.price", 0],
              },

              cafeId: "$product.cafeId",

              cafeName: {
                $ifNull: ["$cafe.cafeName", "Unknown Shop"],
              },

              quantitySold: 1,
              totalSales: 1,
            },
          },
        ],

        // ------------------------------------
        // DAILY SALES
        // ------------------------------------

        dailySales: [
          {
            $match: {
              paymentStatus: "Paid",
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                  timezone: TIMEZONE,
                },
              },

              totalOrders: {
                $sum: 1,
              },

              totalRevenue: {
                $sum: "$totalAmount",
              },
            },
          },
          {
            $sort: {
              _id: 1,
            },
          },
          {
            $project: {
              _id: 0,
              date: "$_id",
              totalOrders: 1,
              totalRevenue: 1,
            },
          },
        ],
      },
    },
  ]).allowDiskUse(true);

  return result[0] || {
    orderSummary: [],
    revenueSummary: [],
    shopPerformance: [],
    topProducts: [],
    dailySales: [],
  };
};

// ========================================
// CUSTOMER SUMMARY AGGREGATION
// ========================================

const getCustomerSummary = async () => {
  const result = await Customer.aggregate([
    {
      $group: {
        _id: null,

        totalCustomers: {
          $sum: 1,
        },

        approvedCustomers: {
          $sum: {
            $cond: [
              { $eq: ["$approvalStatus", "Approved"] },
              1,
              0,
            ],
          },
        },

        pendingCustomers: {
          $sum: {
            $cond: [
              { $eq: ["$approvalStatus", "Pending"] },
              1,
              0,
            ],
          },
        },

        rejectedCustomers: {
          $sum: {
            $cond: [
              { $eq: ["$approvalStatus", "Rejected"] },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalCustomers: 1,
        approvedCustomers: 1,
        pendingCustomers: 1,
        rejectedCustomers: 1,
      },
    },
  ]).allowDiskUse(true);

  return result[0] || {
    totalCustomers: 0,
    approvedCustomers: 0,
    pendingCustomers: 0,
    rejectedCustomers: 0,
  };
};

// ========================================
// CUSTOMER REGISTRATION TREND
// ========================================

const getRegistrationTrend = async (dateRange) => {
  const matchStage = dateRange
    ? { createdAt: dateRange }
    : {};

  return Customer.aggregate([
    {
      $match: matchStage,
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            date: "$createdAt",
            timezone: TIMEZONE,
          },
        },

        registrations: {
          $sum: 1,
        },
      },
    },
    {
      $sort: {
        _id: 1,
      },
    },
    {
      $project: {
        _id: 0,
        date: "$_id",
        registrations: 1,
      },
    },
  ]).allowDiskUse(true);
};

// ========================================
// GET ORDER REPORTS
// GET /api/admin/reports/orders
// ========================================

const getOrderReports = async (req, res) => {
  try {
    const period =
      req.query.period === undefined
        ? DEFAULT_PERIOD
        : req.query.period;

    if (
      typeof period !== "string" ||
      !ALLOWED_PERIODS.includes(period)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report period.",
        allowedPeriods: ALLOWED_PERIODS,
      });
    }

    const dateRange = getDateRange(period);

    const [
      orderData,
      customerSummary,
      registrationTrend,
    ] = await Promise.all([
      getOrderAnalytics(dateRange),
      getCustomerSummary(),
      getRegistrationTrend(dateRange),
    ]);

    const orderSummary =
      orderData.orderSummary[0] || {
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        pendingOrders: 0,
      };

    const revenueSummary =
      orderData.revenueSummary[0] || {
        paidOrders: 0,
        totalRevenue: 0,
      };

    const totalRevenue = revenueSummary.totalRevenue || 0;
    const paidOrders = revenueSummary.paidOrders || 0;

    return res.status(200).json({
      success: true,
      period,

      data: {
        orderSummary,

        revenueSummary: {
          paidOrders,
          totalRevenue,

          averageOrderValue:
            paidOrders > 0
              ? totalRevenue / paidOrders
              : 0,
        },

        shopPerformance: orderData.shopPerformance,

        topProducts: orderData.topProducts,

        dailySales: orderData.dailySales,

        customerAnalytics: {
          customerSummary,
          registrationTrend,
        },
      },
    });
  } catch (error) {
    console.error("Admin Order Reports Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve reports.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getOrderReports,
};
