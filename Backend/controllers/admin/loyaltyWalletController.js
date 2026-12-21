
const mongoose = require("mongoose");

const Customer = require("../../models/customer/Customer");
const LoyaltyWallet = require("../../models/admin/LoyaltyWallet");
const LoyaltyTransaction = require("../../models/admin/LoyaltyTransaction");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// GET: REGISTERED CUSTOMERS AND WALLETS
// ========================================

const getLoyaltyCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({
      approvalStatus: "Approved",
      accountStatus: "Active",
    })
      .select("name phone")
      .sort({ createdAt: -1 })
      .lean();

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
      const wallet = walletMap.get(customer._id.toString());

      return {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
        walletId: wallet?._id || null,
        currentPoints: wallet?.availablePoints || 0,
      };
    });

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Get Loyalty Customers Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load loyalty customers.",
    });
  }
};

// ========================================
// POST: MANUAL LOYALTY POINTS ADJUSTMENT
// ========================================

const createManualAdjustment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { customerId, action, points, reason } = req.body;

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
        message: "Points must be a positive whole number.",
      });
    }

    if (
      typeof reason !== "string" ||
      !reason.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "An audit reason is required.",
      });
    }

    if (!req.admin?._id) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication is required.",
      });
    }

    // ========================================
    // VERIFY CUSTOMER
    // ========================================

    const customer = await Customer.findOne({
      _id: customerId,
      approvalStatus: "Approved",
      accountStatus: "Active",
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Approved active customer not found.",
      });
    }

    let result;

    // ========================================
    // DATABASE TRANSACTION
    // ========================================

    await session.withTransaction(async () => {
      // 1. Find customer wallet.
      let wallet = await LoyaltyWallet.findOne({
        customerId,
      }).session(session);

      // 2. Create wallet if it does not exist.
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

      // 3. Capture previous balance.
      const previousBalance =
        wallet.availablePoints || 0;

      // 4. Validate deduction.
      if (
        action === "DEDUCT_POINTS" &&
        points > previousBalance
      ) {
        throw new Error("INSUFFICIENT_POINTS");
      }

      // 5. Calculate new balance.
      const adjustment =
        action === "ADD_POINTS" ? points : -points;

      const newBalance =
        previousBalance + adjustment;

      if (
        !Number.isSafeInteger(newBalance) ||
        newBalance < 0
      ) {
        throw new Error("INVALID_BALANCE");
      }

      // 6. Update wallet.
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
              adminId: req.admin._id,
              transactionType: "ManualAdjustment",
              points: adjustment,
              description:
                `${action === "ADD_POINTS" ? "Added" : "Deducted"} ${points} points. Reason: ${reason.trim()}`,
            },
          ],
          { session }
        );

      // 8. Create activity log in the SAME transaction.
      await ActivityLog.create(
        [
          {
            actorId: req.admin._id,
            actorRole: "Admin",
            cafeId: null,

            action: "MANUAL_LOYALTY_ADJUSTMENT",

            description:
              `${action === "ADD_POINTS" ? "Added" : "Deducted"} ${points} loyalty points for customer ${customer.name}. Reason: ${reason.trim()}`,

            changes: {
              customerId: customer._id,
              customerName: customer.name,
              customerPhone: customer.phone,

              adjustmentType: action,
              points: points,

              before: {
                availablePoints: previousBalance,
              },

              after: {
                availablePoints: newBalance,
              },

              reason: reason.trim(),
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

        action,
        points,

        previousBalance,
        newBalance,

        reason: reason.trim(),
        transactionId: transaction._id,
      };
    });

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    return res.status(200).json({
      success: true,
      message: "Loyalty points adjusted successfully.",
      data: result,
    });

  } catch (error) {
    console.error(
      "Manual Loyalty Adjustment Error:",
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
      message: "Failed to adjust loyalty points.",
    });

  } finally {
    await session.endSession();
  }
};

// ========================================
// GET: MANUAL ADJUSTMENT HISTORY
// ========================================

const getManualAdjustmentHistory = async (req, res) => {
  try {
    const transactions =
      await LoyaltyTransaction.find({
        transactionType: "ManualAdjustment",
      })
        .populate({
          path: "walletId",
          populate: {
            path: "customerId",
            select: "name phone",
          },
        })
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
      "Loyalty Adjustment History Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to load adjustment history.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getLoyaltyCustomers,
  createManualAdjustment,
  getManualAdjustmentHistory,
};
