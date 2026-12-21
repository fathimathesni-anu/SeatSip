
const mongoose = require("mongoose");

// ========================================
// ADD-ON DETAILS STORED INSIDE AN ORDER ITEM
// ========================================

const orderAddonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

// ========================================
// INDIVIDUAL PRODUCT DETAILS STORED INSIDE AN ORDER
// ========================================

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    selectedSize: {
      type: String,
      trim: true,
      default: "Regular",
    },

    addons: {
      type: [orderAddonSchema],
      default: [],
    },

    instructions: {
      type: String,
      trim: true,
      default: "",
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  }
);

// ========================================
// ORDER SCHEMA
// ========================================

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    guestSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GuestSession",
      default: null,
    },

    guestDetails: {
      name: {
        type: String,
        trim: true,
        default: "",
      },

      phone: {
        type: String,
        trim: true,
        default: "",
      },
    },

    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      required: true,
    },

    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CafeTable",
      required: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: function (items) {
          return items.length > 0;
        },
        message: "An order must contain at least one product.",
      },
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["Pay at Counter"],
      default: "Pay at Counter",
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },

    orderStatus: {
      type: String,
      enum: [
        "Order Received",
        "Accepted",
        "Preparing",
        "Ready to Serve",
        "Completed",
        "Cancelled",
      ],
      default: "Order Received",
    },

    preparationTime: {
      type: Number,
      min: 1,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

// ========================================
// CUSTOMER / GUEST VALIDATION
// ========================================

orderSchema.pre("validate", function () {
  const hasCustomer = this.customerId != null;
  const hasGuestSession = this.guestSessionId != null;

  if (hasCustomer === hasGuestSession) {
    this.invalidate(
      "customerId",
      "An order must belong to exactly one customer or guest session."
    );
  }
});

// ========================================
// PERFORMANCE INDEXES
// ========================================

// Registered customer order history
orderSchema.index({
  customerId: 1,
  createdAt: -1,
});

// CRM order filtering by cafe and status
orderSchema.index({
  cafeId: 1,
  orderStatus: 1,
  createdAt: -1,
});

// General order listing and report date filtering
orderSchema.index({
  createdAt: -1,
});

// Recent orders for a particular cafe
orderSchema.index({
  cafeId: 1,
  createdAt: -1,
});

// ========================================
// EXPORT MODEL
// ========================================

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
