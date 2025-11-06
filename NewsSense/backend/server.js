// server.js

import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Load API keys from .env
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

// Route: Summarize News for a Given Topic
app.get("/news", async (req, res) => {
  try {
    const topic = req.query.topic;

    if (!topic) {
      return res.status(400).json({ error: "Please provide a topic" });
    }

    // Step 1: Fetch top 5 news from NewsAPI
    const newsResponse = await axios.get(
      `https://newsapi.org/v2/everything?q=${encodeURIComponent(topic)}&pageSize=10&language=en&apiKey=${NEWS_API_KEY}`
    );

    const articles = newsResponse.data.articles || [];

    if (articles.length === 0) {
      return res.status(404).json({ error: "No news found for this topic" });
    }

    // Step 2: Summarize each article using Gemini
    const summarizedArticles = [];

    for (const article of articles) {
      const content = article.content || article.description || "No content available";

      // Prompt for summarization
      const prompt = `Summarize this news article in 3 concise sentences:\n\n${content}`;

      try {
        const result = await model.generateContent(prompt);
        const summary = result.response.text();

        summarizedArticles.push({
          title: article.title,
          url: article.url,
          summary: summary,
          source: article.source.name,
        });
      } catch (err) {
        // fallback summary if Gemini fails
        summarizedArticles.push({
          title: article.title,
          url: article.url,
          summary: article.description || "Summary not available",
          source: article.source.name,
        });
      }
    }

    // Step 3: Send summarized articles to frontend
    res.json({ topic, summarizedArticles });

  } catch (error) {
    console.error("❌ Server Error:", error.message);
    res.status(500).json({ error: "Something went wrong. Check server logs." });
  }
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
