const express = require("express");
const transactionRouter = express.Router();
const transactionController = require("../controllers/transaction.controller.js");

const { authMiddleware,authSystemUserMiddleware } = require("../middleware/auth.middleware.js");

transactionRouter.post(
  "/",
  authMiddleware,
  transactionController.createTransactionController,
);

/**
 * POST /api/transactions
 * Create initial funds transaction from system account to user account when user registers
 */

transactionRouter.post(
  "/system/initial-funds",
  authSystemUserMiddleware,
  transactionController.createInitialFundsTransaction,
);

module.exports = transactionRouter;
