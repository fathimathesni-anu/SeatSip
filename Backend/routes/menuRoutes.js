
const express = require("express");

const router = express.Router();

// Menu controller
const {
  getCustomerMenu,
} = require("../controllers/menuController");

// Get customer menu for a specific cafe
router.get("/:cafeId", getCustomerMenu);

module.exports = router;
