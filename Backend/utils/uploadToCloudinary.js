
const cloudinary = require("../config/cloudinary");

const uploadToCloudinary = (
  fileBuffer,
  folder = "plater/menu-items"
) => {
  return new Promise((resolve, reject) => {
    // Validate image buffer
    if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
      return reject(
        new Error("Valid image buffer is required.")
      );
    }

    console.log("========== CLOUDINARY UPLOAD ==========");
    console.log("Folder:", folder);
    console.log(
      "Image size:",
      (fileBuffer.length / 1024).toFixed(2),
      "KB"
    );
    console.log("Starting upload...");
    
    let completed = false;

    const finish = (callback, value) => {
      if (completed) return;

      completed = true;
      callback(value);
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",

        // Allow up to 120 seconds for Cloudinary response
        timeout: 120000,
      },
      (error, result) => {
        if (error) {
          console.error("========== CLOUDINARY ERROR ==========");
          console.error("Message:", error.message);
          console.error("HTTP Code:", error.http_code);
          console.error("Name:", error.name);

          if (error.request_id) {
            console.error("Request ID:", error.request_id);
          }

          console.error("======================================");

          return finish(reject, error);
        }

        if (!result?.secure_url || !result?.public_id) {
          return finish(
            reject,
            new Error(
              "Cloudinary did not return valid image details."
            )
          );
        }

        console.log("Cloudinary upload successful!");
        console.log("Public ID:", result.public_id);
        console.log("Image URL:", result.secure_url);
        console.log("======================================");

        finish(resolve, {
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.on("error", (error) => {
      console.error(
        "Cloudinary stream error:",
        error.message
      );

      finish(reject, error);
    });

    uploadStream.end(fileBuffer);
  });
};

module.exports = uploadToCloudinary;
