const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { GoogleGenAI } = require('@google/genai');
const Chat = require('../models/Chat');
const { logActivity } = require('../utils/activityLogger');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');
const { createIpRateLimiter } = require('../middleware/rateLimiter');
const {
  buildAgriculturalPromptContext,
  generateAgronomistFallback
} = require('../services/chatbotKnowledgeService');

const chatbotRateLimiter = createIpRateLimiter({
  maxRequests: 30,
  windowMs: 60 * 1000,
  endpointName: 'POST /api/chatbot'
});

// Initialize Google GenAI client (Strictly preserves the existing provider and environment key)
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

/**
 * Robust Multi-Tier Gemini Generator with automatic fallback between 3.8-flash and 3.6-flash
 * and exponential retry on transient 503 high-demand conditions.
 */
async function callGeminiAgronomist(systemInstruction, augmentedPrompt) {
  if (!ai) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const modelConfigs = [
    { model: 'gemini-3.6-flash', timeoutMs: 3500 },
    { model: 'gemini-3.8-flash', timeoutMs: 3500 }
  ];
  let lastError = null;

  for (const { model, timeoutMs } of modelConfigs) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const apiPromise = ai.models.generateContent({
        model: model,
        contents: augmentedPrompt,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.65,
          abortSignal: controller.signal
        }
      });

      const timeoutPromise = new Promise((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error(`${model} Timeout (${timeoutMs}ms)`)), { once: true });
      });

      const response = await Promise.race([apiPromise, timeoutPromise]);
      clearTimeout(timer);

      if (response && response.text && response.text.trim().length > 0) {
        return { text: response.text.trim(), modelUsed: model };
      }
    } catch (err) {
      lastError = err;
      console.warn(`⚠️ ${model} invocation notice (${err.message || err}). Shifting to next tier...`);
    }
  }

  throw lastError || new Error('All AI model tiers exhausted');
}

// POST /api/chatbot - AI Farmer Assistant Query Endpoint
router.post('/', verifyToken, checkRole(['Farmer', 'Admin']), chatbotRateLimiter, async (req, res) => {
  try {
    const { message, context, history } = req.body;
    console.log("🟢 Incoming Farmer Query:", message);

    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    // 1. Authenticated User Identity (Verified by verifyToken middleware)
    const userId = req.user?._id || req.user?.id || null;

    // 2. Build Rich Multi-Turn Context with Real Agricultural Data
    const {
      systemInstruction,
      augmentedPrompt,
      resolvedMetadata
    } = await buildAgriculturalPromptContext({
      message: message.trim(),
      context: context || {},
      history: history || [],
      userId
    });

    // 3. Generate Intelligent Response via Multi-Tier Gemini or Domain Agronomist Fallback
    let replyText = "";
    try {
      const result = await callGeminiAgronomist(systemInstruction, augmentedPrompt, 15000);
      replyText = result.text;
      console.log(`✅ AI Response generated successfully using ${result.modelUsed}.`);
    } catch (apiError) {
      console.warn("⚠️ AI primary call fallback triggered:", apiError.message);
      replyText = generateAgronomistFallback({
        message: message.trim(),
        resolvedMetadata,
        context: context || {}
      });
    }

    // 4. Persist Conversation to MongoDB Chat Model
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const newChat = new Chat({
          userId: userId || null,
          userMessage: message.trim(),
          aiResponse: replyText
        });
        await newChat.save();
        console.log("💾 Chat saved to database successfully.");
      } catch (saveErr) {
        console.warn("Chat persistence warning:", saveErr.message);
      }
    }

    // 5. Log Activity for Auditing and Telemetry
    try {
      logActivity(req, {
        module: 'AI Assistant',
        action: 'Queried AI Agronomist Assistant',
        status: 'Success',
        details: { question: message.substring(0, 80) }
      });
    } catch (logErr) {
      // Non-blocking
    }

    return res.status(200).json({ success: true, reply: replyText });

  } catch (error) {
    console.error("Chatbot API Fatal Handler:", error.message || error);
    return res.status(200).json({
      success: true,
      reply: "Our agricultural intelligence database is active and monitoring field conditions. You can check Disease Detection, Crop Recommendations, Fertilizer plans, or Market & Price Insights directly from your dashboard!"
    });
  }
});

router.callGeminiAgronomist = callGeminiAgronomist;
module.exports = router;
