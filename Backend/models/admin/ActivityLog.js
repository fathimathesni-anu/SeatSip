
const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    actorRole: {
      type: String,
      enum: ["Admin", "CRM"],
      required: true,
    },

    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      default: null,
    },

    action: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    changes: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    collection: "activitylogs",
  }
);

// Retrieve activity history by actor and date
activityLogSchema.index({
  actorId: 1,
  createdAt: -1,
});

// Retrieve activity history for a cafe
activityLogSchema.index({
  cafeId: 1,
  createdAt: -1,
});

const ActivityLog = mongoose.model(
  "ActivityLog",
  activityLogSchema
);

module.exports = ActivityLog;
