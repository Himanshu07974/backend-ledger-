const express = require("express");
const authContoller = require("../controllers/auth.controller.js");
const router = express.Router();

router.post("/signup", authContoller.registerController);
router.post("/login", authContoller.loginController);

module.exports = router;
