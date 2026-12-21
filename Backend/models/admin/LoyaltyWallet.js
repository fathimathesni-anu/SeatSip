
const mongoose = require("mongoose");

const loyaltyWalletSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },

    availablePoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalEarned: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalRedeemed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: {
      createdAt: false,
      updatedAt: true,
    },
  }
);

const LoyaltyWallet = mongoose.model(
  "LoyaltyWallet",
  loyaltyWalletSchema
);

module.exports = LoyaltyWallet;
