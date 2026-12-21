
const mongoose = require("mongoose");

const Order = require("../../models/shared/Order");
const LoyaltyRule = require("../../models/admin/LoyaltyRule");
const PlatformSetting = require("../../models/admin/PlatformSetting");
const LoyaltyWallet = require("../../models/admin/LoyaltyWallet");
const LoyaltyTransaction = require("../../models/admin/LoyaltyTransaction");

// Default values used if global loyalty settings are not saved yet.
const DEFAULT_LOYALTY_SETTINGS = {
  pointsPerSpend: 100,
  minOrderForEarning: 150,
};

const awardOrderLoyaltyPoints = async (orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      // 1. Find the order.
      const order = await Order.findById(orderId).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      // 2. Guest orders are never eligible.
      if (!order.customerId || order.guestSessionId) {
        result = {
          awarded: false,
          reason: "Guest orders are not eligible for loyalty points.",
        };
        return;
      }

      // 3. Points can only be awarded after payment verification.
      if (order.paymentStatus !== "Paid") {
        result = {
          awarded: false,
          reason: "Order payment has not been verified.",
        };
        return;
      }

      if (order.orderStatus === "Cancelled") {
        result = {
          awarded: false,
          reason: "Cancelled orders are not eligible.",
        };
        return;
      }

      // 4. Check whether this order has already earned points.
      const existingTransaction = await LoyaltyTransaction.findOne({
        orderId: order._id,
      }).session(session);

      if (existingTransaction) {
        result = {
          awarded: false,
          alreadyAwarded: true,
          reason: "Loyalty points have already been awarded for this order.",
          transactionId: existingTransaction._id,
        };
        return;
      }

      // 5. Read global settings from PlatformSetting.
      const platformSetting = await PlatformSetting.findOne({
        settingKey: "loyaltyRules",
      }).session(session);

      const globalSettings = {
        ...DEFAULT_LOYALTY_SETTINGS,
        ...(platformSetting?.settingValue || {}),
      };

      // 6. Find active cafe-specific earning rules.
      const now = new Date();

      const selectedCafeRules = await LoyaltyRule.find({
        ruleType: "Earning",
        scope: "Selected Cafes",
        isActive: true,
        eligibleCafeIds: order.cafeId,
        effectiveFrom: { $lte: now },
        $or: [
          { effectiveTo: null },
          { effectiveTo: { $gte: now } },
        ],
      })
        .sort({ effectiveFrom: -1 })
        .session(session);

      // 7. Choose the earning method.
      // Cafe-specific rule takes priority over global settings.
      const cafeRule = selectedCafeRules[0] || null;

      let points = 0;
      let minimumOrderAmount = 0;
      let earningMethod = "";

      if (cafeRule) {
        // Cafe-specific rule:
        // pointsValue = points earned per ₹100.
        earningMethod = "Cafe-specific rule";

        minimumOrderAmount =
          cafeRule.minimumOrderAmount ??
          globalSettings.minOrderForEarning ??
          150;

        if (
          !Number.isFinite(cafeRule.pointsValue) ||
          cafeRule.pointsValue <= 0
        ) {
          result = {
            awarded: false,
            reason: "Cafe earning rule has an invalid points value.",
          };
          return;
        }

        points = Math.floor(
          (order.totalAmount / 100) * cafeRule.pointsValue
        );
      } else {
        // Global rule from Admin Loyalty Rules page.
        earningMethod = "Global platform settings";

        const pointsPerSpend = Number(globalSettings.pointsPerSpend);

        minimumOrderAmount = Number(
          globalSettings.minOrderForEarning ?? 150
        );

        if (
          !Number.isFinite(pointsPerSpend) ||
          pointsPerSpend <= 0
        ) {
          result = {
            awarded: false,
            reason: "Global points-per-spend setting is invalid.",
          };
          return;
        }

        // Example:
        // ₹250 spent / ₹100 = 2 points.
        points = Math.floor(order.totalAmount / pointsPerSpend);
      }

      // 8. Check the minimum eligible order amount.
      if (
        !Number.isFinite(minimumOrderAmount) ||
        minimumOrderAmount < 0
      ) {
        result = {
          awarded: false,
          reason: "Minimum order amount setting is invalid.",
        };
        return;
      }

      if (order.totalAmount < minimumOrderAmount) {
        result = {
          awarded: false,
          reason: `Order amount must be at least ₹${minimumOrderAmount}.`,
          minimumOrderAmount,
        };
        return;
      }

      // 9. Validate calculated points.
      if (!Number.isSafeInteger(points) || points <= 0) {
        result = {
          awarded: false,
          reason: "Calculated loyalty points are zero or invalid.",
        };
        return;
      }

      // 10. Find or create the customer's loyalty wallet.
      let wallet = await LoyaltyWallet.findOne({
        customerId: order.customerId,
      }).session(session);

      if (!wallet) {
        [wallet] = await LoyaltyWallet.create(
          [
            {
              customerId: order.customerId,
              availablePoints: 0,
              totalEarned: 0,
              totalRedeemed: 0,
            },
          ],
          { session }
        );
      }

      // 11. Credit points to this customer's wallet only.
      wallet.availablePoints =
        (wallet.availablePoints || 0) + points;

      wallet.totalEarned =
        (wallet.totalEarned || 0) + points;

      await wallet.save({ session });

      // 12. Create the earning transaction.
      const [transaction] = await LoyaltyTransaction.create(
        [
          {
            walletId: wallet._id,
            orderId: order._id,
            cafeId: order.cafeId,
            transactionType: "Earn",
            points,
            description:
              `Earned ${points} points for order ${order.orderNumber}.`,
          },
        ],
        { session }
      );

      // 13. Return the result.
      result = {
        awarded: true,
        customerId: order.customerId,
        orderId: order._id,
        orderNumber: order.orderNumber,
        walletId: wallet._id,
        pointsAwarded: points,
        newBalance: wallet.availablePoints,
        earningMethod,
        transactionId: transaction._id,
      };
    });

    return result;
  } catch (error) {
    // Unique orderId index protects against simultaneous duplicate awards.
    if (
      error.code === 11000 &&
      error.keyPattern &&
      error.keyPattern.orderId
    ) {
      return {
        awarded: false,
        alreadyAwarded: true,
        reason: "Loyalty points have already been awarded for this order.",
      };
    }

    console.error("Award Order Loyalty Points Error:", error);
    throw error;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  awardOrderLoyaltyPoints,
};
