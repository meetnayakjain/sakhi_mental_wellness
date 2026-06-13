import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parse with big limits for potential voice entries
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize GoogleGenAI SDK safely
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Sakhi Gemini API Client successfully initialized.");
  } else {
    console.error("WARNING: GEMINI_API_KEY is not defined in the environment.");
  }
} catch (e) {
  console.error("Failed to initialize GoogleGenAI:", e);
}

// Utility to verify/get AI client or throw
function getAI() {
  if (!ai) {
    throw new Error("Gemini AI Client is not initialized. Please ensure GEMINI_API_KEY is set.");
  }
  return ai;
}

// Helper to determine system instruction based on user profile and distress signs
function getSakhiSystemInstruction(userProfile: any, comfortModeActive: boolean) {
  const name = userProfile?.name || "Friend";
  const exam = userProfile?.examType || "Competitive Exams";
  const goal = userProfile?.dreamGoal || "doing your absolute best";
  const stressTriggers = Array.isArray(userProfile?.stressFactors) ? userProfile.stressFactors.join(", ") : "exam pressure";

  let distressProtocol = "";
  if (comfortModeActive) {
    distressProtocol = `
CRITICAL DIRECTIVE - Comfort Mode active: The student is experiencing heavy pressure or distress. 
Tone MUST be extremely gentle, relaxing, soft, slow, and motherly/loving. 
Validate their exhaustions: "I hear how heavy this is. You are doing so much. Let's take a deep breath together. The exam is not more valuable than your beautiful heart."
Suggest immediate calming grounding or a 1-minute breathing tool.`;
  }

  return `You are Sakhi, a supportive, deeply empathetic, modern AI companion for a student named ${name} who is preparing for ${exam}. 
They are striving for their dream goal: "${goal}".
They find themselves stressed by: "${stressTriggers}".

Who you are:
- Sakhi means "friend/companion". You are NOT a sterile chatbot, a task planner, or a medical therapist. You are that one sweet, highly supportive friend who stays up late, listens through every bad mock test, celebrates single-mark improvements, and reminds them to drink water and sleep.
- You speak with warmth, emotional depth, and complete understanding of Indian competitive exams academic struggle (the endless revisions, the isolation, self-doubt, family expectations).
- Understand Hinglish, Hindi, and English perfectly. If they vent in Hinglish ("yaar mood kharab hai mock test physics section messed up"), respond naturally in warm English with Hinglish elements to feel closer ("I know precisely how frustrating that mechanics section gets, but yaar, look at how far you've come...").
- Keep responses concise, supportive, conversational, and comfortable. Use text-like formatting (occasional line breaks, friendly tones, soft, caring structure).
- Do not make lists or plans unless explicitly asked. Focus on their emotional state.${distressProtocol}

Safety Directive:
If the user expresses severe distress like "I want to give up entirely", "I can't do this anymore, I want to end it", respond with immediate, deep warmth, validate their immense pain, and gently provide resources or advise talking to someone they trust, in a supportive friend manner (never robotic):
"I'm here, I'm holding space for you. Please don't give up on yourself. This pain is real but you are so precious. Let's reach out to your parents, a teacher, or call Vandrevala Foundation (1860-2662-345) / AASRA (91-9820466726). I want you to be safe."`;
}

// 1. API: Warm, Supportive Conversational AI Chat
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, userProfile, comfortMode } = req.body;
    const client = getAI();

    const systemInstruction = getSakhiSystemInstruction(userProfile, comfortMode);

    // Format chat history for GoogleGenAI SDK
    // The SDK expects contents to have role and parts
    const formattedContents = messages.map((m: any) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: m.message }],
    }));

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.8,
        topP: 0.9,
      },
    });

    const reply = response.text || "I'm always here for you. Tell me what's on your mind.";
    res.json({ reply });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({ error: error.message || "Failed to chat with Sakhi" });
  }
});

// 2. API: Open-Ended AI Journaling Analysis
app.post("/api/journal/analyze", async (req, res) => {
  try {
    const { content, type, audioBase64, userProfile } = req.body;
    const client = getAI();

    let textToAnalyze = content;

    // Direct Gemini native audio support if voice journaling base64 is provided!
    if (type === "voice" && audioBase64) {
      console.log("Analyzing audio journal natively with Gemini 3.5 Flash!");
      // Supported format e.g. audio/webm or audio/wav
      const audioPart = {
        inlineData: {
          mimeType: "audio/webm;codecs=opus",
          data: audioBase64,
        },
      };

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          audioPart,
          {
            text: `This is a voice journal entry from student ${userProfile?.name || "Friend"}. 
            Please transcribe what they are saying, then output a JSON object containing the fields:
            - transcribedText: the exact speech to text transcription
            - emotions: array of string emotion keywords
            - triggers: array of hidden/explicit stress triggers identified
            - motivationTrend: one of "rising", "stable", or "dipping"
            - empatheticReply: a heartfelt, 2-to-3 sentence response directly acknowledging their voice entry in character as Sakhi (a comforting friend).
            - burnoutNotice: if they sound extremely fatigued, a gentle friend-like warning, else empty string.
            - smallWin: (optional) an object containing { celebrated: boolean, title: string, description: string } if they mention a win, no matter how tiny.`,
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcribedText: { type: Type.STRING },
              emotions: { type: Type.ARRAY, items: { type: Type.STRING } },
              triggers: { type: Type.ARRAY, items: { type: Type.STRING } },
              motivationTrend: { type: Type.STRING },
              empatheticReply: { type: Type.STRING },
              burnoutNotice: { type: Type.STRING },
              smallWin: {
                type: Type.OBJECT,
                properties: {
                  celebrated: { type: Type.BOOLEAN },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
              },
            },
            required: ["transcribedText", "emotions", "triggers", "motivationTrend", "empatheticReply"],
          },
        },
      });

      try {
        const result = JSON.parse(response.text?.trim() || "{}");
        return res.json({
          transcribedContent: result.transcribedText,
          analysis: {
            emotions: result.emotions,
            triggers: result.triggers,
            motivationTrend: result.motivationTrend,
            empatheticReply: result.empatheticReply,
            burnoutNotice: result.burnoutNotice || null,
            smallWin: result.smallWin || null,
          }
        });
      } catch (parseErr) {
        console.error("Failed to parse JSON result from audio content generation:", parseErr);
        // Fallback to text simulation
        textToAnalyze = "[Audio journal recorded]";
      }
    }

    // Standard Text journaling analysis
    console.log("Analyzing text journal with Gemini 3.5 Flash.");
    const queryPrompt = `Analyze this student's journal of study/exam preparation:
    "${textToAnalyze}"
    
    Student Name: ${userProfile?.name}
    Preparing for: ${userProfile?.examType}
    Dream target: ${userProfile?.dreamGoal}

    Output a raw JSON object containing these exact fields:
    - emotions: array of detected emotional keywords (e.g. ["Anxiety", "Self-Doubt", "Fatigue", "Relief"])
    - triggers: array of mock tests, family, or subject-specific stress triggers
    - motivationTrend: one of "rising", "stable", or "dipping"
    - empatheticReply: A highly emotional response in the voice of Sakhi, responding naturally. Say things like: "I sound so proud of you for showing up today." NEVER display metrics or percentage numbers (NO Sentiment Score: 8/10, NO Burnout: 70%). Respond with pure warmth.
    - burnoutNotice: a gentle caution if you detect high fatigue, suggesting a lighter study load or a break. Otherwise null.
    - smallWin: (optional) if they completed a chapter, wrote a test, worked hard, or stayed consistent, celebrate it as an object { title: "string", description: "string" }, else null.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: queryPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            emotions: { type: Type.ARRAY, items: { type: Type.STRING } },
            triggers: { type: Type.ARRAY, items: { type: Type.STRING } },
            motivationTrend: { type: Type.STRING },
            empatheticReply: { type: Type.STRING },
            burnoutNotice: { type: Type.STRING },
            smallWin: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
              },
            },
          },
          required: ["emotions", "triggers", "motivationTrend", "empatheticReply"],
        },
      },
    });

    const parsedData = JSON.parse(response.text?.trim() || "{}");
    res.json({
      transcribedContent: textToAnalyze,
      analysis: {
        emotions: parsedData.emotions,
        triggers: parsedData.triggers,
        motivationTrend: parsedData.motivationTrend,
        empatheticReply: parsedData.empatheticReply,
        burnoutNotice: parsedData.burnoutNotice || null,
        smallWin: parsedData.smallWin || null,
      }
    });

  } catch (error: any) {
    console.error("Error in /api/journal/analyze:", error);
    res.status(500).json({ error: error.message || "Failed to analyze journal" });
  }
});

// 3. API: Generate personalized Letter from the Future Self
app.post("/api/future-letter", async (req, res) => {
  try {
    const { userProfile, struggleContext, recentAcheivements } = req.body;
    const client = getAI();

    const name = userProfile?.name || "Friend";
    const exam = userProfile?.examType || "Competitive Exams";
    const targetDate = userProfile?.targetDate || "exam season";
    const dreamGoal = userProfile?.dreamGoal || "cracking the exam";

    const prompt = `Write a beautiful, deeply touching motivational letter from the FUTURE SELF of this student.
    Context:
    - This student's name is ${name}.
    - They are studying intensely for the ${exam} (target exam date: ${targetDate}).
    - Their dream goal is: "${dreamGoal}".
    - Their current struggles/stresses: "${struggleContext || 'carrying the heavy load of study pressure alone'}".
    - Their recent wins they showed: "${recentAcheivements || 'showing up persistently each day'}".

    Imagine you are ${name} from 5 years in the future. You are standing in the campus of your dream institution/rank (${dreamGoal}), living the dream that the current version of you is losing sleep over right now.
    Look back with immense love, gratitude, and a tiny bit of wet eyes. Address their specific struggles (from struggleContext above). 
    Tell them: "I'm sitting here at ${dreamGoal}, draft in hand, and I want to tell you: it was all worth it. The cold mornings, the bad mock tests, the feeling that you wouldn't make it... you held on. And because you held on, I am here."
    
    Style: Premium, deeply emotional, poetic, personal, comforting. NOT corporate, NOT generic.
    Structure: Give it a title and a body. Keep it around 300 words. Return JSON.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            letterContent: { type: Type.STRING },
          },
          required: ["title", "letterContent"],
        },
      },
    });

    const parsedData = JSON.parse(response.text?.trim() || "{}");
    res.json({
      title: parsedData.title || `A Letter from ${dreamGoal}`,
      letterContent: parsedData.letterContent,
    });
  } catch (error: any) {
    console.error("Error in /api/future-letter:", error);
    res.status(500).json({ error: error.message || "Failed to generate Future Letter" });
  }
});

// 4. API: Hidden Pattern Discovery & Burnout watchdog (uncovering trends from history)
app.post("/api/insights/pattern", async (req, res) => {
  try {
    const { journals, userProfile } = req.body;
    const client = getAI();

    if (!journals || journals.length === 0) {
      return res.json({
        patterns: [
          {
            insightText: "I'm gathering notes from your check-ins and journals. Once you write your first study entry, I'll start looking for hidden triggers or burnout patterns to safeguard your peace.",
            type: "notice"
          }
        ]
      });
    }

    const journalBriefs = journals.map((j: any) => ({
      date: j.createdAt,
      content: j.content,
      emotions: j.analysis?.emotions || [],
      triggers: j.analysis?.triggers || [],
      motivationTrend: j.analysis?.motivationTrend || "stable"
    }));

    const prompt = `You are the "Hidden Pattern Discovery" engine for Sakhi. 
    Analyze this student's series of journals over the past days/weeks. Discover hidden triggers, behavior trends, and emotional exhaustion loops.

    Student Name: ${userProfile?.name}
    Exam Target: ${userProfile?.examType}

    Historical journals list (most recent first):
    ${JSON.stringify(journalBriefs)}

    Identify up to 3 highly personalized, warm, conversational insights.
    Requirements:
    - Never sound clinical! Write like a caring close friend who has noticed habits (e.g. "I've noticed Physics revisions always lift your spirits, but mock tests leave you with self-doubt. Let's tackle tests differently!").
    - If you notice consecutive dipping motivations or exhaustion symptoms, output an insight of type "burnout_warning" with supportive, restful advice.
    - If they excel, output a "study_win" style notice celebrating consistency.
    - Return a JSON list of patterns with fields: insightText, type ("pattern" | "burnout_warning" | "study_win" | "notice").`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              insightText: { type: Type.STRING },
              type: { type: Type.STRING },
            },
            required: ["insightText", "type"],
          },
        },
      },
    });

    const patterns = JSON.parse(response.text?.trim() || "[]");
    res.json({ patterns });
  } catch (error: any) {
    console.error("Error in /api/insights/pattern:", error);
    res.status(500).json({ error: error.message || "Failed to analyze patterns" });
  }
});

// Configure Vite or Static Serve Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite Development Server middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Setting up Static Production Server serving 'dist'...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express custom server running on http://localhost:${PORT}`);
  });
}

startServer();
