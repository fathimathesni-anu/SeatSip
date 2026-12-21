
const mongoose = require("mongoose");

// ========================================
// LOYALTY TRANSACTION SCHEMA
// ========================================

const loyaltyTransactionSchema = new mongoose.Schema(
  {
    walletId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LoyaltyWallet",
      required: true,
    },

    // Only automatic order-related transactions set orderId.
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: undefined,
    },

    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      default: null,
    },

    // Admin who performed the adjustment.
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    // CRM user who performed the adjustment.
    crmUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CRMUser",
      default: null,
    },

    transactionType: {
      type: String,
      enum: [
        "Earn",
        "Redeem",
        "ManualAdjustment",
      ],
      required: true,
    },

    points: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isFinite,
        message: "Points must be a valid number.",
      },
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "loyaltytransactions",
  }
);

// ========================================
// INDEXES
// ========================================

// Customer wallet transaction history
loyaltyTransactionSchema.index({
  walletId: 1,
  createdAt: -1,
});

// Transaction listing and date sorting
loyaltyTransactionSchema.index({
  createdAt: -1,
  _id: -1,
});

// Cafe transaction filtering
loyaltyTransactionSchema.index({
  cafeId: 1,
  createdAt: -1,
});

// Transaction type filtering
loyaltyTransactionSchema.index({
  transactionType: 1,
  createdAt: -1,
});

// CRM user transaction history
loyaltyTransactionSchema.index({
  crmUserId: 1,
  createdAt: -1,
});

// Prevent duplicate order-related transactions.
// Multiple transactions without orderId remain allowed.
loyaltyTransactionSchema.index(
  { orderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      orderId: { $type: "objectId" },
    },
  }
);

// ========================================
// MODEL
// ========================================

const LoyaltyTransaction =
  mongoose.models.LoyaltyTransaction ||
  mongoose.model(
    "LoyaltyTransaction",
    loyaltyTransactionSchema
  );

module.exports = LoyaltyTransaction;
