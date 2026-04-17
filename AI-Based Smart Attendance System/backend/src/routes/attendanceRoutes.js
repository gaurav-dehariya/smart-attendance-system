const express = require("express");
const axios = require("axios");
const FormData = require("form-data");
const multer = require("multer");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const auth = require("../middleware/auth");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

function todayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

router.post("/mark", auth, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image is required" });
    }

    const date = req.body.date || todayString();
    const students = await Student.find();

    if (students.length === 0) {
      return res.status(400).json({ message: "Add students before taking attendance" });
    }

    const knownStudents = students.map((student) => ({
      id: student._id.toString(),
      name: student.name,
      rollNumber: student.rollNumber,
      encodings: student.faceEncodings
    }));

    const form = new FormData();
    form.append("image", req.file.buffer, {
      filename: req.file.originalname || "capture.jpg",
      contentType: req.file.mimetype
    });
    form.append("known_students", JSON.stringify(knownStudents));

    const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/faces/recognize`, form, {
      headers: form.getHeaders()
    });

    const recognizedIds = new Set((aiResponse.data.recognized || []).map((student) => student.id));

    const records = await Promise.all(
      students.map((student) => {
        const status = recognizedIds.has(student._id.toString()) ? "Present" : "Absent";

        return Attendance.findOneAndUpdate(
          { student: student._id, date },
          { student: student._id, date, status },
          { new: true, upsert: true, setDefaultsOnInsert: true }
        ).populate("student", "name rollNumber");
      })
    );

    res.json({
      date,
      facesDetected: aiResponse.data.facesDetected || 0,
      recognized: aiResponse.data.recognized || [],
      records
    });
  } catch (error) {
    res.status(500).json({
      message: "Attendance marking failed",
      error: error.response?.data?.detail || error.message
    });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const date = req.query.date || todayString();
    const students = await Student.find().sort({ rollNumber: 1 });
    const records = await Attendance.find({ date }).populate("student", "name rollNumber");
    const recordMap = new Map(records.map((record) => [record.student._id.toString(), record]));

    const attendance = students.map((student) => {
      const record = recordMap.get(student._id.toString());
      return {
        studentId: student._id,
        name: student.name,
        rollNumber: student.rollNumber,
        status: record ? record.status : "Absent"
      };
    });

    const presentCount = attendance.filter((item) => item.status === "Present").length;
    const percentage = students.length ? Math.round((presentCount / students.length) * 100) : 0;

    res.json({ date, attendance, percentage });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch attendance", error: error.message });
  }
});

module.exports = router;
