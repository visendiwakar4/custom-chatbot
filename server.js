require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const fetch = (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
const PORT = 3000;
const HF_API_KEY = process.env.HF_API_KEY;

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// Manual Q&A pairs
const manualQA = {
  "hi": "Hello! How are you?",
  "hello": "Hi there! How can I assist?",
  "how are you": "I am an AI chatbot, ready to help you!",
  "what is your name": "I am your friendly chatbot.",
  "bye": "Goodbye! Have a great day!"
};

// Chat endpoint
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    const msgLower = message.toLowerCase();

    // Check manual Q&A first
    if (manualQA[msgLower]) {
      return res.json({ reply: manualQA[msgLower] });
    }

    // AI fallback using Hugging Face
    const modelEndpoint = "https://api-inference.huggingface.co/models/facebook/blenderbot-400M-distill";

    const response = await fetch(modelEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${HF_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inputs: message }),
    });

    const data = await response.json();

    // Check response
    let aiReply = "I'm here to help!";
    if (Array.isArray(data) && data.length > 0) {
      if (data[0].generated_text) {
        aiReply = data[0].generated_text;
      } else if (data[0].generated_text === undefined && data[0].error) {
        aiReply = "⚠️ AI model error: " + data[0].error;
      }
    } else if (data.error) {
      aiReply = "⚠️ AI model error: " + data.error;
    }

    res.json({ reply: aiReply });

  } catch (err) {
    console.error("Hugging Face Error:", err);
    res.status(500).json({ reply: "⚠️ Error connecting to AI model" });
  }
});

// Serve test.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "test.html"));
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
