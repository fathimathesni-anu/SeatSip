
const ActivityLog = require("../../models/admin/ActivityLog");
const Admin = require("../../models/admin/Admin");
const CRMUser = require("../../models/crm/CRMUser");

// ========================================
// GET: FETCH ADMIN AND CRM ACTIVITY HISTORY
// ========================================

const getAllActivityLogs = async (req, res) => {
  try {
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 100, 1),
      200
    );

    const logs = await ActivityLog.find()
      .populate("cafeId", "cafeName")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    // Collect actor IDs separately for Admin and CRM.
    const adminIds = logs
      .filter((log) => log.actorRole === "Admin")
      .map((log) => log.actorId);

    const crmIds = logs
      .filter((log) => log.actorRole === "CRM")
      .map((log) => log.actorId);

    const [admins, crmUsers] = await Promise.all([
      Admin.find({ _id: { $in: adminIds } })
        .select("name email")
        .lean(),

      CRMUser.find({ _id: { $in: crmIds } })
        .select("name email")
        .lean(),
    ]);

    // Create actor lookup map.
    const actorMap = new Map();

    [...admins, ...crmUsers].forEach((actor) => {
      actorMap.set(actor._id.toString(), actor);
    });

    // Format activity logs and determine categories.
    const formattedLogs = logs.map((log) => {
      const actor = actorMap.get(log.actorId.toString());

      const action = log.action || "ACTIVITY";

      let category = "Activity";
      let tag = log.actorRole || "Activity";

      // SECURITY EVENTS
      if (
        /SECURITY|LOGIN|ACCESS|PERMISSION|AUTH/i.test(action)
      ) {
        category = "Security";
        tag = "Security";
      }

      // SYSTEM EVENTS
      else if (
        /SYSTEM|MAINTENANCE|BACKUP|API|SERVER|PLATFORM_SETTINGS/i.test(
          action
        )
      ) {
        category = "System";
        tag = "System";
      }

      // SHOP EVENTS
      else if (/SHOP|CAFE/i.test(action)) {
        tag = "Shop";
      }

      // LOYALTY EVENTS
      else if (/LOYALTY/i.test(action)) {
        tag = "Loyalty";
      }

      return {
        id: log._id.toString(),
        timestamp: log.createdAt,
        title: action.replace(/_/g, " "),
        description: log.description,
        tag,
        category,
        actorRole: log.actorRole,
        actorName: actor?.name || "Unknown User",
        actorEmail: actor?.email || "",
        cafeName: log.cafeId?.cafeName || "Platform",
        changes: log.changes || null,
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedLogs.length,
      data: formattedLogs,
    });
  } catch (error) {
    console.error("Get Activity Logs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch activity logs.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getAllActivityLogs,
};
