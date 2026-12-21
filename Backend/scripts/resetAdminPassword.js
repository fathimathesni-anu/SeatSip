
require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Admin = require("../models/admin/Admin");

const resetAdminPassword = async () => {
  try {
    await connectDB();

    const email = "admin@plater.com";
    const newPassword = "ChangeMe@123";

    const admin = await Admin.findOne({ email });

    if (!admin) {
      console.log("Admin account not found.");
      return;
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    admin.accountStatus = "Active";

    await admin.save();

    console.log("Admin password updated successfully!");
    console.log("Admin email:", admin.email);
  } catch (error) {
    console.error("Password reset failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();
