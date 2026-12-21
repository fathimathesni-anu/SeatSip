
const Customer = require("../../models/customer/Customer");
const Cafe = require("../../models/shared/Cafe");
const Order = require("../../models/shared/Order");
const CRMUser = require("../../models/crm/CRMUser");
const LoyaltyWallet = require("../../models/admin/LoyaltyWallet");
const LoyaltyTransaction = require("../../models/admin/LoyaltyTransaction");

// ========================================
// ADMIN DASHBOARD
// ========================================

const getDashboardAlerts = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // ========================================
    // FETCH DASHBOARD DATA
    // ========================================

    const [
      totalShops,
      activeCRM,
      totalCustomers,
      loyaltyPointsResult,
      pendingCustomers,
      shopActivity,
      orderActivity,
      loyaltyActivity,
      recentOrders,
    ] = await Promise.all([

      // Total registered shops
      Cafe.countDocuments(),

      // Active CRM users
      CRMUser.countDocuments({
        accountStatus: "Active",
      }),

      // Total registered customers
      Customer.countDocuments(),

      // Total available loyalty points
      LoyaltyWallet.aggregate([
        {
          $group: {
            _id: null,
            totalPoints: {
              $sum: {
                $ifNull: ["$availablePoints", 0],
              },
            },
          },
        },
      ]),

      // Pending customer approvals
      Customer.countDocuments({
        approvalStatus: "Pending",
      }),

      // Shop count and latest shop in one aggregation
      Cafe.aggregate([
        {
          $match: {
            createdAt: {
              $gte: sevenDaysAgo,
            },
          },
        },
        {
          $facet: {
            count: [
              {
                $count: "total",
              },
            ],
            latest: [
              {
                $sort: {
                  createdAt: -1,
                  _id: -1,
                },
              },
              {
                $limit: 1,
              },
              {
                $project: {
                  cafeName: 1,
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ]),

      // Order count and latest order in one aggregation
      Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: sevenDaysAgo,
            },
          },
        },
        {
          $facet: {
            count: [
              {
                $count: "total",
              },
            ],
            latest: [
              {
                $sort: {
                  createdAt: -1,
                  _id: -1,
                },
              },
              {
                $limit: 1,
              },
              {
                $project: {
                  orderNumber: 1,
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ]),

      // Loyalty transaction count and latest activity
      LoyaltyTransaction.aggregate([
        {
          $match: {
            createdAt: {
              $gte: sevenDaysAgo,
            },
          },
        },
        {
          $facet: {
            count: [
              {
                $count: "total",
              },
            ],
            latest: [
              {
                $sort: {
                  createdAt: -1,
                  _id: -1,
                },
              },
              {
                $limit: 1,
              },
              {
                $project: {
                  transactionType: 1,
                  points: 1,
                  description: 1,
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ]),

      // Latest 5 orders across all shops
      Order.find()
        .select(
          "_id orderNumber totalAmount orderStatus createdAt cafeId customerId guestDetails.name"
        )
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .limit(5)
        .populate({
          path: "cafeId",
          select: "cafeName",
        })
        .populate({
          path: "customerId",
          select: "name fullName",
        })
        .lean(),
    ]);

    // ========================================
    // FORMAT AGGREGATION RESULTS
    // ========================================

    const totalLoyaltyPoints =
      loyaltyPointsResult[0]?.totalPoints || 0;

    const shopResult = shopActivity[0] || {};
    const orderResult = orderActivity[0] || {};
    const loyaltyResult = loyaltyActivity[0] || {};

    const newShops = shopResult.count?.[0]?.total || 0;
    const latestShop = shopResult.latest?.[0] || null;

    const newOrders = orderResult.count?.[0]?.total || 0;
    const latestOrder = orderResult.latest?.[0] || null;

    const loyaltyActivities =
      loyaltyResult.count?.[0]?.total || 0;

    const latestLoyaltyActivity =
      loyaltyResult.latest?.[0] || null;

    // ========================================
    // FORMAT RECENT ORDERS
    // ========================================

    const formattedRecentOrders = recentOrders.map((order) => ({
      id: order._id,
      orderNumber: order.orderNumber,

      customer:
        order.customerId?.name ||
        order.customerId?.fullName ||
        order.guestDetails?.name ||
        "Guest Customer",

      shop:
        order.cafeId?.cafeName ||
        "Unknown Shop",

      amount: order.totalAmount || 0,

      status: order.orderStatus || "Order Received",

      createdAt: order.createdAt,
    }));

    // ========================================
    // PLATFORM ALERTS
    // ========================================

    const alerts = [
      {
        id: "new-shops",
        title: "New Shop Registrations",
        count: newShops,
        description: latestShop
          ? `${latestShop.cafeName} was recently registered.`
          : "No new shops registered in the last 7 days.",
        latestAt: latestShop?.createdAt || null,
      },

      {
        id: "customer-approvals",
        title: "Pending Customer Approvals",
        count: pendingCustomers,
        description:
          pendingCustomers > 0
            ? `${pendingCustomers} customer account(s) are waiting for approval.`
            : "No customer approvals are pending.",
        latestAt: null,
      },

      {
        id: "new-orders",
        title: "New Orders",
        count: newOrders,
        description: latestOrder
          ? `Latest order received: ${latestOrder.orderNumber}.`
          : "No new orders received in the last 7 days.",
        latestAt: latestOrder?.createdAt || null,
      },

      {
        id: "loyalty-activity",
        title: "Loyalty Activity",
        count: loyaltyActivities,
        description: latestLoyaltyActivity
          ? `${latestLoyaltyActivity.transactionType}: ${latestLoyaltyActivity.points} points.`
          : "No loyalty transactions in the last 7 days.",
        latestAt: latestLoyaltyActivity?.createdAt || null,
      },
    ];

    // ========================================
    // SEND DASHBOARD RESPONSE
    // ========================================

    return res.status(200).json({
      success: true,
      message: "Admin dashboard data retrieved successfully.",

      period: "Last 7 days",

      stats: {
        totalShops,
        activeCRM,
        totalCustomers,
        totalLoyaltyPoints,
      },

      recentOrders: formattedRecentOrders,

      data: alerts,
    });
  } catch (error) {
    console.error("Get Admin Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve admin dashboard data.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

module.exports = {
  getDashboardAlerts,
};
