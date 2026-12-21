
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getAllActivityLogs,
} = require("../../controllers/admin/activityLogController");

router.use(adminAuthMiddleware);

router.get("/", getAllActivityLogs);

module.exports = router;
