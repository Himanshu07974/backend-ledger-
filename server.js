const app = require("./app.js");
require("dotenv").config();
const connect_db = require("./config/db.js");
app.listen(3000, () => {
  console.log(`Server is running on ${process.env.PORT}`);
});
connect_db();
