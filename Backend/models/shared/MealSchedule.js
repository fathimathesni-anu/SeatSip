
const mongoose = require("mongoose");

const mealScheduleSchema = new mongoose.Schema(
  {
    cafeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cafe",
      required: true,
    },

    mealType: {
      type: String,
      enum: [
        "Breakfast",
        "Lunch",
        "Dinner",
        "Snacks",
        "Beverages",
      ],
      required: true,
      trim: true,
    },

    startTime: {
      type: String,
      required: true,
      trim: true,
    },

    endTime: {
      type: String,
      required: true,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "mealschedules",
  }
);

// One schedule per meal type per cafe.
// Prevent duplicate schedules at database level.
mealScheduleSchema.index(
  { cafeId: 1, mealType: 1 },
  { unique: true }
);

const MealSchedule = mongoose.model(
  "MealSchedule",
  mealScheduleSchema
);

module.exports = MealSchedule;
