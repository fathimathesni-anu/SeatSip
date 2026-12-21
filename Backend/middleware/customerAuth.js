
const jwt = require("jsonwebtoken");
const Customer = require("../models/customer/Customer");

const customerAuth = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    const token = authHeader.split(" ")[1];

    // Verify JWT token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Ensure this is a customer token
    if (decoded.role !== "Customer" || !decoded.customerId) {
      return res.status(403).json({
        success: false,
        message: "Invalid customer authentication.",
      });
    }

    // Find customer
    const customer = await Customer.findById(decoded.customerId);

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    // Check approval status
    if (customer.approvalStatus !== "Approved") {
      return res.status(403).json({
        success: false,
        message: "Customer account is not approved.",
      });
    }

    // Check account status
    if (customer.accountStatus !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Customer account is not active.",
      });
    }

    // Attach customer to request
    req.customer = customer;

    next();

  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    console.error("Customer Authentication Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during authentication.",
    });
  }
};

module.exports = customerAuth;
