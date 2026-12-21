
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const CRMUser = require("../../models/crm/CRMUser");
const CRMUserCafe = require("../../models/crm/CRMUserCafe");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// HELPER: CREATE CRM SECURITY LOG
// ========================================

const createCRMSecurityLog = async (
  crmUser,
  action,
  description
) => {
  try {
    const savedLog = await ActivityLog.create({
      actorId: crmUser._id,
      actorRole: "CRM",
      cafeId: null,
      action,
      description,
    });

    console.log(
      "CRM SECURITY LOG SAVED:",
      savedLog.action,
      "| Log ID:",
      savedLog._id.toString()
    );

    return savedLog;
  } catch (logError) {
    console.error("CRM Security Log Error:", logError);
    return null;
  }
};

// ========================================
// CRM LOGIN
// ========================================

const loginCRM = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    // 1. Validate input.
    if (
      !identifier ||
      typeof identifier !== "string" ||
      !password ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const email = identifier.trim().toLowerCase();

    if (email.length > 254 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // 2. Check database connection.
    if (CRMUser.db.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database connection is unavailable.",
      });
    }

    // 3. Check JWT secret.
    if (!process.env.JWT_SECRET) {
      console.error("CRM LOGIN: JWT_SECRET is missing.");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error.",
      });
    }

    // 4. Database diagnostics.
    console.log("\n========== CRM LOGIN DATABASE DEBUG ==========");
    console.log("Process ID:", process.pid);
    console.log("Mongoose Database:", mongoose.connection.name);
    console.log("CRM Model Database:", CRMUser.db.name);
    console.log("CRM Model Host:", CRMUser.db.host);
    console.log("CRM Collection:", CRMUser.collection.name);
    console.log(
      "Default Connection:",
      CRMUser.db === mongoose.connection
    );
    console.log("===============================================\n");

    // 5. Find CRM user.
    const crmUser = await CRMUser.findOne({ email }).select(
      "+passwordHash"
    );

    if (!crmUser) {
      console.log("CRM LOGIN: User not found:", email);

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const userId = crmUser._id.toString();

    console.log("\n========== CRM LOGIN USER DEBUG ==========");
    console.log("User ID:", userId);
    console.log("Email:", crmUser.email);
    console.log("Account Status:", crmUser.accountStatus);
    console.log("==========================================\n");

    // 6. Check account status.
    if (crmUser.accountStatus !== "Active") {
      await createCRMSecurityLog(
        crmUser,
        "CRM_LOGIN_BLOCKED",
        "An inactive CRM account attempted to log in."
      );

      return res.status(403).json({
        success: false,
        message:
          "Your CRM account is inactive. Please contact the administrator.",
      });
    }

    // 7. Verify password.
    if (!crmUser.passwordHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      crmUser.passwordHash
    );

    if (!isPasswordValid) {
      console.log(
        "CRM LOGIN: Incorrect password detected for:",
        crmUser.email
      );

      await createCRMSecurityLog(
        crmUser,
        "CRM_LOGIN_FAILED",
        "A CRM login attempt failed due to an incorrect password."
      );

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // 8. Get assigned cafes.
    const assignments = await CRMUserCafe.find({
      crmUserId: crmUser._id,
    }).populate({
      path: "cafeId",
      select: "cafeName address status",
    });

    const assignedCafes = assignments
      .filter(
        (assignment) =>
          assignment.cafeId &&
          assignment.cafeId.status === "Active"
      )
      .map((assignment) => ({
        cafeId: assignment.cafeId._id,
        cafeName: assignment.cafeId.cafeName,
        address: assignment.cafeId.address,
        status: assignment.cafeId.status,
        assignedAt: assignment.assignedAt,
      }));

    // 9. Check cafe assignment.
    if (assignedCafes.length === 0) {
      await createCRMSecurityLog(
        crmUser,
        "CRM_LOGIN_NO_CAFE",
        "CRM login was blocked because no active cafe was assigned."
      );

      return res.status(403).json({
        success: false,
        message:
          "No active cafe has been assigned to your CRM account. Please contact the administrator.",
      });
    }

    // 10. Update last login.
    crmUser.lastLoginAt = new Date();
    await crmUser.save();

    // 11. Verify user through the same model connection.
    const verifiedUser = await CRMUser.findById(userId).select(
      "_id email"
    );

    if (!verifiedUser) {
      console.error("CRM LOGIN: User verification failed:", userId);

      return res.status(500).json({
        success: false,
        message: "CRM account verification failed.",
      });
    }

    // 12. Generate JWT.
    const token = jwt.sign(
      {
        id: verifiedUser._id.toString(),
        role: crmUser.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    // 13. Verify JWT.
    const decodedToken = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    console.log("\n========== CRM LOGIN TOKEN DEBUG ==========");
    console.log("Process ID:", process.pid);
    console.log("Database:", CRMUser.db.name);
    console.log("Collection:", CRMUser.collection.name);
    console.log("Login User ID:", verifiedUser._id.toString());
    console.log("JWT User ID:", decodedToken.id);
    console.log(
      "IDs Match:",
      verifiedUser._id.toString() === decodedToken.id
    );
    console.log("============================================\n");

    // 14. Record successful CRM login.
    await createCRMSecurityLog(
      crmUser,
      "CRM_LOGIN_SUCCESS",
      "CRM user logged in successfully."
    );

    // 15. Send response.
    return res.status(200).json({
      success: true,
      message: "CRM login successful.",
      token,

      crmUser: {
        id: crmUser._id,
        name: crmUser.name,
        email: crmUser.email,
        role: crmUser.role,
        permissions: crmUser.permissions,
        accountStatus: crmUser.accountStatus,
        lastLoginAt: crmUser.lastLoginAt,
      },

      assignedCafes,
    });
  } catch (error) {
    console.error("CRM Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during CRM login.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  loginCRM,
};
