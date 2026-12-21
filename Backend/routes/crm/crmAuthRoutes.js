
const express = require("express");

const router = express.Router();

const {
  loginCRM,
} = require("../../controllers/crm/crmAuthController");

// POST /api/crm/auth/login
router.post("/login", loginCRM);

module.exports = router;
