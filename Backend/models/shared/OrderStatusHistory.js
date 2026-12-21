
const mongoose = require("mongoose");

const orderStatusHistorySchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    previousStatus: {
      type: String,
      enum: [
        "Order Received",
        "Accepted",
        "Preparing",
        "Ready to Serve",
        "Completed",
        "Cancelled",
        null,
      ],
      default: null,
    },

    newStatus: {
      type: String,
      enum: [
        "Order Received",
        "Accepted",
        "Preparing",
        "Ready to Serve",
        "Completed",
        "Cancelled",
      ],
      required: true,
    },

    // CRM user who updated the order status
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CRMUser",
      default: null,
    },

    note: {
      type: String,
      trim: true,
      default: "",
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

// Index for retrieving order status history
orderStatusHistorySchema.index({
  orderId: 1,
  updatedAt: 1,
});

const OrderStatusHistory = mongoose.model(
  "OrderStatusHistory",
  orderStatusHistorySchema
);

module.exports = OrderStatusHistory;
