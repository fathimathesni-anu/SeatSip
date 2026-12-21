
const mongoose = require("mongoose");

const MealSchedule = require("../../models/shared/MealSchedule");

const ALLOWED_MEALS = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snacks",
  "Beverages",
];

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// ========================================
// CHECK ASSIGNED CAFE
// ========================================

const isAssignedCafe = (req, cafeId) => {
  if (!mongoose.Types.ObjectId.isValid(cafeId)) {
    return false;
  }

  const assignedCafeIds = req.assignedCafeIds || [];

  return assignedCafeIds.some(
    (id) => String(id) === String(cafeId)
  );
};

// ========================================
// GET MEAL SCHEDULES
// GET /api/crm/meal-schedules?cafeId=...
// ========================================

const getMealSchedules = async (req, res) => {
  try {
    const { cafeId } = req.query;

    if (!cafeId) {
      return res.status(400).json({
        success: false,
        message: "Cafe ID is required.",
      });
    }

    if (!isAssignedCafe(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this cafe.",
      });
    }

    const schedules = await MealSchedule.find({ cafeId })
      .sort({ mealType: 1, _id: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules,
    });
  } catch (error) {
    console.error("Get Meal Schedules Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve meal schedules.",
    });
  }
};

// ========================================
// CREATE OR UPDATE MEAL SCHEDULE
// PUT /api/crm/meal-schedules
// ========================================

const saveMealSchedule = async (req, res) => {
  try {
    const {
      cafeId,
      mealType,
      startTime,
      endTime,
      isActive = true,
    } = req.body;

    // Validate required fields.
    if (
      !cafeId ||
      typeof mealType !== "string" ||
      typeof startTime !== "string" ||
      typeof endTime !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Cafe ID, meal type, start time and end time are required.",
      });
    }

    // Normalize string inputs.
    const formattedMealType = mealType.trim();
    const formattedStartTime = startTime.trim();
    const formattedEndTime = endTime.trim();

    // Verify cafe assignment.
    if (!isAssignedCafe(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this cafe.",
      });
    }

    // Validate meal type.
    if (!ALLOWED_MEALS.includes(formattedMealType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid meal type.",
      });
    }

    // Validate time format.
    if (
      !TIME_REGEX.test(formattedStartTime) ||
      !TIME_REGEX.test(formattedEndTime)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid 24-hour time values.",
      });
    }

    // Validate time range.
    if (formattedStartTime >= formattedEndTime) {
      return res.status(400).json({
        success: false,
        message: "End time must be later than start time.",
      });
    }

    // Validate active status.
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    // Create or update one schedule per meal type per cafe.
    const schedule = await MealSchedule.findOneAndUpdate(
      {
        cafeId,
        mealType: formattedMealType,
      },
      {
        $set: {
          startTime: formattedStartTime,
          endTime: formattedEndTime,
          isActive,
        },
        $setOnInsert: {
          cafeId,
          mealType: formattedMealType,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).lean();

    return res.status(200).json({
      success: true,
      message: "Meal schedule saved successfully.",
      data: schedule,
    });
  } catch (error) {
    console.error("Save Meal Schedule Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "A schedule for this meal already exists. Please try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to save meal schedule.",
    });
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  getMealSchedules,
  saveMealSchedule,
};
