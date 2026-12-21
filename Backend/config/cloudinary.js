
const cloudinary = require("cloudinary").v2;

// Read credentials from Backend/.env
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

// Validate Cloudinary credentials
if (!cloudName || !apiKey || !apiSecret) {
  throw new Error(
    "Cloudinary configuration error: Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env"
  );
}

// Configure Cloudinary
cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
  debug: true,
});

console.log("========== CLOUDINARY CONFIGURATION ==========");
console.log("Cloud Name: Loaded");
console.log("API Key: Loaded");
console.log("API Secret: Loaded");
console.log("Secure HTTPS: Enabled");
console.log("Debug Mode: Enabled");
console.log("===============================================");

module.exports = cloudinary;
