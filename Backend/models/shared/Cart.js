
const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema(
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

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  }
);

const cartSchema = new mongoose.Schema(
  {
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

    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      required: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },

    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    expiresAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// A cart must belong to either a customer or a guest session,
// never both or neither.
cartSchema.pre("validate", function () {
  const hasCustomer = this.customerId != null;
  const hasGuestSession = this.guestSessionId != null;

  if (hasCustomer === hasGuestSession) {
    this.invalidate(
      "customerId",
      "A cart must belong to exactly one customer or guest session."
    );
  }

  if (hasGuestSession && !this.expiresAt) {
    this.invalidate(
      "expiresAt",
      "Guest carts must have an expiration date."
    );
  }

  if (hasCustomer && this.expiresAt) {
    this.invalidate(
      "expiresAt",
      "Registered customer carts must not have an expiration date."
    );
  }
});

// One active cart per guest session
cartSchema.index(
  { guestSessionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      guestSessionId: { $type: "objectId" },
    },
  }
);

// Customer carts are separated by cafe
cartSchema.index({ customerId: 1, cafeId: 1 });

// Automatically delete only expired guest carts
cartSchema.index(
  { expiresAt: 1 },
  {
    expireAfterSeconds: 0,
    partialFilterExpression: {
      guestSessionId: { $type: "objectId" },
    },
  }
);

const Cart = mongoose.model("Cart", cartSchema);

module.exports = Cart;
