
const PlatformSetting = require("../../models/admin/PlatformSetting");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// CONSTANTS
// ========================================

const LOYALTY_SETTING_KEY = "loyaltyRules";
const PLATFORM_SETTING_KEY = "platformPreferences";

const DEFAULT_LOYALTY_RULES = {
  pointsPerSpend: 100,
  minOrderForEarning: 150,
  enableWelcomeBonus: true,
  welcomeBonusPoints: 50,
  pointConversionPoints: 1,
  pointConversionRupees: 1,
  minPointsToRedeem: 200,
  maxPointsPerOrder: 1000,
  validityDays: "365 Days",
};

const DEFAULT_PLATFORM_SETTINGS = {
  allPlatformsAccess: true,
  adminAccessControl: true,
  shopAutoApproval: false,
  systemMaintenanceMode: false,
  emailAlerts: true,
  systemWarnings: true,
  dailyPerformanceSummary: true,
  smsBroadcasts: false,
};

const REQUIRED_LOYALTY_NUMBERS = [
  "pointsPerSpend",
  "minOrderForEarning",
  "welcomeBonusPoints",
  "pointConversionPoints",
  "pointConversionRupees",
  "minPointsToRedeem",
  "maxPointsPerOrder",
];

const ALLOWED_VALIDITY = [
  "30 Days",
  "90 Days",
  "180 Days",
  "365 Days",
  "Never Expire",
];

const PLATFORM_SETTING_KEYS = Object.keys(
  DEFAULT_PLATFORM_SETTINGS
);

// ========================================
// HELPER FUNCTIONS
// ========================================

const isValidObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const normalizeLoyaltySettings = (body) => {
  if (!isValidObject(body)) {
    return {
      error: "Invalid loyalty settings data.",
    };
  }

  const values = {};

  for (const field of REQUIRED_LOYALTY_NUMBERS) {
    const value = body[field];

    if (
      value === undefined ||
      value === null ||
      value === "" ||
      !Number.isFinite(Number(value))
    ) {
      return {
        error: `Valid ${field} is required.`,
      };
    }

    values[field] = Number(value);
  }

  if (
    values.pointsPerSpend < 1 ||
    values.minOrderForEarning < 0 ||
    values.welcomeBonusPoints < 0 ||
    values.pointConversionPoints < 1 ||
    values.pointConversionRupees <= 0 ||
    values.minPointsToRedeem < 0 ||
    values.maxPointsPerOrder < 0
  ) {
    return {
      error:
        "Loyalty settings contain invalid negative or zero values.",
    };
  }

  if (typeof body.enableWelcomeBonus !== "boolean") {
    return {
      error: "enableWelcomeBonus must be true or false.",
    };
  }

  if (!ALLOWED_VALIDITY.includes(body.validityDays)) {
    return {
      error: "Invalid points validity option.",
    };
  }

  return {
    data: {
      pointsPerSpend: values.pointsPerSpend,
      minOrderForEarning: values.minOrderForEarning,
      enableWelcomeBonus: body.enableWelcomeBonus,
      welcomeBonusPoints: values.welcomeBonusPoints,
      pointConversionPoints: values.pointConversionPoints,
      pointConversionRupees: values.pointConversionRupees,
      minPointsToRedeem: values.minPointsToRedeem,
      maxPointsPerOrder: values.maxPointsPerOrder,
      validityDays: body.validityDays,
    },
  };
};

const normalizePlatformSettings = (body) => {
  if (!isValidObject(body)) {
    return {
      error: "Invalid platform settings data.",
    };
  }

  const validatedSettings = {};

  for (const key of PLATFORM_SETTING_KEYS) {
    if (typeof body[key] !== "boolean") {
      return {
        error: `Invalid value for ${key}.`,
      };
    }

    validatedSettings[key] = body[key];
  }

  const unexpectedKeys = Object.keys(body).filter(
    (key) => !PLATFORM_SETTING_KEYS.includes(key)
  );

  if (unexpectedKeys.length > 0) {
    return {
      error: `Unsupported platform setting: ${unexpectedKeys[0]}.`,
    };
  }

  return {
    data: validatedSettings,
  };
};

const getPreviousPlatformSettings = (setting) => ({
  ...DEFAULT_PLATFORM_SETTINGS,
  ...(setting?.settingValue || {}),
});

const getPreviousLoyaltySettings = (setting) => ({
  ...DEFAULT_LOYALTY_RULES,
  ...(setting?.settingValue || {}),
});

const getChangedSettings = (previous, current) => {
  const changed = {};

  for (const key of Object.keys(current)) {
    if (previous[key] !== current[key]) {
      changed[key] = {
        previousValue: previous[key],
        newValue: current[key],
      };
    }
  }

  return changed;
};

// ========================================
// GET: LOYALTY SETTINGS
// ========================================

const getLoyaltySettings = async (req, res) => {
  try {
    const setting = await PlatformSetting.findOne({
      settingKey: LOYALTY_SETTING_KEY,
    })
      .select("settingValue -_id")
      .lean();

    return res.status(200).json({
      success: true,
      data: getPreviousLoyaltySettings(setting),
    });
  } catch (error) {
    console.error("Get Loyalty Settings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch loyalty settings.",
    });
  }
};

// ========================================
// PUT: UPDATE LOYALTY SETTINGS
// ========================================

const updateLoyaltySettings = async (req, res) => {
  try {
    // 1. Validate incoming settings.
    const validation = normalizeLoyaltySettings(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const validatedSettings = validation.data;

    // 2. Fetch previous settings.
    const previousSetting = await PlatformSetting.findOne({
      settingKey: LOYALTY_SETTING_KEY,
    })
      .select("settingValue -_id")
      .lean();

    const previousSettings =
      getPreviousLoyaltySettings(previousSetting);

    // 3. Save new settings.
    const setting = await PlatformSetting.findOneAndUpdate(
      {
        settingKey: LOYALTY_SETTING_KEY,
      },
      {
        $set: {
          settingValue: validatedSettings,
          description:
            "Centralized loyalty earning and redemption settings",
          updatedBy: req.admin._id,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    )
      .select("settingValue -_id")
      .lean();

    // 4. Compare old and new settings.
    const changedSettings = getChangedSettings(
      previousSettings,
      setting.settingValue
    );

    // 5. Create activity log.
    try {
      await ActivityLog.create({
        actorId: req.admin._id,
        actorRole: "Admin",
        cafeId: null,
        action: "LOYALTY_SETTINGS_UPDATED",
        description:
          Object.keys(changedSettings).length > 0
            ? `Admin updated ${Object.keys(changedSettings).length} loyalty setting(s).`
            : "Admin saved loyalty settings without changing any values.",
        changes: {
          before: previousSettings,
          after: setting.settingValue,
          changedSettings,
        },
      });
    } catch (logError) {
      console.error(
        "Loyalty Settings ActivityLog Error:",
        logError
      );
    }

    return res.status(200).json({
      success: true,
      message: "Loyalty settings saved successfully.",
      data: setting.settingValue,
    });
  } catch (error) {
    console.error("Update Loyalty Settings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save loyalty settings.",
    });
  }
};

// ========================================
// GET: PLATFORM SETTINGS
// ========================================

const getPlatformSettings = async (req, res) => {
  try {
    const setting = await PlatformSetting.findOne({
      settingKey: PLATFORM_SETTING_KEY,
    })
      .select("settingValue -_id")
      .lean();

    return res.status(200).json({
      success: true,
      data: getPreviousPlatformSettings(setting),
    });
  } catch (error) {
    console.error("Get Platform Settings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch platform settings.",
    });
  }
};

// ========================================
// PUT: UPDATE PLATFORM SETTINGS
// ========================================

const updatePlatformSettings = async (req, res) => {
  try {
    // 1. Validate incoming settings.
    const validation = normalizePlatformSettings(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const validatedSettings = validation.data;

    // 2. Fetch previous settings.
    const previousSetting = await PlatformSetting.findOne({
      settingKey: PLATFORM_SETTING_KEY,
    })
      .select("settingValue -_id")
      .lean();

    const previousSettings =
      getPreviousPlatformSettings(previousSetting);

    // 3. Save new settings.
    const setting = await PlatformSetting.findOneAndUpdate(
      {
        settingKey: PLATFORM_SETTING_KEY,
      },
      {
        $set: {
          settingValue: validatedSettings,
          description:
            "Global platform permissions and notification preferences",
          updatedBy: req.admin._id,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    )
      .select("settingValue -_id")
      .lean();

    // 4. Compare old and new settings.
    const changedSettings = getChangedSettings(
      previousSettings,
      setting.settingValue
    );

    // 5. Create activity log.
    try {
      await ActivityLog.create({
        actorId: req.admin._id,
        actorRole: "Admin",
        cafeId: null,
        action: "PLATFORM_SETTINGS_UPDATED",
        description:
          Object.keys(changedSettings).length > 0
            ? `Admin updated ${Object.keys(changedSettings).length} platform setting(s).`
            : "Admin saved platform settings without changing any values.",
        changes: {
          before: previousSettings,
          after: setting.settingValue,
          changedSettings,
        },
      });
    } catch (logError) {
      console.error(
        "Platform Settings ActivityLog Error:",
        logError
      );
    }

    return res.status(200).json({
      success: true,
      message: "Platform settings saved successfully.",
      data: setting.settingValue,
    });
  } catch (error) {
    console.error("Update Platform Settings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save platform settings.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getLoyaltySettings,
  updateLoyaltySettings,
  getPlatformSettings,
  updatePlatformSettings,
};
