
const jwt = require("jsonwebtoken");

const CRMUser = require("../models/crm/CRMUser");
const CRMUserCafe = require("../models/crm/CRMUserCafe");

const crmAuthMiddleware = (requiredPermission = null) => {
  return async (req, res, next) => {
    try {
      // ========================================
      // 1. CHECK AUTHORIZATION HEADER
      // ========================================

      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "CRM authentication token is required.",
        });
      }

      // ========================================
      // 2. CHECK JWT SECRET
      // ========================================

      if (!process.env.JWT_SECRET) {
        return res.status(500).json({
          success: false,
          message: "Server authentication configuration error.",
        });
      }

      // ========================================
      // 3. VERIFY JWT TOKEN
      // ========================================

      const token = authHeader.slice(7).trim();

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (!decoded || !decoded.id) {
        return res.status(401).json({
          success: false,
          message: "Invalid CRM authentication token.",
        });
      }

      // ========================================
      // 4. FIND ACTIVE CRM USER
      // ========================================

      const crmUser = await CRMUser.findById(decoded.id);

      if (!crmUser || crmUser.accountStatus !== "Active") {
        return res.status(403).json({
          success: false,
          message: "CRM account not found or inactive.",
        });
      }

      // ========================================
      // 5. CHECK CRM PERMISSIONS
      // ========================================

      const permissions = crmUser.permissions || {};

      if (requiredPermission) {
        const hasPermission =
          permissions.All === true ||
          permissions[requiredPermission] === true;

        if (!hasPermission) {
          return res.status(403).json({
            success: false,
            message: `You do not have permission to access ${requiredPermission}.`,
          });
        }
      }

      // ========================================
      // 6. FIND ACTIVE CAFE ASSIGNMENTS
      // ========================================

      const assignments = await CRMUserCafe.find({
        crmUserId: crmUser._id,
      })
        .select("cafeId -_id")
        .populate({
          path: "cafeId",
          match: {
            status: "Active",
          },
        })
        .lean();

      // Only active cafes are returned by the population match.
      const activeAssignments = assignments.filter(
        (assignment) => assignment.cafeId
      );

      if (activeAssignments.length === 0) {
        return res.status(403).json({
          success: false,
          message: "No active cafe assignments found.",
        });
      }

      // ========================================
      // 7. ATTACH USER AND CAFES TO REQUEST
      // ========================================

      req.crmUser = crmUser;

      req.assignedCafes = activeAssignments.map(
        (assignment) => assignment.cafeId
      );

      req.assignedCafeIds = activeAssignments.map(
        (assignment) => assignment.cafeId._id
      );

      // ========================================
      // 8. CONTINUE TO NEXT MIDDLEWARE
      // ========================================

      return next();

    } catch (error) {
      console.error("CRM Authentication Error:", error.message);

      if (
        error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError"
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired CRM authentication token.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "CRM authentication failed.",
      });
    }
  };
};

module.exports = crmAuthMiddleware;
