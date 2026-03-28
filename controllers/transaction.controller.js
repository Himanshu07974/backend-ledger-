const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service.js");
const mongoose = require("mongoose");
async function createTransactionController(req, res) {
  /*
   * 1. Validate Request
   */
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "fromAccount, toAccount, amount and idempotencyKey are required",
    });
  }

  const formUserAccount = await accountModel.findById({ _id: fromAccount });
  const toUserAccount = await accountModel.findById({ _id: toAccount });
  if (!formUserAccount || !toUserAccount) {
    return res.status(404).json({
      message: "fromAccount or toAccount not found",
    });
  }

  /*2 validate idempotencyKey */
  const isTransactionExist = await transactionModel.findOne({ idempotencyKey });
  if (isTransactionExist) {
    if (isTransactionExist.status === "COMPLETED") {
      return res.status(200).json({
        message: "Transaction already processed",
        transaction: isTransactionExist,
      });
    }

    if (isTransactionExist.status === "PENDING") {
      return res.status(200).json({
        message: "Transaction is being processed",
      });
    }

    if (isTransactionExist.status === "FAILED") {
      return res.status(500).json({
        message: "Transaction processing failed, please retry",
      });
    }
    if (isTransactionExist.status === "REVERSED") {
      return res.status(500).json({
        message: "Transaction has been reversed, please retry",
      });
    }
  }

  /* 3 Create Account Status */
  if (
    formUserAccount.status !== "ACTIVE" ||
    toUserAccount.status !== "ACTIVE"
  ) {
    return res.status(400).json({
      message:
        "Both fromAccount and toAccount must be ACTIVE to process the transaction",
    });
  }
  /**
   * 4. Derive sender balance from ledger
   */

  const balance = await formUserAccount.getBalance();
  if (balance < amount) {
    return res.status(400).json({
      message: "Insufficient balance in fromAccount",
    });
  }

  try {
    /**
     * 5.Create transaction (Pending)
     */
    const session = await mongoose.startSession();
    session.startTransaction();

    const transaction = new transactionModel({
      fromAccount,
      toAccount,
      amount,
      idempotencyKey,
      status: "PENDING",
    });

    const debitLedgerEntry = await ledgerModel.create(
      [
        {
          account: fromAccount,
          amount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session },
    );

    await (() => {
      return new Promise((resolve) => setTimeout(resolve, 100 * 1000));
    })();

    const creditLedgerEntry = await ledgerModel.create(
      [
        {
          account: toAccount,
          amount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session },
    );

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
    session.endSession();
  } catch (error) {
    return res.status(500).json({
      message: "Transaction processing failed",
      error: error.message,
    });
  }

  /**
   * 6 Send email notification
   */
  await emailService.sendTransactionEmail(
    req.user.email,
    req.user.name,
    amount,
    fromAccount,
    toAccount,
  );
  return res.status(201).json({
    message: "Transaction completed successfully",
    transaction,
  });
}

async function createInitialFundsTransaction(req, res) {
  const { toAccount, amount, idempotencyKey } = req.body;

  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount and idempotencyKey are required",
    });
  }

  const toUserAccount = await accountModel.findById({ _id: toAccount });
  if (!toUserAccount) {
    return res.status(404).json({
      message: "toAccount not found",
    });
  }
  let fromUserAccount = await accountModel.findOne({
    systemUser: true,
    user: req.user._id,
  });

  if (!fromUserAccount) {
    fromUserAccount = await accountModel.create({
      user: req.user._id, // ✅ REQUIRED (this fixes your error)
      systemUser: true,
      status: "ACTIVE",
    });
  }
  const session = await mongoose.startSession();
  session.startTransaction();

  const transaction = (
    await transactionModel.create(
      {
        fromAccount: fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING",
      },
      { session },
    )
  )[0];
  const debitLedgerEntry = await ledgerModel.create(
    [
      {
        account: fromUserAccount._id,
        amount,
        transaction: transaction._id,
        type: "DEBIT",
      },
    ],
    { session },
  );

  const creditLedgerEntry = await ledgerModel.create(
    [
      {
        account: toAccount,
        amount,
        transaction: transaction._id,
        type: "CREDIT",
      },
    ],
    { session },
  );

  await transactionModel.findByIdAndUpdate(
    { _id: transaction._id },
    { status: "COMPLETED" },
    { session },
  );

  await session.commitTransaction();
  session.endSession();

  return res.status(201).json({
    message: "Initial funds transaction completed successfully",
    transaction,
  });
}

module.exports = {
  createTransactionController,
  createInitialFundsTransaction,
};
