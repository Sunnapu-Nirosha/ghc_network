const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "touch.env") });
const mongoose = require("mongoose");
const User = require("./models/User");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    const solvers = await User.find({ role: "Solver" }).lean().limit(20);
    console.log("SOLVER COUNT", solvers.length);
    solvers.forEach((user, i) => {
      console.log("---", i, user.name, user.email, user.role);
      console.log("bio:", user.bio);
      console.log("skills:", user.skills);
      console.log(
        "embedding len:",
        Array.isArray(user.embedding) ? user.embedding.length : "null",
      );
    });
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
