const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
  seekerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  solverId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  sender: String, // 'Seeker' or 'Solver'
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Message", messageSchema);
