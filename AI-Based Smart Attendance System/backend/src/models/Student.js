const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    rollNumber: { type: String, required: true, unique: true },
    faceEncodings: {
      type: [[Number]],
      default: []
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);

