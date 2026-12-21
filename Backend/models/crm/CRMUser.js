
const mongoose = require("mongoose");

const crmUserSchema = new mongoose.Schema(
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

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    passwordHash: {
      type: String,
      required: true,
    },

    // CRM profile picture
    profilePicture: {
      type: String,
      default: "",
    },

    profilePicturePublicId: {
      type: String,
      default: "",
      select: false,
    },

    role: {
      type: String,
      enum: ["Assignable", "Shop Manager", "Staff"],
      default: "Staff",
      required: true,
    },

    permissions: {
      Orders: { type: Boolean, default: false },
      Menu: { type: Boolean, default: false },
      Tables: { type: Boolean, default: false },
      Schedules: { type: Boolean, default: false },
      Customers: { type: Boolean, default: false },
      Reports: { type: Boolean, default: false },
      Loyalty: { type: Boolean, default: false },
      ActivityLogs: { type: Boolean, default: false },
      All: { type: Boolean, default: false },
    },

    notificationPreferences: {
      newOrders: { type: Boolean, default: true },
      lowStock: { type: Boolean, default: true },
      dailySummary: { type: Boolean, default: false },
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
    timestamps: true,
    collection: "crmusers",
  }
);

// ========================================
// PERFORMANCE INDEXES
// ========================================

crmUserSchema.index({ accountStatus: 1 });

// ========================================
// EXPORT MODEL
// ========================================

const CRMUser = mongoose.model("CRMUser", crmUserSchema);

module.exports = CRMUser;
