const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model.js");
const { sendRegistrationEmail } = require("../services/email.service.js");

const registerController = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const isExists = await userModel.findOne({ email });
    if (isExists) {
      return res.status(409).json({
        message: "User already exists",
      });
    }
    const user = await userModel.create({
      email,
      password,
      name,
    });
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    res.cookie("token", token);
    res.status(201).json({
      user: {
        _id: user._id,
        email,
        name,
      },
      token,
    });
    await sendRegistrationEmail(user.email, user.name);
  } catch (error) {
    res.json({
      message: error.message,
    });
  }
};

const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(401).json({
        message: "User Not Found",
      });
    }
    const isMatch = user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        message: "User Not Found",
      });
    }
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    res.cookie("token", token);

    res.status(200).json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
      },
      token,
    });
  } catch (error) {
    res.json({
      message: error.message,
    });
  }
};

module.exports = {
  registerController,
  loginController,
};
