
const Notification = require("../../models/admin/Notification");

// GET: Fetch notifications for the logged-in Admin
const getAdminNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipientRole: "Admin",
      recipientId: req.admin._id,
      channel: "InApp",
      isEnabled: true,
    }).sort({ createdAt: -1 });

    const unreadCount = await Notification.countDocuments({
      recipientRole: "Admin",
      recipientId: req.admin._id,
      channel: "InApp",
      isEnabled: true,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      data: notifications,
    });
  } catch (error) {
    console.error("Get Admin Notifications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications.",
    });
  }
};

// POST: Create an in-app notification for the logged-in Admin
const createAdminNotification = async (req, res) => {
  try {
    const { title, message } = req.body;

    if (!title || !message || !title.trim() || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title and message are required.",
      });
    }

    const notification = await Notification.create({
      title: title.trim(),
      message: message.trim(),
      recipientRole: "Admin",
      recipientId: req.admin._id,
      channel: "InApp",
      isEnabled: true,
    });

    return res.status(201).json({
      success: true,
      message: "Notification created successfully.",
      data: notification,
    });
  } catch (error) {
    console.error("Create Admin Notification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create notification.",
    });
  }
};

// PATCH: Mark one notification as read
const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipientRole: "Admin",
        recipientId: req.admin._id,
        channel: "InApp",
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { returnDocument: "after", runValidators: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: notification,
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};

// PATCH: Mark all notifications as read
const markAllNotificationsAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      {
        recipientRole: "Admin",
        recipientId: req.admin._id,
        channel: "InApp",
        isEnabled: true,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
};

module.exports = {
  getAdminNotifications,
  createAdminNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};

