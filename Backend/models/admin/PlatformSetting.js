
const mongoose = require("mongoose");

const platformSettingSchema = new mongoose.Schema(
  {
    settingKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    settingValue: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: false,
      updatedAt: true,
    },
    collection: "platformsettings",
  }
);

const PlatformSetting = mongoose.model(
  "PlatformSetting",
  platformSettingSchema
);

module.exports = PlatformSetting;
