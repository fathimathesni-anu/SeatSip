
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    mongoose.set("autoIndex", true);

    const connection = await mongoose.connect(
      process.env.MONGODB_URI,
      {
        autoIndex: true,
      }
    );

    console.log("\n========== DATABASE CONNECTION DEBUG ==========");
    console.log("MongoDB Connected Successfully");
    console.log("Connected Database:", connection.connection.name);
    console.log("Connected Host:", connection.connection.host);

    // Check Cafe collection
    const Cafe = require("../models/shared/Cafe");

    console.log("Cafe collection:", Cafe.collection.name);

    // Count cafes
    const cafeCount = await Cafe.countDocuments();

    console.log("Total cafes in database:", cafeCount);

    // Display available cafes
    const cafes = await Cafe.find({})
      .select("_id cafeName status")
      .lean();

    console.log("Available cafes:", cafes);

    console.log("========== END DATABASE DEBUG ==========\n");

    return connection;
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
