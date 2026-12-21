
const mongoose = require("mongoose");

// ========================================
// CAFE HERO SECTION SCHEMA
// ========================================

const heroSchema = new mongoose.Schema(
  {
    // Controls customer-facing hero visibility
    enabled: {
      type: Boolean,
      default: false,
    },

    // Hero banner image
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },

    // Main hero heading
    heading: {
      type: String,
      trim: true,
      default: "",
    },

    // Hero description
    subtitle: {
      type: String,
      trim: true,
      default: "",
    },

    // Hero button text
    buttonText: {
      type: String,
      trim: true,
      default: "Explore Menu",
    },
  },
  {
    _id: false,
  }
);

// ========================================
// CAFE SCHEMA
// ========================================

const cafeSchema = new mongoose.Schema(
  {
    cafeName: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    contactNumber: {
      type: String,
      trim: true,
      default: "",
    },

    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },

    // Customer-facing hero section
    hero: {
      type: heroSchema,
      default: () => ({}),
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: true,
    },
    collection: "cafes",
  }
);

const Cafe = mongoose.model("Cafe", cafeSchema);

module.exports = Cafe;
