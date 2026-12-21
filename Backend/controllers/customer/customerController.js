
const Customer = require("../../models/customer/Customer");
const OTPVerification = require("../../models/customer/OTPVerification");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

// ========================================
// 1. CUSTOMER REGISTRATION
// ========================================

const registerCustomer = async (req, res) => {
  try {
    const { name, phone } = req.body;

    if (
      !name ||
      typeof name !== "string" ||
      !phone ||
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid name and phone number are required.",
      });
    }

    const customerName = name.trim();
    const customerPhone = phone.trim().replace(/\s+/g, "");

    if (!customerName) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name.",
      });
    }

    if (!/^\+?[0-9]{10,15}$/.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    const existingCustomer = await Customer.findOne({
      phone: customerPhone,
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "This phone number is already registered.",
      });
    }

    const verifiedOTP = await OTPVerification.findOne({
      phone: customerPhone,
      verified: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!verifiedOTP) {
      return res.status(400).json({
        success: false,
        message: "Please verify your phone number before registration.",
      });
    }

    const customer = await Customer.create({
      name: customerName,
      phone: customerPhone,
    });

    await OTPVerification.deleteMany({
      phone: customerPhone,
    });

    return res.status(201).json({
      success: true,
      message: "Customer registered successfully. Awaiting admin approval.",
      customer: {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
        approvalStatus: customer.approvalStatus,
        accountStatus: customer.accountStatus,
        createdAt: customer.createdAt,
      },
    });
  } catch (error) {
    console.error("Customer Registration Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This phone number is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error during customer registration.",
    });
  }
};


// ========================================
// 2. GENERATE OTP
// ========================================

const generateOTP = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Phone number is required.",
      });
    }

    const customerPhone = phone.trim().replace(/\s+/g, "");

    if (!/^\+?[0-9]{10,15}$/.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await OTPVerification.create({
      phone: customerPhone,
      otpHash,
      expiresAt,
      verified: false,
    });

    // Development testing only
    return res.status(200).json({
      success: true,
      message: "OTP generated successfully.",
      expiresAt,
      developmentOTP: otp,
    });
  } catch (error) {
    console.error("OTP Generation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while generating OTP.",
    });
  }
};


// ========================================
// 3. VERIFY OTP
// ========================================

const verifyOTP = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: "Phone number and OTP are required.",
      });
    }

    const customerPhone = phone.trim().replace(/\s+/g, "");
    const enteredOTP = String(otp).trim();

    if (!/^\+?[0-9]{10,15}$/.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    if (!/^[0-9]{6}$/.test(enteredOTP)) {
      return res.status(400).json({
        success: false,
        message: "OTP must contain exactly 6 digits.",
      });
    }

    const otpRecord = await OTPVerification.findOne({
      phone: customerPhone,
      verified: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "OTP is invalid or expired. Please request a new OTP.",
      });
    }

    const isMatch = await bcrypt.compare(
      enteredOTP,
      otpRecord.otpHash
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    otpRecord.verified = true;
    await otpRecord.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      phone: customerPhone,
      verified: true,
    });

  } catch (error) {
    console.error("OTP Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while verifying OTP.",
    });
  }
};


// ========================================
// 4. CUSTOMER LOGIN
// ========================================

const loginCustomer = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Phone number is required.",
      });
    }

    const customerPhone = phone.trim().replace(/\s+/g, "");

    if (!/^\+?[0-9]{10,15}$/.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    // Check successful OTP verification
    const verifiedOTP = await OTPVerification.findOne({
      phone: customerPhone,
      verified: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!verifiedOTP) {
      return res.status(401).json({
        success: false,
        message: "Please verify your OTP before logging in.",
      });
    }

    // Find registered customer
    const customer = await Customer.findOne({
      phone: customerPhone,
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found. Please register first.",
      });
    }

    // Check admin approval
    if (customer.approvalStatus !== "Approved") {
      return res.status(403).json({
        success: false,
        message: "Your account is awaiting admin approval.",
      });
    }

    // Check account status
    if (customer.accountStatus !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active. Please contact support.",
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        customerId: customer._id.toString(),
        role: "Customer",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    // Consume OTP after successful login
    await OTPVerification.deleteMany({
      phone: customerPhone,
    });

    return res.status(200).json({
      success: true,
      message: "Customer login successful.",
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
        approvalStatus: customer.approvalStatus,
        accountStatus: customer.accountStatus,
      },
    });

  } catch (error) {
    console.error("Customer Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during customer login.",
    });
  }
};

// ========================================
// 5. GET CUSTOMER PROFILE
// ========================================

const getCustomerProfile = async (req, res) => {
  try {
    const customer = req.customer;

    return res.status(200).json({
      success: true,
      message: "Customer profile retrieved successfully.",
      customer: {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
        approvalStatus: customer.approvalStatus,
        accountStatus: customer.accountStatus,
        createdAt: customer.createdAt,
      },
    });
  } catch (error) {
    console.error("Customer Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while retrieving customer profile.",
    });
  }
};


// ========================================
// 6. UPDATE CUSTOMER PROFILE
// ========================================

const updateCustomerProfile = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid customer name is required.",
      });
    }

    const customer = await Customer.findByIdAndUpdate(
      req.customer._id,
      {
        $set: {
          name: name.trim(),
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer profile updated successfully.",
      customer: {
        id: customer._id,
        name: customer.name,
        phone: customer.phone,
        approvalStatus: customer.approvalStatus,
        accountStatus: customer.accountStatus,
      },
    });
  } catch (error) {
    console.error("Customer Profile Update Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating customer profile.",
    });
  }
};


// ========================================
// EXPORT CONTROLLER FUNCTIONS
// ========================================

module.exports = {
  registerCustomer,
  generateOTP,
  verifyOTP,
  loginCustomer,
  getCustomerProfile,
  updateCustomerProfile,

};
