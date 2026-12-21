
const PlatformSetting = require("../models/admin/PlatformSetting");

const maintenanceModeMiddleware = async (req, res, next) => {
  try {
    const platformSettings = await PlatformSetting.findOne({
      settingKey: "platformPreferences",
    }).lean();

    const maintenanceEnabled =
      platformSettings?.settingValue?.systemMaintenanceMode === true;

    if (maintenanceEnabled) {
      return res.status(503).json({
        success: false,
        maintenanceMode: true,
        message:
          "Plater is temporarily unavailable due to scheduled maintenance. Please try again later.",
      });
    }

    next();
  } catch (error) {
    console.error("Maintenance Mode Check Error:", error);

    return res.status(503).json({
      success: false,
      message: "Unable to verify platform availability. Please try again later.",
    });
  }
};

module.exports = maintenanceModeMiddleware;
