const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  resourcesNeeded: { type: String, required: true },
  status: { type: String, default: "Pending" },
  createdAt: { type: Date, default: Date.now },
  seekerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  solverId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  solverName: { type: String },
});

module.exports = mongoose.model("Project", projectSchema);
