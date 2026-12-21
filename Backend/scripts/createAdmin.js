
require("dotenv").config();

const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const Admin = require("../models/admin/Admin");

const createAdmin = async () => {
  try {
    // Connect using the existing db.js
    await connectDB();

    console.log("Database connection established.");

    // Check whether admin already exists
    const existingAdmin = await Admin.findOne({
      email: "admin@plater.com",
    });

    if (existingAdmin) {
      console.log("Admin already exists.");
      return;
    }

    // Hash admin password
    const passwordHash = await bcrypt.hash(
      "ChangeMe@123",
      12
    );

    // Create admin account
    const admin = await Admin.create({
      name: "Plater Super Admin",
      email: "admin@plater.com",
      passwordHash,
      accountStatus: "Active",
    });

    console.log("================================");
    console.log("Admin created successfully!");
    console.log("Admin ID:", admin._id);
    console.log("Admin Email:", admin.email);
    console.log("Account Status:", admin.accountStatus);
    console.log("================================");

  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    // Close database connection
    const mongoose = require("mongoose");

    await mongoose.disconnect();
  }
};

createAdmin();

