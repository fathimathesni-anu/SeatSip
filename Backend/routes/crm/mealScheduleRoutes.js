
const express = require("express");

const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getMealSchedules,
  saveMealSchedule,
} = require("../../controllers/crm/mealScheduleController");

// All routes require CRM authentication and Schedules permission.
router.use(crmAuthMiddleware("Schedules"));

// Get schedules for an assigned cafe
router.get("/", getMealSchedules);

// Create or update a meal schedule
router.put("/", saveMealSchedule);

module.exports = router;
