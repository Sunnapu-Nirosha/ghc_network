const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: { type: String, required: false }, // Login/Register modal lo name ledhu kabatti false cheyali
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  bio: { type: String, required: false }, // Registration modal lo bio ledhu kabatti false cheyali
  role: {
    type: String,
    enum: ["Solver", "Seeker", "Admin"],
    default: "Seeker",
  },
  isVisible: { type: Boolean, default: true },
  embedding: { type: [Number], default: [] },
  scaleBenefits: {
    firstProjectAccelerator: { type: Boolean, default: false },
    projectExpansion: { type: Boolean, default: false },
    collaborationBoost: { type: Boolean, default: false },
    solverShowcase: { type: Boolean, default: false },
  },
});

module.exports = mongoose.model("User", UserSchema);
