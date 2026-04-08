import { useState, useRef } from "react";
import { Pen, ChevronDown, Loader2, Sparkles, AlertCircle, Clock, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { writingPrompts } from "@/data/writing-prompts";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

function StreamingFeedback({ content, done, error }: { content: string; done: boolean; error: string | null }) {
  if (!content && !error) return null;

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          AI Band Score Assessment
          {!done && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary ml-1" />}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="flex items-center gap-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        ) : (
          <div className="text-sm leading-relaxed whitespace-pre-wrap prose prose-sm max-w-none">
            {content}
            {!done && <span className="inline-block w-0.5 h-4 bg-primary animate-pulse ml-0.5 align-middle" />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function WritingTab() {
  const [taskType, setTaskType] = useState<"task1" | "task2">("task2");
  const [selectedPromptId, setSelectedPromptId] = useState("");
  const [essay, setEssay] = useState("");
  const [assessing, setAssessing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackDone, setFeedbackDone] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [openSelect, setOpenSelect] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const filteredPrompts = writingPrompts.filter((p) => p.taskType === taskType);
  const selectedPrompt = writingPrompts.find((p) => p.id === selectedPromptId);
  const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;
  const minWords = selectedPrompt?.minWords ?? (taskType === "task1" ? 150 : 250);

  const selectTaskType = (t: "task1" | "task2") => {
    setTaskType(t);
    setSelectedPromptId("");
    setEssay("");
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);
  };

  const selectPrompt = (id: string) => {
    setSelectedPromptId(id);
    setEssay("");
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);
    setOpenSelect(false);
  };

  const assess = async () => {
    if (!selectedPrompt || wordCount < 30) return;
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setAssessing(true);
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);

    try {
      const res = await fetch(`${BASE_URL}/api/ai/assess-writing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskType,
          prompt: selectedPrompt.prompt,
          essay,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error("Request failed");

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) setFeedback((prev) => prev + data.content);
            if (data.done) setFeedbackDone(true);
            if (data.error) setFeedbackError(data.error);
          } catch {}
        }
      }
      setFeedbackDone(true);
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setFeedbackError("Assessment failed. Please try again.");
      }
    } finally {
      setAssessing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold mb-1">IELTS Writing Practice</h2>
        <p className="text-sm text-muted-foreground">
          Choose a task, write your response, then get instant AI band score feedback with
          detailed improvement suggestions.
        </p>
      </div>

      <div className="flex gap-2">
        {(["task1", "task2"] as const).map((t) => (
          <button
            key={t}
            onClick={() => selectTaskType(t)}
            className={`flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${
              taskType === t
                ? "bg-primary text-primary-foreground border-primary"
                : "border-muted-foreground/30 hover:border-primary text-muted-foreground"
            }`}
          >
            <span className="font-semibold">{t === "task1" ? "Task 1" : "Task 2"}</span>
            <span className="ml-2 text-xs opacity-75">
              {t === "task1" ? "Graph / Process (150+ words)" : "Essay (250+ words)"}
            </span>
          </button>
        ))}
      </div>

      <div className="relative">
        <button
          onClick={() => setOpenSelect(!openSelect)}
          className="w-full flex items-center justify-between px-4 py-2.5 border rounded-lg bg-card text-sm hover:bg-muted/50 transition-colors"
        >
          <span className={selectedPrompt ? "font-medium" : "text-muted-foreground"}>
            {selectedPrompt ? selectedPrompt.title : "Select a writing prompt..."}
          </span>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openSelect ? "rotate-180" : ""}`} />
        </button>
        {openSelect && (
          <div className="absolute top-full left-0 right-0 mt-1 border rounded-lg bg-card shadow-lg z-10 overflow-hidden">
            {filteredPrompts.map((p) => (
              <button
                key={p.id}
                onClick={() => selectPrompt(p.id)}
                className={`w-full text-left px-4 py-3 text-sm hover:bg-muted/50 transition-colors border-b last:border-b-0 ${p.id === selectedPromptId ? "bg-primary/10 text-primary" : ""}`}
              >
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{p.topic}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedPrompt && (
        <>
          <Card className="bg-blue-50/50 border-blue-200">
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-3 text-xs text-blue-700">
                <span className="flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" />
                  Min {selectedPrompt.minWords} words
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {selectedPrompt.timeLimit} min recommended
                </span>
                <span className="font-medium">{selectedPrompt.topic}</span>
              </div>
              <p className="text-sm leading-relaxed">{selectedPrompt.prompt}</p>
              <div className="border-t border-blue-200 pt-3">
                <p className="text-xs font-semibold text-blue-700 mb-1.5">Examiner Tips:</p>
                <ul className="space-y-1">
                  {selectedPrompt.tips.map((tip, i) => (
                    <li key={i} className="text-xs text-blue-600 flex items-start gap-1.5">
                      <span className="text-blue-400 mt-0.5">•</span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Your Response</label>
              <span
                className={`text-xs font-medium tabular-nums ${
                  wordCount >= minWords ? "text-green-600" : "text-muted-foreground"
                }`}
              >
                {wordCount} / {minWords}+ words
              </span>
            </div>
            <Textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder={`Write your ${taskType === "task1" ? "Task 1 response" : "essay"} here...`}
              className="min-h-48 resize-y text-sm leading-relaxed font-serif"
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {wordCount < minWords
                  ? `${minWords - wordCount} more words needed`
                  : "Word count requirement met ✓"}
              </p>
              <Button
                onClick={assess}
                disabled={assessing || wordCount < 30}
                className="gap-2"
              >
                {assessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Assessing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Get Band Score
                  </>
                )}
              </Button>
            </div>
          </div>

          <StreamingFeedback
            content={feedback}
            done={feedbackDone}
            error={feedbackError}
          />
        </>
      )}

      {!selectedPrompt && (
        <div className="text-center py-10 text-muted-foreground">
          <Pen className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a prompt above to begin writing practice.</p>
        </div>
      )}
    </div>
  );
}
