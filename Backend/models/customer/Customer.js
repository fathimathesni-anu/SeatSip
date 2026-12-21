
const mongoose = require("mongoose");

// ========================================
// CUSTOMER SCHEMA
// ========================================

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },

    accountStatus: {
      type: String,
      enum: ["Active", "Inactive", "Blocked"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

// ========================================
// PERFORMANCE INDEXES
// ========================================

// Faster customer approval filtering
customerSchema.index({
  approvalStatus: 1,
});

// Faster customer account status filtering
customerSchema.index({
  accountStatus: 1,
});

// Faster customer registration trend reports
customerSchema.index({
  createdAt: -1,
});

// ========================================
// EXPORT MODEL
// ========================================

const Customer = mongoose.model("Customer", customerSchema);

module.exports = Customer;
