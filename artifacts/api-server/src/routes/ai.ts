import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { textToSpeech } from "@workspace/integrations-openai-ai-server/audio";

const router = Router();

router.post("/api/ai/tts", async (req, res) => {
  try {
    const { text, voice = "nova" } = req.body as {
      text: string;
      voice?: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
    };

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      res.status(400).json({ error: "text is required" });
      return;
    }

    const audioBuffer = await textToSpeech(text.slice(0, 4000), voice, "wav");

    res.set("Content-Type", "audio/wav");
    res.set("Content-Length", String(audioBuffer.length));
    res.set("Cache-Control", "public, max-age=3600");
    res.send(audioBuffer);
  } catch (err) {
    console.error("TTS error:", err);
    res.status(500).json({ error: "TTS generation failed" });
  }
});

router.post("/api/ai/assess-writing", async (req, res) => {
  try {
    const { taskType, prompt, essay } = req.body as {
      taskType: "task1" | "task2";
      prompt: string;
      essay: string;
    };

    if (!essay || essay.trim().length < 50) {
      res.status(400).json({ error: "Essay is too short" });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const taskDescription =
      taskType === "task1"
        ? "IELTS Academic Writing Task 1 (150+ words describing a chart, graph, or process)"
        : "IELTS Academic Writing Task 2 (250+ words argumentative or discursive essay)";

    const wordCount = essay.trim().split(/\s+/).length;

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 1200,
      stream: true,
      messages: [
        {
          role: "system",
          content: `You are an expert IELTS examiner. Assess ${taskDescription} responses using the official IELTS band descriptors. Be constructive, specific, and encouraging. Always provide a numeric band score (4.0–9.0) for each criterion.`,
        },
        {
          role: "user",
          content: `Task Prompt: ${prompt}\n\nStudent Essay (${wordCount} words):\n${essay}\n\nPlease assess this essay and provide:\n1. Overall Band Score (number from 4.0 to 9.0)\n2. Score breakdown:\n   - Task Achievement/Response: X.0\n   - Coherence & Cohesion: X.0\n   - Lexical Resource: X.0\n   - Grammatical Range & Accuracy: X.0\n3. Strengths (2-3 specific points)\n4. Areas for Improvement (2-3 actionable suggestions)\n5. One improved example sentence\n\nStart your response with: "**Overall Band Score: X.X**"`,
        },
      ],
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error("Writing assessment error:", err);
    res.write(`data: ${JSON.stringify({ error: "Assessment failed" })}\n\n`);
    res.end();
  }
});

router.post("/api/ai/speaking-feedback", async (req, res) => {
  try {
    const { question, transcript, part } = req.body as {
      question: string;
      transcript: string;
      part: 1 | 2 | 3;
    };

    if (!transcript || transcript.trim().length < 10) {
      res.status(400).json({ error: "Transcript is too short" });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const partDescription =
      part === 1
        ? "IELTS Speaking Part 1 (personal questions, short answers)"
        : part === 2
        ? "IELTS Speaking Part 2 (2-minute individual long turn from cue card)"
        : "IELTS Speaking Part 3 (abstract two-way discussion)";

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 800,
      stream: true,
      messages: [
        {
          role: "system",
          content: `You are an expert IELTS Speaking examiner. Evaluate ${partDescription} responses. Be encouraging and specific. Always give a numeric band score.`,
        },
        {
          role: "user",
          content: `Question: "${question}"\n\nCandidate's Response (Part ${part}):\n"${transcript}"\n\nPlease provide:\n1. **Estimated Band Score: X.X** (4.0–9.0)\n2. Fluency & Coherence: brief comment\n3. Lexical Resource: brief comment\n4. Grammatical Range & Accuracy: brief comment\n5. Pronunciation: brief comment\n6. One specific tip to improve this response\n\nKeep the feedback concise and actionable (under 200 words).`,
        },
      ],
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error("Speaking feedback error:", err);
    res.write(`data: ${JSON.stringify({ error: "Feedback failed" })}\n\n`);
    res.end();
  }
});

export default router;
