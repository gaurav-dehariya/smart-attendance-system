const express = require("express");
const axios = require("axios");
const FormData = require("form-data");
const multer = require("multer");
const auth = require("../middleware/auth");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.post("/upload", auth, upload.single("document"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Document is required" });
    }

    const form = new FormData();
    form.append("document", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/rag/upload`, form, {
      headers: form.getHeaders(),
      timeout: 120000
    });

    res.json(aiResponse.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      message: "Document upload failed",
      error: error.response?.data?.detail || error.message
    });
  }
});

router.post("/ask", auth, async (req, res) => {
  try {
    const { question, mode } = req.body;

    if (!question) {
      return res.status(400).json({ message: "Question is required" });
    }

    const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/rag/ask`, {
      question,
      mode: mode || "answer"
    });
    res.json(aiResponse.data);
  } catch (error) {
    res.status(500).json({
      message: "Question failed",
      error: error.response?.data?.detail || error.message
    });
  }
});

module.exports = router;
