const mongoose = require("mongoose");
const connect_db = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Db Connected");
  } catch (error) {
    console.log(error);
  }
};

module.exports = connect_db;