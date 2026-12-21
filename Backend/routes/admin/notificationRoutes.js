
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getAdminNotifications,
  createAdminNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} = require("../../controllers/admin/notificationController");

// All notification routes require Admin authentication
router.use(adminAuthMiddleware);

// Fetch notifications
router.get("/", getAdminNotifications);

// Create a notification for the logged-in Admin
router.post("/", createAdminNotification);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsAsRead);

// Mark one notification as read
router.patch("/:id/read", markNotificationAsRead);

module.exports = router;
