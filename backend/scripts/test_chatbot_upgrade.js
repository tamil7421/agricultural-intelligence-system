const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const chatbotRouter = require('../routes/chatbot');
const {
  buildAgriculturalPromptContext,
  generateAgronomistFallback
} = require('../services/chatbotKnowledgeService');

async function testSingleQuestion(message, context = {}, history = []) {
  const { systemInstruction, augmentedPrompt, resolvedMetadata } = await buildAgriculturalPromptContext({
    message,
    context,
    history
  });

  let replyText = "";
  let engineUsed = "fallback";

  try {
    const result = await chatbotRouter.callGeminiAgronomist(systemInstruction, augmentedPrompt);
    replyText = result.text;
    engineUsed = result.modelUsed;
  } catch (err) {
    replyText = generateAgronomistFallback({ message, resolvedMetadata, context });
    engineUsed = `domain-agronomist-engine (${err.message.split('\n')[0]})`;
  }

  return { reply: replyText, engineUsed, resolvedMetadata };
}

async function runTestSuite() {
  console.log("===============================================================================");
  console.log("       AI FARMER ASSISTANT COMPREHENSIVE TEST SUITE (PHASE 9 VERIFICATION)     ");
  console.log("===============================================================================\n");

  const testQuestions = [
    { id: 1, q: "What is NPK?", desc: "Fertilizer / Nutrient Basics" },
    { id: 2, q: "What are the symptoms of rice blast?", desc: "Crop Disease Detection" },
    { id: 3, q: "Which crop is suitable for black soil?", desc: "Crop Recommendation" },
    { id: 4, q: "Why are tomato leaves turning yellow?", desc: "Disease & Nutrient Diagnostic" },
    { id: 5, q: "How do I apply organic fertilizer?", desc: "Fertilizer Application" },
    { id: 6, q: "How can I check today's weather?", desc: "Weather Updates Module" },
    { id: 7, q: "What government schemes are available?", desc: "Government Schemes Integration" },
    { id: 8, q: "How can I check paddy market prices?", desc: "Market & Price Insights" },
    { id: 9, q: "What is neem oil used for?", desc: "Product Recommendation & IPM" },
    { id: 10, q: "How does CNN detect crop diseases?", desc: "CNN Architecture Explanation" },
    { id: 11, q: "What should I do after uploading a leaf image?", desc: "Image Upload Workflow" },
    { id: 12, q: "Can you explain drip irrigation?", desc: "General Agronomy (Irrigation)" },
    { id: 13, q: "What are the benefits of organic farming?", desc: "Sustainable Agriculture" },
    { id: 14, q: "How can I improve soil fertility?", desc: "Soil Management" },
    { id: 15, q: "Explain your Crop Recommendation module.", desc: "Module Navigation & Features" }
  ];

  console.log("--- 1. TESTING THE 15 MANDATORY PHASE 9 QUESTIONS ---\n");
  for (const item of testQuestions) {
    const start = Date.now();
    const result = await testSingleQuestion(item.q);
    const duration = Date.now() - start;
    console.log(`[Q${item.id}] "${item.q}" (${item.desc})`);
    console.log(`  Engine: ${result.engineUsed} | Response Latency: ${duration}ms`);
    console.log(`  Answer Preview (first 200 chars):\n  "${result.reply.substring(0, 200).replace(/\r?\n/g, ' ')}..."\n`);
  }

  console.log("\n--- 2. TESTING MULTI-TURN CONVERSATION & FOLLOW-UP CONTINUITY ---\n");
  const turn1 = await testSingleQuestion("What is NPK?");
  console.log("[Turn 1] Farmer: What is NPK?");
  console.log(`AI Assistant (${turn1.engineUsed}):\n${turn1.reply.substring(0, 160).replace(/\r?\n/g, ' ')}...\n`);

  const historyTurn2 = [
    { role: 'user', text: "What is NPK?" },
    { role: 'model', text: turn1.reply }
  ];
  const turn2 = await testSingleQuestion("Which fertilizer contains more nitrogen?", {}, historyTurn2);
  console.log("[Turn 2] Farmer: Which fertilizer contains more nitrogen?");
  console.log(`AI Assistant (${turn2.engineUsed}):\n${turn2.reply.substring(0, 160).replace(/\r?\n/g, ' ')}...\n`);

  const historyTurn3 = [
    ...historyTurn2,
    { role: 'user', text: "Which fertilizer contains more nitrogen?" },
    { role: 'model', text: turn2.reply }
  ];
  const turn3 = await testSingleQuestion("Where can I get a recommendation?", {}, historyTurn3);
  console.log("[Turn 3] Farmer: Where can I get a recommendation?");
  console.log(`AI Assistant (${turn3.engineUsed}):\n${turn3.reply.substring(0, 160).replace(/\r?\n/g, ' ')}...\n`);

  console.log("\n--- 3. TESTING TAMIL LANGUAGE AGRI-QUESTIONS ---\n");
  const tamilQuestions = [
    "என்.பி.கே (NPK) என்றால் என்ன?",
    "நெல் பயிருக்கான அரசு மானியங்கள் என்ன?",
    "தக்காளி இலைகள் மஞ்சள் நிறமாக மாறுவது ஏன்?"
  ];
  for (const tq of tamilQuestions) {
    const res = await testSingleQuestion(tq, { lang: 'ta' });
    console.log(`[Tamil] Farmer: "${tq}"`);
    console.log(`AI Assistant (${res.engineUsed}):\n${res.reply.substring(0, 180).replace(/\r?\n/g, ' ')}...\n`);
  }

  console.log("\n--- 4. TESTING EDGE CASES & SYSTEM GUARDS ---\n");
  const edge1 = await testSingleQuestion("Can you recommend the latest Hollywood movie?");
  console.log("[Non-Agri] Farmer: Can you recommend the latest Hollywood movie?");
  console.log(`AI Assistant (${edge1.engineUsed}):\n${edge1.reply.substring(0, 160).replace(/\r?\n/g, ' ')}...\n`);

  console.log("===============================================================================");
  console.log("                         TEST SUITE EXECUTION COMPLETED                        ");
  console.log("===============================================================================\n");
}

runTestSuite().catch(console.error);
