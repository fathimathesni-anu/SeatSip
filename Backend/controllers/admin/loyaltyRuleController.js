
const mongoose = require("mongoose");

const LoyaltyRule = require("../../models/admin/LoyaltyRule");
const Cafe = require("../../models/shared/Cafe");

// ========================================
// CONSTANTS
// ========================================

const ALLOWED_RULE_TYPES = ["Earning", "Redemption"];

const ALLOWED_SCOPES = ["Platform", "Selected Cafes"];

const ALLOWED_FIELDS = [
  "ruleName",
  "ruleType",
  "scope",
  "pointsValue",
  "minimumPoints",
  "minimumOrderAmount",
  "eligibleCafeIds",
  "isActive",
  "effectiveFrom",
  "effectiveTo",
];

// ========================================
// HELPER FUNCTIONS
// ========================================

// Supports both ObjectId objects and string IDs.
const isValidId = (id) => {
  if (id instanceof mongoose.Types.ObjectId) {
    return true;
  }

  return (
    typeof id === "string" &&
    /^[0-9a-fA-F]{24}$/.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
  );
};

const isValidDate = (value) => {
  return (
    value instanceof Date &&
    !Number.isNaN(value.getTime())
  );
};

const validateRuleData = (data) => {
  if (
    typeof data.ruleName !== "string" ||
    !data.ruleName.trim()
  ) {
    return "Rule name is required.";
  }

  if (!ALLOWED_RULE_TYPES.includes(data.ruleType)) {
    return "Invalid loyalty rule type.";
  }

  if (!ALLOWED_SCOPES.includes(data.scope)) {
    return "Invalid loyalty rule scope.";
  }

  if (
    data.pointsValue === undefined ||
    data.pointsValue === null ||
    !Number.isFinite(Number(data.pointsValue)) ||
    Number(data.pointsValue) < 0
  ) {
    return "Points value must be a valid non-negative number.";
  }

  if (
    data.ruleType === "Earning" &&
    Number(data.pointsValue) <= 0
  ) {
    return "Earning points per ₹100 must be greater than zero.";
  }

  if (
    data.minimumPoints === undefined ||
    data.minimumPoints === null ||
    !Number.isFinite(Number(data.minimumPoints)) ||
    Number(data.minimumPoints) < 0
  ) {
    return "Minimum points must be a valid non-negative number.";
  }

  if (
    data.minimumOrderAmount === undefined ||
    data.minimumOrderAmount === null ||
    !Number.isFinite(Number(data.minimumOrderAmount)) ||
    Number(data.minimumOrderAmount) < 0
  ) {
    return "Minimum order amount must be a valid non-negative number.";
  }

  if (typeof data.isActive !== "boolean") {
    return "isActive must be a boolean.";
  }

  if (!Array.isArray(data.eligibleCafeIds)) {
    return "Eligible cafe IDs must be an array.";
  }

  if (
    data.eligibleCafeIds.some((id) => !isValidId(id))
  ) {
    return "One or more cafe IDs are invalid.";
  }

  if (
    data.scope === "Selected Cafes" &&
    data.eligibleCafeIds.length === 0
  ) {
    return "Select at least one cafe for a cafe-specific rule.";
  }

  if (!isValidDate(data.effectiveFrom)) {
    return "Effective start date is invalid.";
  }

  if (
    data.effectiveTo !== null &&
    !isValidDate(data.effectiveTo)
  ) {
    return "Effective end date is invalid.";
  }

  if (
    data.effectiveTo &&
    data.effectiveTo < data.effectiveFrom
  ) {
    return "End date cannot be earlier than the start date.";
  }

  return null;
};

// Convert date inputs safely.
const parseDate = (value) => {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value !== "string" || !value.trim()) {
    return new Date(NaN);
  }

  return new Date(value);
};

// ========================================
// VALIDATE SELECTED CAFES
// ========================================

const validateEligibleCafes = async (cafeIds) => {
  if (cafeIds.length === 0) {
    return true;
  }

  const uniqueCafeIds = [
    ...new Set(cafeIds.map(String)),
  ];

  const existingCount = await Cafe.countDocuments({
    _id: {
      $in: uniqueCafeIds.map(
        (id) => new mongoose.Types.ObjectId(id)
      ),
    },
  });

  return existingCount === uniqueCafeIds.length;
};

// ========================================
// GET ALL LOYALTY RULES
// ========================================

const getLoyaltyRules = async (req, res) => {
  try {
    const rules = await LoyaltyRule.find()
      .select("-__v")
      .populate({
        path: "eligibleCafeIds",
        select: "cafeName",
      })
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: rules.length,
      data: rules,
    });
  } catch (error) {
    console.error("Get Loyalty Rules Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch loyalty rules.",
    });
  }
};

// ========================================
// CREATE LOYALTY RULE
// ========================================

const createLoyaltyRule = async (req, res) => {
  try {
    const {
      ruleName,
      ruleType,
      scope = "Platform",
      pointsValue,
      minimumPoints = 0,
      minimumOrderAmount = 150,
      eligibleCafeIds = [],
      isActive = true,
      effectiveFrom = new Date(),
      effectiveTo = null,
    } = req.body;

    const ruleData = {
      ruleName,
      ruleType,
      scope,
      pointsValue,
      minimumPoints,
      minimumOrderAmount,
      eligibleCafeIds,
      isActive,
      effectiveFrom: parseDate(effectiveFrom),
      effectiveTo:
        effectiveTo === null || effectiveTo === ""
          ? null
          : parseDate(effectiveTo),
    };

    const validationError = validateRuleData(ruleData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const cafesExist = await validateEligibleCafes(
      ruleData.eligibleCafeIds
    );

    if (!cafesExist) {
      return res.status(400).json({
        success: false,
        message: "One or more selected cafes do not exist.",
      });
    }

    ruleData.ruleName = ruleData.ruleName.trim();

    const rule = await LoyaltyRule.create(ruleData);

    return res.status(201).json({
      success: true,
      message: "Loyalty rule created successfully.",
      data: rule,
    });
  } catch (error) {
    console.error("Create Loyalty Rule Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create loyalty rule.",
    });
  }
};

// ========================================
// UPDATE LOYALTY RULE
// ========================================

const updateLoyaltyRule = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid loyalty rule ID.",
      });
    }

    // Fetch existing rule.
    const existingRule = await LoyaltyRule.findById(id)
      .select("-__v")
      .lean();

    if (!existingRule) {
      return res.status(404).json({
        success: false,
        message: "Loyalty rule not found.",
      });
    }

    // Allow only approved fields.
    const updates = {};

    ALLOWED_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Normalize dates and preserve unchanged fields.
    const finalData = {
      ...existingRule,
      ...updates,

      effectiveFrom:
        updates.effectiveFrom !== undefined
          ? parseDate(updates.effectiveFrom)
          : new Date(existingRule.effectiveFrom),

      effectiveTo:
        updates.effectiveTo !== undefined
          ? (
              updates.effectiveTo === null ||
              updates.effectiveTo === ""
                ? null
                : parseDate(updates.effectiveTo)
            )
          : (
              existingRule.effectiveTo
                ? new Date(existingRule.effectiveTo)
                : null
            ),
    };

    const validationError = validateRuleData(finalData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Validate all selected cafe references.
    const cafesExist = await validateEligibleCafes(
      finalData.eligibleCafeIds
    );

    if (!cafesExist) {
      return res.status(400).json({
        success: false,
        message: "One or more selected cafes do not exist.",
      });
    }

    if (updates.ruleName !== undefined) {
      updates.ruleName = updates.ruleName.trim();
    }

    if (updates.effectiveFrom !== undefined) {
      updates.effectiveFrom = finalData.effectiveFrom;
    }

    if (updates.effectiveTo !== undefined) {
      updates.effectiveTo = finalData.effectiveTo;
    }

    // Perform atomic database update.
    const rule = await LoyaltyRule.findByIdAndUpdate(
      id,
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .select("-__v")
      .populate({
        path: "eligibleCafeIds",
        select: "cafeName",
      })
      .lean();

    if (!rule) {
      return res.status(404).json({
        success: false,
        message: "Loyalty rule not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Loyalty rule updated successfully.",
      data: rule,
    });
  } catch (error) {
    console.error("Update Loyalty Rule Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update loyalty rule.",
    });
  }
};

// ========================================
// DELETE LOYALTY RULE
// ========================================

const deleteLoyaltyRule = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid loyalty rule ID.",
      });
    }

    const rule = await LoyaltyRule.findByIdAndDelete(id);

    if (!rule) {
      return res.status(404).json({
        success: false,
        message: "Loyalty rule not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Loyalty rule deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Loyalty Rule Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete loyalty rule.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getLoyaltyRules,
  createLoyaltyRule,
  updateLoyaltyRule,
  deleteLoyaltyRule,
};
