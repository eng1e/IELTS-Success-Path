import { useState, useRef, useEffect } from "react";
import {
  Mic,
  MicOff,
  RefreshCw,
  Sparkles,
  Loader2,
  AlertCircle,
  ChevronRight,
  Clock,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { speakingQuestions } from "@/data/speaking-questions";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

function StreamingFeedback({ content, done, error }: {
  content: string; done: boolean; error: string | null;
}) {
  if (!content && !error) return null;
  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          AI Examiner Feedback
          {!done && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="flex items-center gap-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        ) : (
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {content}
            {!done && <span className="inline-block w-0.5 h-4 bg-primary animate-pulse ml-0.5 align-middle" />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function SpeakingTab() {
  const [activePart, setActivePart] = useState<1 | 2 | 3>(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackDone, setFeedbackDone] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [gettingFeedback, setGettingFeedback] = useState(false);
  const [sttSupported, setSttSupported] = useState(true);
  const [timer, setTimer] = useState(0);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const partQuestions = speakingQuestions.filter((q) => q.part === activePart);
  const currentQuestion = partQuestions[questionIndex % partQuestions.length];

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSttSupported(false);
    }
    return () => {
      stopRecording();
    };
  }, []);

  useEffect(() => {
    setQuestionIndex(0);
    setTranscript("");
    setInterimTranscript("");
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);
    stopRecording();
  }, [activePart]);

  const changeQuestion = (index: number) => {
    setQuestionIndex(index);
    setTranscript("");
    setInterimTranscript("");
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);
    stopRecording();
  };

  const nextQuestion = () => {
    changeQuestion((questionIndex + 1) % partQuestions.length);
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    setTimer(0);
    setInterimTranscript("");
  };

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    setTranscript("");
    setInterimTranscript("");
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    let finalText = "";

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript + " ";
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setTranscript(finalText);
      setInterimTranscript(interim);
    };

    recognition.onerror = (event: any) => {
      if (event.error !== "aborted") {
        console.error("Speech recognition error:", event.error);
      }
      stopRecording();
    };

    recognition.onend = () => {
      setTranscript(finalText);
      setInterimTranscript("");
      setRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    recognition.start();
    setRecording(true);
    setTimer(0);

    timerRef.current = setInterval(() => {
      setTimer((t) => t + 1);
    }, 1000);
  };

  const toggleRecording = () => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const getFeedback = async () => {
    const fullTranscript = (transcript + interimTranscript).trim();
    if (!fullTranscript || fullTranscript.length < 10) return;

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setGettingFeedback(true);
    setFeedback("");
    setFeedbackDone(false);
    setFeedbackError(null);

    try {
      const res = await fetch(`${BASE_URL}/api/ai/speaking-feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentQuestion.question,
          transcript: fullTranscript,
          part: activePart,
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
        setFeedbackError("Feedback failed. Please try again.");
      }
    } finally {
      setGettingFeedback(false);
    }
  };

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const fullTranscript = (transcript + (recording ? interimTranscript : "")).trim();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold mb-1">IELTS Speaking Practice</h2>
        <p className="text-sm text-muted-foreground">
          Questions from all three speaking parts. Record your response using your microphone,
          then get instant AI examiner feedback and a band score estimate.
        </p>
      </div>

      <div className="flex gap-2">
        {([1, 2, 3] as const).map((part) => (
          <button
            key={part}
            onClick={() => setActivePart(part)}
            className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-all ${
              activePart === part
                ? "bg-primary text-primary-foreground border-primary"
                : "border-muted-foreground/30 hover:border-primary text-muted-foreground"
            }`}
          >
            Part {part}
            <span className="block text-xs opacity-75 font-normal">
              {part === 1 ? "Personal" : part === 2 ? "Long Turn" : "Discussion"}
            </span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {partQuestions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => changeQuestion(i)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              i === questionIndex % partQuestions.length
                ? "bg-primary/10 text-primary border-primary font-medium"
                : "border-muted-foreground/30 text-muted-foreground hover:border-primary"
            }`}
          >
            {q.topic}
          </button>
        ))}
      </div>

      {currentQuestion && (
        <Card>
          <CardContent className="pt-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-primary">Part {activePart}</span>
                  <span>·</span>
                  <span>{currentQuestion.topic}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {currentQuestion.timeGuide}
                  </span>
                </div>
                <p className="font-medium text-base leading-relaxed">{currentQuestion.question}</p>

                {currentQuestion.cueCard && (
                  <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs font-semibold text-amber-700 mb-1">
                      {currentQuestion.cueCard.prompt}
                    </p>
                    <ul className="space-y-0.5">
                      {currentQuestion.cueCard.points.map((pt, i) => (
                        <li key={i} className="text-xs text-amber-700 flex items-start gap-1.5">
                          <ChevronRight className="h-3 w-3 shrink-0 mt-0.5" />
                          {pt}
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-amber-600 mt-2 font-medium">
                      You have 1 minute to prepare, then speak for 1-2 minutes.
                    </p>
                  </div>
                )}

                {currentQuestion.followUps && (
                  <div className="mt-3 space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground">Possible follow-up questions:</p>
                    {currentQuestion.followUps.map((fu, i) => (
                      <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                        <MessageSquare className="h-3 w-3 shrink-0 mt-0.5 text-primary/50" />
                        {fu}
                      </p>
                    ))}
                  </div>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={nextQuestion} className="shrink-0 gap-1">
                <RefreshCw className="h-3.5 w-3.5" />
                New
              </Button>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">Examiner Tips:</p>
              <ul className="space-y-0.5">
                {currentQuestion.tips.map((tip, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="text-primary/60 mt-0.5">•</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {!sttSupported ? (
        <div className="p-4 border rounded-lg bg-amber-50 text-sm text-amber-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Speech recognition is not supported in this browser. Please use Google Chrome for the recording feature.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Button
              onClick={toggleRecording}
              variant={recording ? "destructive" : "default"}
              className="gap-2 min-w-36"
            >
              {recording ? (
                <>
                  <MicOff className="h-4 w-4" />
                  Stop ({fmt(timer)})
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  {transcript ? "Record Again" : "Start Recording"}
                </>
              )}
            </Button>
            {recording && (
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs text-red-600 font-medium">Recording...</span>
              </div>
            )}
          </div>

          {(fullTranscript || recording) && (
            <div className="border rounded-lg p-4 bg-muted/20 min-h-20">
              <p className="text-xs font-semibold text-muted-foreground mb-2">Your Response:</p>
              <p className="text-sm leading-relaxed">
                {transcript}
                {interimTranscript && (
                  <span className="text-muted-foreground/60 italic">{interimTranscript}</span>
                )}
                {!transcript && !interimTranscript && (
                  <span className="text-muted-foreground/50 italic">Listening...</span>
                )}
              </p>
            </div>
          )}

          {fullTranscript && !recording && (
            <Button
              onClick={getFeedback}
              disabled={gettingFeedback}
              className="gap-2"
            >
              {gettingFeedback ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Getting Feedback...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Get Examiner Feedback
                </>
              )}
            </Button>
          )}

          <StreamingFeedback
            content={feedback}
            done={feedbackDone}
            error={feedbackError}
          />
        </div>
      )}
    </div>
  );
}
