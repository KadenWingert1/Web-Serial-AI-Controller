import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.static("public"));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.post("/api/chat", async (req, res) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: req.body.message,
    });

    res.json({
      reply: response.text,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      reply: "AI request failed.",
    });
  }
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
