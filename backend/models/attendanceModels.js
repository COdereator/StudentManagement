const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  date: {
    type: String,
    required: true
  },

  timing: {
    type: String,
    required: true
  },

  students: [
    {
      studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true
      },

      status: {
        type: String,
        enum: ["Present", "Absent"],
        required: true
      }
    }
  ]
}, { timestamps: true });

attendanceSchema.index(
  { date: 1, timing: 1 },
  { unique: true }
);

const Attendance = mongoose.model(
  "Attendance",
  attendanceSchema
);

module.exports = Attendance