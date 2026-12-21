
const mongoose = require("mongoose");

const Customer = require("../../models/customer/Customer");
const Order = require("../../models/shared/Order");
const CafeTable = require("../../models/shared/CafeTable");

// ========================================
// GET CRM CUSTOMERS
// ========================================

const getCRMCustomers = async (req, res) => {
  try {
    const { cafeId } = req.query;

    const assignedCafeIds = req.assignedCafeIds || [];

    // ========================================
    // VALIDATE ASSIGNED CAFES
    // ========================================

    if (
      !Array.isArray(assignedCafeIds) ||
      assignedCafeIds.length === 0
    ) {
      return res.status(403).json({
        success: false,
        message: "No assigned cafes found.",
      });
    }

    // Normalize assigned cafe IDs.
    const cafeIds = assignedCafeIds
      .map((entry) => {
        const rawId =
          entry?._id ??
          entry?.cafeId?._id ??
          entry?.cafeId ??
          (typeof entry?.id === "string" ? entry.id : entry);

        if (!mongoose.Types.ObjectId.isValid(rawId)) {
          return null;
        }

        return new mongoose.Types.ObjectId(rawId);
      })
      .filter(Boolean);

    if (cafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "No valid assigned cafes found.",
      });
    }

    // ========================================
    // VALIDATE REQUESTED CAFE
    // ========================================

    let selectedCafeIds = cafeIds;

    if (cafeId) {
      if (!mongoose.Types.ObjectId.isValid(cafeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid cafe ID.",
        });
      }

      const isAssigned = cafeIds.some(
        (id) => id.toString() === cafeId
      );

      if (!isAssigned) {
        return res.status(403).json({
          success: false,
          message: "You are not assigned to this cafe.",
        });
      }

      selectedCafeIds = [
        new mongoose.Types.ObjectId(cafeId),
      ];
    }

    // ========================================
    // AGGREGATE ORDER DATA
    // ========================================

    const orderGroups = await Order.aggregate([
      // Filter orders by assigned cafes.
      {
        $match: {
          cafeId: { $in: selectedCafeIds },
        },
      },

      // Latest orders first.
      {
        $sort: {
          createdAt: -1,
          _id: -1,
        },
      },

      // Retrieve only required fields.
      {
        $project: {
          customerId: 1,
          guestSessionId: 1,
          guestDetails: 1,
          orderNumber: 1,
          items: 1,
          totalAmount: 1,
          createdAt: 1,
          tableId: 1,
        },
      },

      // Group registered and guest customers.
      {
        $group: {
          _id: {
            $cond: [
              {
                $ne: ["$customerId", null],
              },
              {
                type: "Registered",
                key: {
                  $toString: "$customerId",
                },
              },
              {
                $cond: [
                  {
                    $ne: [
                      {
                        $trim: {
                          input: {
                            $ifNull: [
                              "$guestDetails.phone",
                              "",
                            ],
                          },
                        },
                      },
                      "",
                    ],
                  },
                  {
                    type: "Guest",
                    key: {
                      $concat: [
                        "phone:",
                        {
                          $trim: {
                            input: {
                              $ifNull: [
                                "$guestDetails.phone",
                                "",
                              ],
                            },
                          },
                        },
                      ],
                    },
                  },
                  {
                    type: "Guest",
                    key: {
                      $concat: [
                        "session:",
                        {
                          $toString: "$guestSessionId",
                        },
                      ],
                    },
                  },
                ],
              },
            ],
          },

          // Total orders for each customer.
          totalOrders: {
            $sum: 1,
          },

          // Latest order details.
          lastOrder: {
            $first: {
              orderNumber: "$orderNumber",

              items: {
                $map: {
                  input: {
                    $ifNull: ["$items", []],
                  },
                  as: "item",
                  in: "$$item.productName",
                },
              },

              totalAmount: "$totalAmount",
              createdAt: "$createdAt",
              tableId: "$tableId",

              guestName: "$guestDetails.name",
              guestPhone: "$guestDetails.phone",
            },
          },
        },
      },

      // Exclude invalid customer groups.
      {
        $match: {
          "_id.key": {
            $ne: null,
          },
        },
      },
    ]);

    // ========================================
    // COLLECT REGISTERED CUSTOMER IDS
    // ========================================

    const customerIds = orderGroups
      .filter(
        (group) => group._id.type === "Registered"
      )
      .map(
        (group) =>
          new mongoose.Types.ObjectId(group._id.key)
      );

    // ========================================
    // COLLECT LATEST TABLE IDS
    // ========================================

    const tableIds = [
      ...new Map(
        orderGroups
          .map((group) => group.lastOrder?.tableId)
          .filter(Boolean)
          .map((id) => [id.toString(), id])
      ).values(),
    ];

    // ========================================
    // FETCH CUSTOMERS AND TABLES IN PARALLEL
    // ========================================

    const [customerDocuments, tableDocuments] =
      await Promise.all([
        customerIds.length > 0
          ? Customer.find({
              _id: { $in: customerIds },
            })
              .select(
                "name phone approvalStatus accountStatus"
              )
              .lean()
          : Promise.resolve([]),

        // Additional cafe ownership validation.
        tableIds.length > 0
          ? CafeTable.find({
              _id: { $in: tableIds },
              cafeId: { $in: selectedCafeIds },
            })
              .select("tableNumber")
              .lean()
          : Promise.resolve([]),
      ]);

    // ========================================
    // CREATE LOOKUP MAPS
    // ========================================

    const customerMap = new Map(
      customerDocuments.map((customer) => [
        customer._id.toString(),
        customer,
      ])
    );

    const tableMap = new Map(
      tableDocuments.map((table) => [
        table._id.toString(),
        table.tableNumber,
      ])
    );

    // ========================================
    // BUILD CUSTOMER RESPONSE
    // ========================================

    const customers = [];

    for (const group of orderGroups) {
      const lastOrderData = group.lastOrder;

      const tableNumber = lastOrderData.tableId
        ? tableMap.get(
            lastOrderData.tableId.toString()
          ) || ""
        : "";

      const lastOrder = {
        orderNumber: lastOrderData.orderNumber,

        items: (lastOrderData.items || []).join(", "),

        totalAmount: lastOrderData.totalAmount,

        createdAt: lastOrderData.createdAt,

        tableNumber,
      };

      // ========================================
      // REGISTERED CUSTOMERS
      // ========================================

      if (group._id.type === "Registered") {
        const customer = customerMap.get(
          group._id.key
        );

        if (!customer) continue;

        customers.push({
          id: customer._id,
          name: customer.name,
          phone: customer.phone,
          email: "",
          type: "Registered",

          approvalStatus: customer.approvalStatus,
          accountStatus: customer.accountStatus,

          totalOrders: group.totalOrders,

          lastOrder,

          loyaltyPoints: 0,
        });
      }

      // ========================================
      // GUEST CUSTOMERS
      // ========================================

      if (group._id.type === "Guest") {
        const phone =
          lastOrderData.guestPhone?.trim() || "";

        const name =
          lastOrderData.guestName?.trim() ||
          "Guest Customer";

        customers.push({
          id: phone
            ? `guest-${phone}`
            : `guest-${group._id.key.replace(
                "session:",
                ""
              )}`,

          name,
          phone,

          type: "Guest",

          totalOrders: group.totalOrders,

          table: tableNumber,

          lastOrder,
        });
      }
    }

    // ========================================
    // SORT BY LATEST CUSTOMER ACTIVITY
    // ========================================

    customers.sort(
      (a, b) =>
        new Date(b.lastOrder.createdAt).getTime() -
        new Date(a.lastOrder.createdAt).getTime()
    );

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    console.error("CRM Customers Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve CRM customers.",
      error: error.message,
    });
  }
};

// ========================================
// EXPORT CONTROLLER
// ========================================

module.exports = {
  getCRMCustomers,
};
