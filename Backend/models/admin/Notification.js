
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    recipientRole: {
      type: String,
      enum: ["Admin", "CRM", "Customer"],
      required: true,
    },

    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    channel: {
      type: String,
      enum: ["InApp", "Email", "SMS"],
      default: "InApp",
    },

    isEnabled: {
      type: Boolean,
      default: true,
    },

    // NEW: Read/unread tracking
    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "notifications",
  }
);

// Retrieve notifications for a specific recipient
notificationSchema.index({
  recipientRole: 1,
  recipientId: 1,
  createdAt: -1,
});

notificationSchema.index({
  recipientRole: 1,
  recipientId: 1,
  isRead: 1,
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

module.exports = Notification;
