
const mongoose = require("mongoose");

const cafeTableSchema = new mongoose.Schema(
  {
    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      required: true,
    },

    tableNumber: {
      type: String,
      required: true,
      trim: true,
    },

    qrToken: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    seats: {
      type: Number,
      required: true,
      default: 4,
      min: 1,
      max: 20,
    },

    status: {
      type: String,
      enum: ["Available", "Occupied", "Reserved"],
      default: "Available",
    },
  },
  {
    timestamps: true,
    collection: "cafetables",
  }
);

// A cafe cannot have duplicate table numbers.
cafeTableSchema.index(
  { cafeId: 1, tableNumber: 1 },
  { unique: true }
);

const CafeTable = mongoose.model("CafeTable", cafeTableSchema);

module.exports = CafeTable;
