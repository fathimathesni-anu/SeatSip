
require("dotenv").config();

const mongoose = require("mongoose");

require("./models");

const connectDB = require("./config/db");

const Order = require("./models/shared/Order");
const LoyaltyWallet = require("./models/admin/LoyaltyWallet");
const LoyaltyTransaction = require("./models/admin/LoyaltyTransaction");

const {
  awardOrderLoyaltyPoints,
} = require("./services/loyalty/loyaltyEarningService");

// We will update this after finding a valid order.
const ORDER_ID = "6b21049b68e35f10705241d3";

const testLoyalty = async () => {
  try {
    await connectDB();

    // ========================================
    // 1. DATABASE AND ORDER DIAGNOSTICS
    // ========================================

    console.log("\n========== DATABASE DEBUG ==========");

    console.log("Database:", mongoose.connection.name);
    console.log("Orders collection:", Order.collection.name);

    const totalOrders = await Order.countDocuments();

    console.log("Total orders:", totalOrders);

    const recentOrders = await Order.find({})
      .select(
        "_id orderNumber customerId guestSessionId totalAmount paymentStatus orderStatus"
      )
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    console.log("\nLATEST 20 ORDERS:");

    console.log(JSON.stringify(recentOrders, null, 2));

    console.log("========== END DATABASE DEBUG ==========\n");

    // ========================================
    // 2. VALIDATE ORDER ID
    // ========================================

    if (!mongoose.Types.ObjectId.isValid(ORDER_ID)) {
      throw new Error("Invalid test order ID.");
    }

    const order = await Order.findById(ORDER_ID);

    if (!order) {
      throw new Error(
        `Test order not found: ${ORDER_ID}. Check the latest 20 orders above.`
      );
    }

    // ========================================
    // 3. VALIDATE REGISTERED CUSTOMER
    // ========================================

    if (!order.customerId || order.guestSessionId) {
      throw new Error(
        "This is a guest order. Use a registered customer's order."
      );
    }

    // ========================================
    // 4. VALIDATE PAYMENT
    // ========================================

    if (order.paymentStatus !== "Paid") {
      throw new Error(
        `Payment status is ${order.paymentStatus}. It must be Paid.`
      );
    }

    console.log("\n========== TEST ORDER ==========");

    console.log({
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      totalAmount: order.totalAmount,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
    });

    // ========================================
    // 5. WALLET BEFORE
    // ========================================

    const walletBefore = await LoyaltyWallet.findOne({
      customerId: order.customerId,
    });

    const previousBalance = walletBefore
      ? walletBefore.availablePoints
      : 0;

    console.log("\nWALLET BEFORE:");

    console.log({
      availablePoints: previousBalance,
      totalEarned: walletBefore?.totalEarned ?? 0,
    });

    // ========================================
    // 6. FIRST AWARD ATTEMPT
    // ========================================

    console.log("\n========== FIRST ATTEMPT ==========");

    const firstResult =
      await awardOrderLoyaltyPoints(ORDER_ID);

    console.log(firstResult);

    // ========================================
    // 7. SECOND AWARD ATTEMPT
    // ========================================

    console.log("\n========== SECOND ATTEMPT ==========");

    const secondResult =
      await awardOrderLoyaltyPoints(ORDER_ID);

    console.log(secondResult);

    // ========================================
    // 8. WALLET AFTER
    // ========================================

    const walletAfter = await LoyaltyWallet.findOne({
      customerId: order.customerId,
    });

    console.log("\nWALLET AFTER:");

    console.log({
      availablePoints: walletAfter?.availablePoints,
      totalEarned: walletAfter?.totalEarned,
      pointsAdded: walletAfter
        ? walletAfter.availablePoints - previousBalance
        : 0,
    });

    // ========================================
    // 9. CHECK ORDER TRANSACTIONS
    // ========================================

    const transactions = await LoyaltyTransaction.find({
      orderId: order._id,
    }).lean();

    console.log("\nORDER TRANSACTIONS:");

    console.log({
      transactionCount: transactions.length,
      transactions: transactions.map((transaction) => ({
        transactionId: transaction._id,
        transactionType: transaction.transactionType,
        points: transaction.points,
        orderId: transaction.orderId,
      })),
    });

    // ========================================
    // 10. TEST SUMMARY
    // ========================================

    console.log("\n========== TEST SUMMARY ==========");

    console.log({
      firstAttempt: firstResult,
      secondAttempt: secondResult,
      transactionCount: transactions.length,
      pointsAdded:
        (walletAfter?.availablePoints ?? 0) - previousBalance,
    });

    console.log("\n========== TEST FINISHED ==========");

  } catch (error) {
    console.error("\nLOYALTY TEST FAILED:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    console.log("MongoDB disconnected.");
  }
};

testLoyalty();
