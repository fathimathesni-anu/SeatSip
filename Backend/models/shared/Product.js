
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      required: true,
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    mealSlots: {
      type: [String],
      enum: ["Breakfast", "Lunch", "Dinner"],
      default: ["Breakfast"],
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ cafeId: 1, categoryId: 1 });
productSchema.index({ cafeId: 1, isAvailable: 1 });
// Latest products within a cafe
productSchema.index({ cafeId: 1, createdAt: -1 });

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
