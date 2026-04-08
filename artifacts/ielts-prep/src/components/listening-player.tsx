import { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Volume2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface DialogueLine {
  speaker: string | null;
  text: string;
  color: string;
}

const SPEAKER_COLORS: Record<string, string> = {
  Student: "text-blue-400",
  Advisor: "text-emerald-400",
  Presenter: "text-amber-400",
  Narrator: "text-purple-400",
  Speaker: "text-rose-400",
  Interviewer: "text-cyan-400",
  Interviewee: "text-orange-400",
};

function parseTranscript(raw: string): DialogueLine[] {
  const clean = raw.replace(/^\[Audio Transcript\]\s*/i, "").trim();
  const dialogueRegex =
    /(Student|Advisor|Presenter|Narrator|Speaker|Interviewer|Interviewee):\s*['"]([^'"]+)['"]/g;

  const lines: DialogueLine[] = [];
  let match: RegExpExecArray | null;
  let hasDialogue = false;

  while ((match = dialogueRegex.exec(clean)) !== null) {
    hasDialogue = true;
    lines.push({
      speaker: match[1],
      text: match[2],
      color: SPEAKER_COLORS[match[1]] ?? "text-gray-300",
    });
  }
  if (hasDialogue && lines.length > 0) return lines;
  return [{ speaker: null, text: clean, color: "text-gray-200" }];
}

function buildTTSText(lines: DialogueLine[]): string {
  return lines
    .map((l) => (l.speaker ? `${l.speaker} says: ${l.text}` : l.text))
    .join(". ");
}

interface ListeningPlayerProps {
  transcript: string;
  questionIndex: number;
}

export default function ListeningPlayer({ transcript, questionIndex }: ListeningPlayerProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [error, setError] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const lines = parseTranscript(transcript);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setStatus("idle");
    setProgress(0);
    setDuration(0);
    setHasPlayed(false);
    setError(false);
  }, [transcript, questionIndex]);

  const loadAndPlay = async () => {
    setStatus("loading");
    setError(false);
    setProgress(0);

    try {
      const ttsText = buildTTSText(lines);
      const res = await fetch(`${BASE_URL}/api/ai/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: ttsText, voice: "nova" }),
      });

      if (!res.ok) throw new Error("TTS failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onloadedmetadata = () => setDuration(audio.duration);
      audio.ontimeupdate = () => setProgress(audio.currentTime);
      audio.onended = () => {
        setStatus("done");
        setProgress(0);
      };
      audio.onerror = () => {
        setError(true);
        setStatus("idle");
      };

      await audio.play();
      setStatus("playing");
      setHasPlayed(true);
    } catch {
      setError(true);
      setStatus("idle");
    }
  };

  const handlePlay = async () => {
    if (status === "loading") return;
    if (status === "playing") {
      audioRef.current?.pause();
      setStatus("paused");
    } else if (status === "paused") {
      await audioRef.current?.play();
      setStatus("playing");
    } else {
      await loadAndPlay();
    }
  };

  const handleReplay = async () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setProgress(0);
    setDuration(0);
    await loadAndPlay();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    if (audioRef.current) audioRef.current.currentTime = t;
    setProgress(t);
  };

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div className="rounded-xl overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900 shadow-lg border border-slate-700">
      <div className="px-5 pt-4 pb-2 flex items-center gap-2 border-b border-slate-700/60">
        <Volume2 className="h-4 w-4 text-purple-400" />
        <span className="text-xs font-semibold text-purple-300 uppercase tracking-widest">
          IELTS Listening Audio
        </span>
        <span className="ml-auto text-xs text-slate-500">
          {status === "loading"
            ? "Generating audio..."
            : status === "playing"
            ? "Playing..."
            : status === "paused"
            ? "Paused"
            : status === "done"
            ? "Complete"
            : error
            ? "Error — try again"
            : "Press play to begin"}
        </span>
      </div>

      <div className="px-5 py-4 space-y-2 max-h-44 overflow-y-auto">
        {lines.map((line, i) => (
          <div
            key={i}
            className="flex gap-2 opacity-80"
          >
            {line.speaker && (
              <span className={`text-xs font-bold shrink-0 mt-0.5 w-20 ${line.color}`}>
                {line.speaker}:
              </span>
            )}
            <p className="text-sm leading-relaxed text-slate-300">{line.text}</p>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 border-t border-slate-700/60 space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={progress}
            onChange={handleSeek}
            disabled={!duration}
            className="flex-1 h-1.5 accent-purple-400 cursor-pointer disabled:opacity-30"
          />
          <span className="text-xs text-slate-400 tabular-nums shrink-0 w-20 text-right">
            {fmt(progress)}/{fmt(duration)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 h-8 flex-1">
            {Array.from({ length: 14 }).map((_, i) => (
              <div
                key={i}
                className={`w-1 rounded-full ${status === "playing" ? "bg-purple-400" : "bg-slate-600"}`}
                style={{
                  minHeight: "4px",
                  animation:
                    status === "playing"
                      ? `waveBar 0.8s ease-in-out ${(i * 0.06).toFixed(2)}s infinite alternate`
                      : "none",
                  height: "4px",
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasPlayed && (
              <Button
                size="sm"
                variant="ghost"
                className="text-slate-400 hover:text-white h-8 w-8 p-0"
                onClick={handleReplay}
                disabled={status === "loading"}
                title="Replay"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              size="sm"
              className={`h-9 w-9 rounded-full p-0 ${
                status === "playing" ? "bg-purple-500 hover:bg-purple-600" : "bg-purple-600 hover:bg-purple-700"
              }`}
              onClick={handlePlay}
              disabled={status === "loading"}
            >
              {status === "loading" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : status === "playing" ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {!hasPlayed && status !== "loading" && (
        <div className="px-5 pb-3 text-xs text-amber-400/80 flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
          Listen to the audio before answering
        </div>
      )}
      {status === "loading" && (
        <div className="px-5 pb-3 text-xs text-purple-400/80 flex items-center gap-1.5">
          <Loader2 className="h-3 w-3 animate-spin" />
          Generating British English audio with AI...
        </div>
      )}
    </div>
  );
}
