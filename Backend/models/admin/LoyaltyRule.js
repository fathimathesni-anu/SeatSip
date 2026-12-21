
const mongoose = require("mongoose");

const loyaltyRuleSchema = new mongoose.Schema(
  {
    ruleName: {
      type: String,
      required: true,
      trim: true,
    },

    ruleType: {
      type: String,
      enum: ["Earning", "Redemption"],
      required: true,
    },

    scope: {
      type: String,
      enum: ["Platform", "Selected Cafes"],
      required: true,
      default: "Platform",
    },

    // For Earning: points earned per ₹100 spent.
    // Example: 1 means 1 point per ₹100.
    pointsValue: {
      type: Number,
      required: true,
      min: 0,
    },

    // Used by Earning rules.
    // Orders below this amount do not earn points.
    minimumOrderAmount: {
      type: Number,
      default: 150,
      min: 0,
    },

    // Preserve this field for redemption rules.
    minimumPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    eligibleCafeIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Cafe",
      },
    ],

    isActive: {
      type: Boolean,
      default: true,
    },

    effectiveFrom: {
      type: Date,
      default: Date.now,
    },

    effectiveTo: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "loyaltyrules",
  }
);

loyaltyRuleSchema.pre("validate", function () {
  if (
    this.scope === "Selected Cafes" &&
    (!this.eligibleCafeIds || this.eligibleCafeIds.length === 0)
  ) {
    this.invalidate(
      "eligibleCafeIds",
      "Select at least one cafe for a cafe-specific rule."
    );
  }

  if (
    this.effectiveTo &&
    this.effectiveTo < this.effectiveFrom
  ) {
    this.invalidate(
      "effectiveTo",
      "End date cannot be earlier than the start date."
    );
  }

  if (
    this.ruleType === "Earning" &&
    (!Number.isFinite(this.pointsValue) || this.pointsValue <= 0)
  ) {
    this.invalidate(
      "pointsValue",
      "Earning points per ₹100 must be greater than zero."
    );
  }
});

loyaltyRuleSchema.index({
  ruleType: 1,
  isActive: 1,
});

const LoyaltyRule = mongoose.model(
  "LoyaltyRule",
  loyaltyRuleSchema
);

module.exports = LoyaltyRule;
