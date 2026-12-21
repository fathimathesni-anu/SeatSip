
const mongoose = require("mongoose");

const crmUserCafeSchema = new mongoose.Schema(
  {
    crmUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CRMUser",
      required: true,
    },

    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      required: true,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: "crmusercafes",
  }
);

// Prevent duplicate cafe assignments for the same CRM user
crmUserCafeSchema.index(
  { crmUserId: 1, cafeId: 1 },
  { unique: true }
);

const CRMUserCafe = mongoose.model(
  "CRMUserCafe",
  crmUserCafeSchema
);

module.exports = CRMUserCafe;
