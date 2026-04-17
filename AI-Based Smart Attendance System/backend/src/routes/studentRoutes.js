const express = require("express");
const axios = require("axios");
const FormData = require("form-data");
const multer = require("multer");
const Student = require("../models/Student");
const auth = require("../middleware/auth");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post("/", auth, upload.array("images", 3), async (req, res) => {
  try {
    const { name, rollNumber } = req.body;

    if (!name || !rollNumber) {
      return res.status(400).json({ message: "Name and roll number are required" });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "Upload at least one face image" });
    }

    const form = new FormData();
    req.files.forEach((file) => {
      form.append("images", file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype
      });
    });

    const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/faces/encode`, form, {
      headers: form.getHeaders()
    });

    const faceEncodings = aiResponse.data.encodings || [];
    if (faceEncodings.length === 0) {
      return res.status(400).json({ message: "No clear face found in the uploaded images" });
    }

    const student = await Student.create({ name, rollNumber, faceEncodings });
    res.status(201).json(student);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Roll number already exists" });
    }

    res.status(500).json({
      message: "Could not add student",
      error: error.response?.data?.detail || error.message
    });
  }
});

router.get("/", auth, async (req, res) => {
  try {
    const students = await Student.find().sort({ rollNumber: 1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch students", error: error.message });
  }
});

module.exports = router;

