
const mongoose = require("mongoose");

const Customer = require("../../models/customer/Customer");
const Order = require("../../models/shared/Order");
const LoyaltyWallet = require("../../models/admin/LoyaltyWallet");
const LoyaltyTransaction = require("../../models/admin/LoyaltyTransaction");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// HELPER: CHECK CRM CAFE ACCESS
// ========================================

const hasCafeAccess = (req, cafeId) => {
  return req.assignedCafeIds?.some(
    (id) => id.toString() === cafeId.toString()
  );
};

// ========================================
// GET: CRM LOYALTY CUSTOMERS
// ========================================

const getCRMLoyaltyCustomers = async (req, res) => {
  try {
    const assignedCafeIds = req.assignedCafeIds || [];

    if (!assignedCafeIds.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    // Find registered customers who ordered
    // from at least one assigned cafe.
    const orders = await Order.find({
      cafeId: { $in: assignedCafeIds },
      customerId: { $ne: null },
    })
      .select("customerId cafeId")
      .lean();

    // Group cafe IDs by customer.
    const customerCafeMap = new Map();

    orders.forEach((order) => {
      if (!order.customerId) return;

      const customerId = order.customerId.toString();

      if (!customerCafeMap.has(customerId)) {
        customerCafeMap.set(customerId, new Set());
      }

      customerCafeMap
        .get(customerId)
        .add(order.cafeId.toString());
    });

    const customerIds = [
      ...customerCafeMap.keys(),
    ];

    if (!customerIds.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    // Only approved and active registered customers.
    const customers = await Customer.find({
      _id: { $in: customerIds },
      approvalStatus: "Approved",
      accountStatus: "Active",
    })
      .select("name phone")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch central loyalty wallets.
    const wallets = await LoyaltyWallet.find({
      customerId: {
        $in: customers.map((customer) => customer._id),
      },
    }).lean();

    const walletMap = new Map(
      wallets.map((wallet) => [
        wallet.customerId.toString(),
        wallet,
      ])
    );

    const data = customers.map((customer) => {
      const wallet = walletMap.get(
        customer._id.toString()
      );

      return {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,

        walletId: wallet?._id || null,
        currentPoints: wallet?.availablePoints || 0,

        // Cafes where this customer has ordered
        // and which are assigned to this CRM user.
        cafeIds: [
          ...(customerCafeMap.get(
            customer._id.toString()
          ) || []),
        ],
      };
    });

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });

  } catch (error) {
    console.error(
      "Get CRM Loyalty Customers Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to load loyalty customers.",
    });
  }
};

// ========================================
// POST: CRM MANUAL LOYALTY ADJUSTMENT
// ========================================

const createCRMManualAdjustment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      customerId,
      cafeId,
      action,
      points,
      reason,
    } = req.body;

    // ========================================
    // VALIDATION
    // ========================================

    if (
      !mongoose.Types.ObjectId.isValid(customerId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(cafeId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid cafe ID.",
      });
    }

    if (!hasCafeAccess(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message:
          "You are not authorized to manage loyalty for this cafe.",
      });
    }

    if (
      !["ADD_POINTS", "DEDUCT_POINTS"].includes(action)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid adjustment action.",
      });
    }

    if (
      !Number.isSafeInteger(points) ||
      points <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Points must be a positive whole number.",
      });
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A reason is required (maximum 500 characters).",
      });
    }

    if (!req.crmUser?._id) {
      return res.status(401).json({
        success: false,
        message: "CRM authentication is required.",
      });
    }

    // ========================================
    // VERIFY CUSTOMER
    // ========================================

    const customer = await Customer.findOne({
      _id: customerId,
      approvalStatus: "Approved",
      accountStatus: "Active",
    }).lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message:
          "Approved active customer not found.",
      });
    }

    // Customer must have ordered from the
    // selected cafe using a registered account.
    const eligibleOrder = await Order.exists({
      customerId,
      cafeId,
    });

    if (!eligibleOrder) {
      return res.status(403).json({
        success: false,
        message:
          "This customer is not eligible for loyalty management at the selected cafe.",
      });
    }

    const trimmedReason = reason.trim();

    let result;

    // ========================================
    // DATABASE TRANSACTION
    // ========================================

    await session.withTransaction(async () => {
      // 1. Find the central customer wallet.
      let wallet = await LoyaltyWallet.findOne({
        customerId,
      }).session(session);

      // 2. Create wallet only when adding points.
      if (!wallet) {
        if (action === "DEDUCT_POINTS") {
          throw new Error("INSUFFICIENT_POINTS");
        }

        [wallet] = await LoyaltyWallet.create(
          [
            {
              customerId,
              availablePoints: 0,
              totalEarned: 0,
              totalRedeemed: 0,
            },
          ],
          { session }
        );
      }

      // 3. Previous balance.
      const previousBalance =
        wallet.availablePoints || 0;

      // 4. Prevent overdraft.
      if (
        action === "DEDUCT_POINTS" &&
        points > previousBalance
      ) {
        throw new Error("INSUFFICIENT_POINTS");
      }

      // 5. Calculate new balance.
      const adjustment =
        action === "ADD_POINTS"
          ? points
          : -points;

      const newBalance =
        previousBalance + adjustment;

      if (
        !Number.isSafeInteger(newBalance) ||
        newBalance < 0
      ) {
        throw new Error("INVALID_BALANCE");
      }

      // 6. Update central wallet.
      wallet.availablePoints = newBalance;

      if (action === "ADD_POINTS") {
        wallet.totalEarned =
          (wallet.totalEarned || 0) + points;
      } else {
        wallet.totalRedeemed =
          (wallet.totalRedeemed || 0) + points;
      }

      await wallet.save({ session });

      // 7. Create loyalty transaction.
      const [transaction] =
        await LoyaltyTransaction.create(
          [
            {
              walletId: wallet._id,

              cafeId,
              crmUserId: req.crmUser._id,

              transactionType: "ManualAdjustment",
              points: adjustment,

              description:
                `${action === "ADD_POINTS" ? "Added" : "Deducted"} ${points} points. Reason: ${trimmedReason}`,
            },
          ],
          { session }
        );

      // 8. Record CRM activity.
      await ActivityLog.create(
        [
          {
            actorId: req.crmUser._id,
            actorRole: "CRM",
            cafeId,

            action: "MANUAL_LOYALTY_ADJUSTMENT",

            description:
              `${action === "ADD_POINTS" ? "Added" : "Deducted"} ${points} loyalty points for ${customer.name}. Reason: ${trimmedReason}`,

            changes: {
              customerId: customer._id,
              customerName: customer.name,
              customerPhone: customer.phone,

              adjustmentType: action,
              points,

              before: {
                availablePoints: previousBalance,
              },

              after: {
                availablePoints: newBalance,
              },

              reason: trimmedReason,
              transactionId: transaction._id,
            },
          },
        ],
        { session }
      );

      // 9. Prepare response.
      result = {
        customerId: customer._id,
        customerName: customer.name,
        phone: customer.phone,

        cafeId,

        action,
        points,

        previousBalance,
        newBalance,

        reason: trimmedReason,
        transactionId: transaction._id,
      };
    });

    return res.status(200).json({
      success: true,
      message:
        "Loyalty points adjusted successfully.",
      data: result,
    });

  } catch (error) {
    console.error(
      "CRM Manual Loyalty Adjustment Error:",
      error
    );

    if (error.message === "INSUFFICIENT_POINTS") {
      return res.status(400).json({
        success: false,
        message:
          "Insufficient loyalty points for this deduction.",
      });
    }

    if (error.message === "INVALID_BALANCE") {
      return res.status(400).json({
        success: false,
        message:
          "The resulting wallet balance is invalid.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Failed to adjust loyalty points.",
    });

  } finally {
    await session.endSession();
  }
};

// ========================================
// GET: CRM MANUAL ADJUSTMENT HISTORY
// ========================================

const getCRMAdjustmentHistory = async (req, res) => {
  try {
    const assignedCafeIds =
      req.assignedCafeIds || [];

    if (!assignedCafeIds.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const transactions =
      await LoyaltyTransaction.find({
        transactionType: "ManualAdjustment",
        cafeId: { $in: assignedCafeIds },
      })
        .populate({
          path: "walletId",
          populate: {
            path: "customerId",
            select: "name phone",
          },
        })
        .populate("crmUserId", "name email")
        .populate("adminId", "name email")
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .lean();

    return res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });

  } catch (error) {
    console.error(
      "CRM Loyalty Adjustment History Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to load loyalty adjustment history.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getCRMLoyaltyCustomers,
  createCRMManualAdjustment,
  getCRMAdjustmentHistory,
};
