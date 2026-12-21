
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Admin = require("../../models/admin/Admin");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// ADMIN LOGIN
// ========================================

const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input.
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Find admin using email.
    const admin = await Admin.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check account status.
    if (admin.accountStatus !== "Active") {
      try {
        await ActivityLog.create({
          actorId: admin._id,
          actorRole: "Admin",
          cafeId: null,
          action: "ADMIN_LOGIN_BLOCKED",
          description:
            "An inactive admin account attempted to log in.",
        });
      } catch (logError) {
        console.error("Admin Security Log Error:", logError);
      }

      return res.status(403).json({
        success: false,
        message: "Your admin account is inactive.",
      });
    }

    // Compare entered password with stored password hash.
    const isPasswordValid = await bcrypt.compare(
      password,
      admin.passwordHash
    );

    if (!isPasswordValid) {
      try {
        await ActivityLog.create({
          actorId: admin._id,
          actorRole: "Admin",
          cafeId: null,
          action: "ADMIN_LOGIN_FAILED",
          description:
            "An admin login attempt failed due to an incorrect password.",
        });
      } catch (logError) {
        console.error("Admin Security Log Error:", logError);
      }

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check JWT secret.
    if (!process.env.JWT_SECRET) {
      throw new Error(
        "JWT_SECRET is missing in environment variables."
      );
    }

    // Generate JWT token.
    const token = jwt.sign(
      {
        id: admin._id,
        role: "Admin",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    // Update last login time.
    admin.lastLoginAt = new Date();
    await admin.save();

    // Record successful login.
    try {
      await ActivityLog.create({
        actorId: admin._id,
        actorRole: "Admin",
        cafeId: null,
        action: "ADMIN_LOGIN_SUCCESS",
        description: "Admin logged in successfully.",
      });
    } catch (logError) {
      console.error("Admin Security Log Error:", logError);
    }

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: "Admin",
      },
    });
  } catch (error) {
    console.error("Admin Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during admin login.",
    });
  }
};

module.exports = {
  adminLogin,
};
