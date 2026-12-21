
const jwt = require("jsonwebtoken");
const Admin = require("../models/admin/Admin");

const adminAuthMiddleware = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Admin token is required.",
      });
    }

    const token = authHeader.split(" ")[1];

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Allow only Admin role
    if (decoded.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required.",
      });
    }

    // Confirm that the admin still exists and is active
    const admin = await Admin.findById(decoded.id).select("-passwordHash");

    if (!admin || admin.accountStatus !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Admin account is inactive or does not exist.",
      });
    }

    // Attach admin information to request
    req.admin = admin;

    next();

  } catch (error) {
    console.error("Admin Authentication Error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired admin token.",
    });
  }
};

module.exports = adminAuthMiddleware;
