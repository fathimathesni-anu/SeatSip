
const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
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

    isActive: {
      type: Boolean,
      default: true,
    },
  }
);

// Index for filtering active categories by cafe
categorySchema.index({ cafeId: 1, isActive: 1 });

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;
