
const mongoose = require("mongoose");

const customerApprovalSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    decision: {
      type: String,
      enum: ["Approved", "Rejected"],
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      default: "",
    },

    reviewedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    collection: "customerapprovals",
  }
);

// Find approval history for a customer
customerApprovalSchema.index({
  customerId: 1,
  reviewedAt: -1,
});

const CustomerApproval = mongoose.model(
  "CustomerApproval",
  customerApprovalSchema
);

module.exports = CustomerApproval;
