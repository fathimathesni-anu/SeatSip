
const mongoose = require("mongoose");

const guestCartItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },

    selectedSize: {
      type: String,
      trim: true,
      default: "Regular",
    },

    instructions: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    _id: false,
  }
);

const guestCartSchema = new mongoose.Schema(
  {
    guestSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GuestSession",
      required: true,
      unique: true,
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
      type: [guestCartItemSchema],
      default: [],
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "guestcarts",
  }
);

// Automatically delete expired guest carts
guestCartSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const GuestCart = mongoose.model(
  "GuestCart",
  guestCartSchema
);

module.exports = GuestCart;

