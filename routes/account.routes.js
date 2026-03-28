const express = require("express");
const accountController = require("../controllers/account.controller.js");
const { authMiddleware } = require("../middleware/auth.middleware.js");
const router = express.Router();

router.post("/", authMiddleware, accountController.createAccountController);

/*
    * Get all accounts for the authenticated user
 */
router.get("/", authMiddleware, accountController.getAllAccountsController);

/**
 *  - GET /api/accounts/balance/:accountId
 */

router.get("/balance/:accountId", authMiddleware, accountController.getAccountBalanceController);

module.exports = router;
