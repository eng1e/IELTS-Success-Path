import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { textToSpeech } from "@workspace/integrations-openai-ai-server/audio";

const router = Router();

router.post("/ai/tts", async (req, res) => {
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

router.post("/ai/assess-writing", async (req, res) => {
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

router.post("/ai/speaking-feedback", async (req, res) => {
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

router.post("/ai/speaking-exam", async (req, res) => {
  try {
    const { question, transcript, part, cefrLevel, topic } = req.body as {
      question: string;
      transcript: string;
      part: 1 | 2 | 3;
      cefrLevel: string;
      topic: string;
    };

    if (!transcript || transcript.trim().split(/\s+/).length < 5) {
      res.status(400).json({ error: "Response is too short to evaluate" });
      return;
    }

    const partDescription =
      part === 1
        ? "IELTS Speaking Part 1 (personal questions, short conversational answers)"
        : part === 2
        ? "IELTS Speaking Part 2 (2-minute individual long turn, cue card topic)"
        : "IELTS Speaking Part 3 (abstract discussion, extended analytical responses)";

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 1500,
      messages: [
        {
          role: "system",
          content: `You are a senior IELTS Speaking examiner with 20 years of experience. You evaluate ${partDescription} responses with precision and provide structured, actionable feedback. Always return valid JSON only — no markdown, no extra text.`,
        },
        {
          role: "user",
          content: `Evaluate this IELTS Speaking response and return a JSON object only.

Context:
- CEFR Target Level: ${cefrLevel}
- Part: ${part} (${partDescription})
- Topic: ${topic}
- Question: "${question}"

Candidate's spoken response:
"${transcript}"

Return this exact JSON structure (numbers only for scores, no ranges):
{
  "band_score": <number 1.0-9.0 in 0.5 increments>,
  "current_level": "<A1|A2|B1|B2|C1|C2>",
  "fluency_feedback": "<2-3 sentences on fluency and coherence>",
  "vocabulary_feedback": "<2-3 sentences on vocabulary range and accuracy>",
  "grammar_feedback": "<2-3 sentences on grammatical range and accuracy>",
  "pronunciation_feedback": "<1-2 sentences on pronunciation based on text patterns>",
  "overall_comment": "<2-3 encouraging sentences summarizing performance>",
  "vocabulary_booster": [
    {
      "weak_sentence": "<exact phrase or sentence from candidate's response that uses basic/weak vocabulary (A1/A2 level)>",
      "level": "<A1 or A2>",
      "alternatives": [
        {
          "text": "<stronger version at B2 level>",
          "level": "B2",
          "explanation": "<brief explanation of the upgrade>"
        },
        {
          "text": "<even stronger version at C1 level>",
          "level": "C1",
          "explanation": "<brief explanation>"
        },
        {
          "text": "<most sophisticated version at C2 level>",
          "level": "C2",
          "explanation": "<brief explanation>"
        }
      ]
    }
  ]
}

The vocabulary_booster array must contain 2-3 entries of weak phrases from the actual candidate response. If the response is already high level, include the weakest phrases you can find and note the improvement. Focus on common weak patterns like "I like", "I think", "very good", "a lot of", "I went", etc.`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let feedback: object;
    try {
      feedback = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      feedback = match ? JSON.parse(match[0]) : { error: "Parse failed", raw };
    }

    res.json(feedback);
  } catch (err) {
    console.error("Speaking exam error:", err);
    res.status(500).json({ error: "Speaking exam evaluation failed" });
  }
});

router.post("/ai/writing-analysis", async (req, res) => {
  try {
    const { taskType, prompt, essay } = req.body as {
      taskType: "task1" | "task2";
      prompt: string;
      essay: string;
    };

    if (!essay || essay.trim().split(/\s+/).length < 50) {
      res.status(400).json({ error: "Essay must be at least 50 words" });
      return;
    }

    const wordCount = essay.trim().split(/\s+/).length;
    const taskDesc = taskType === "task1"
      ? "IELTS Academic Writing Task 1 (describing a chart, graph, table, or process; minimum 150 words)"
      : "IELTS Academic Writing Task 2 (argumentative or discursive essay; minimum 250 words)";

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2000,
      messages: [
        {
          role: "system",
          content: `You are a senior IELTS writing examiner with 20 years of experience. Evaluate ${taskDesc} responses with precision. Always return ONLY valid JSON — no markdown, no extra text, no code blocks.`,
        },
        {
          role: "user",
          content: `Analyze this IELTS writing response and return a JSON object only.

Task Type: ${taskDesc}
Task Prompt: ${prompt || "General writing task"}
Word Count: ${wordCount}

Student Essay:
"${essay}"

Return EXACTLY this JSON structure:
{
  "band_score": <number 4.0-9.0 in 0.5 increments>,
  "task_achievement": <number 4.0-9.0>,
  "coherence_cohesion": <number 4.0-9.0>,
  "lexical_resource": <number 4.0-9.0>,
  "grammatical_range": <number 4.0-9.0>,
  "word_count": ${wordCount},
  "strengths": ["<specific strength 1>", "<specific strength 2>", "<specific strength 3>"],
  "grammar_errors": [
    {"original": "<exact phrase from essay with error>", "correction": "<corrected version>", "explanation": "<why it's wrong and how to fix>"},
    {"original": "<exact phrase>", "correction": "<corrected>", "explanation": "<explanation>"},
    {"original": "<exact phrase>", "correction": "<corrected>", "explanation": "<explanation>"}
  ],
  "weak_structures": [
    {"original": "<basic/weak sentence or phrase from essay>", "improved": "<sophisticated academic version>", "explanation": "<what makes the improved version better>"},
    {"original": "<basic phrase>", "improved": "<better version>", "explanation": "<explanation>"}
  ],
  "repetition": [
    {"word": "<overused word from essay>", "count": <number of times used>, "alternatives": ["<synonym1>", "<synonym2>", "<synonym3>"]},
    {"word": "<another overused word>", "count": <number>, "alternatives": ["<alt1>", "<alt2>"]}
  ],
  "improvement_suggestions": [
    "<actionable suggestion 1>",
    "<actionable suggestion 2>",
    "<actionable suggestion 3>"
  ],
  "model_sentence": "<a Band 8+ quality example sentence demonstrating sophisticated vocabulary and grammar relevant to the topic>"
}

Important rules:
- grammar_errors: pick EXACT phrases from the essay, provide the corrected version
- weak_structures: find the weakest/most basic sentences, show a dramatically improved academic version
- repetition: find words used 3+ times (exclude articles/prepositions), suggest rich alternatives
- All scores must follow official IELTS band descriptors`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let result: object;
    try {
      result = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      result = match ? JSON.parse(match[0]) : { error: "Parse failed", band_score: 5.5 };
    }

    res.json(result);
  } catch (err) {
    console.error("Writing analysis error:", err);
    res.status(500).json({ error: "Writing analysis failed" });
  }
});

router.post("/ai/placement-test", async (req, res) => {
  try {
    const { answers } = req.body as {
      answers: Array<{ question: string; answer: string; questionLevel: string }>;
    };

    if (!answers || answers.length === 0) {
      res.status(400).json({ error: "No answers provided" });
      return;
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 400,
      messages: [
        {
          role: "system",
          content: "You are an IELTS level placement assessor. Analyze written answers and determine the CEFR level accurately. Return only valid JSON.",
        },
        {
          role: "user",
          content: `Assess these placement test answers and return JSON only:

${answers.map((a, i) => `Q${i + 1} [Expected ${a.questionLevel}]: "${a.question}"\nAnswer: "${a.answer}"`).join("\n\n")}

Return: { "cefr_level": "<A1|A2|B1|B2|C1|C2>", "band_score": <4.0-9.0>, "explanation": "<2 sentences>" }`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let result: object;
    try {
      result = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      result = match ? JSON.parse(match[0]) : { cefr_level: "B1", band_score: 5.0 };
    }

    res.json(result);
  } catch (err) {
    console.error("Placement test error:", err);
    res.status(500).json({ error: "Placement test failed" });
  }
});

export default router;
