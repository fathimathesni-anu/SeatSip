
const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
    },

    accountStatus: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Inactive",
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "admins",
  }
);

const Admin = mongoose.model("Admin", adminSchema);

module.exports = Admin;

