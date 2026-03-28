const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");

async function authMiddleware(req, res, next) {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({
      message: "Token is missing",
    });
  }
  try {
    const decode = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decode.userId);
    req.user = user;
    next();
  } catch (error) {
    return res.json({
      message: "Unautorized access, token is required",
    });
  }
}

async function authSystemUserMiddleware(req, res, next) {
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({
      message: "Token is missing",
    });
  }
  try {
    const decode = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decode.userId).select("+systemUser");
    if (!user || !user.systemUser) {
      return res.status(403).json({
        message: "Forbidden, system user access required",
      });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.json({
      message: "Unautorized access, token is required",
    });
  }
}

module.exports = { authMiddleware, authSystemUserMiddleware };
