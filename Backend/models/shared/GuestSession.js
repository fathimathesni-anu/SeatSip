
const mongoose = require("mongoose");

const guestSessionSchema = new mongoose.Schema(
  {
    sessionTokenHash: {
      type: String,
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

    lastActivityAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["Active", "Expired", "Closed"],
      default: "Active",
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

// Automatically delete expired session records
guestSessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const GuestSession = mongoose.model(
  "GuestSession",
  guestSessionSchema
);

module.exports = GuestSession;
