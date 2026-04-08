import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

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

function buildSpeechText(lines: DialogueLine[]): string {
  return lines
    .map((l) => (l.speaker ? `${l.speaker} says: ${l.text}` : l.text))
    .join(". ");
}

interface ListeningPlayerProps {
  transcript: string;
  questionIndex: number;
}

export default function ListeningPlayer({
  transcript,
  questionIndex,
}: ListeningPlayerProps) {
  const [status, setStatus] = useState<"idle" | "playing" | "paused" | "done">(
    "idle"
  );
  const [currentLine, setCurrentLine] = useState<number>(-1);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [supported, setSupported] = useState(true);
  const [volume, setVolume] = useState(true);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const linesRef = useRef<DialogueLine[]>([]);

  const lines = parseTranscript(transcript);

  useEffect(() => {
    linesRef.current = parseTranscript(transcript);
    setStatus("idle");
    setCurrentLine(-1);
    setHasPlayed(false);
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setSupported(false);
    }
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, [transcript, questionIndex]);

  const getBritishVoice = useCallback((): SpeechSynthesisVoice | null => {
    const voices = window.speechSynthesis.getVoices();
    const preferred = [
      "Google UK English Female",
      "Google UK English Male",
      "en-GB",
      "en_GB",
    ];
    for (const name of preferred) {
      const v = voices.find(
        (voice) => voice.name === name || voice.lang.startsWith("en-GB")
      );
      if (v) return v;
    }
    const fallback = voices.find((v) => v.lang.startsWith("en"));
    return fallback ?? null;
  }, []);

  const speakLines = useCallback(
    (startFrom: number = 0) => {
      setStatus("playing");
      setHasPlayed(true);

      try {
        window.speechSynthesis.cancel();
      } catch {
        return;
      }

      const currentLines = linesRef.current;
      if (!currentLines.length) return;

      let idx = startFrom;

      const speakNext = () => {
        if (idx >= currentLines.length) {
          setStatus("done");
          setCurrentLine(-1);
          return;
        }

        const line = currentLines[idx];

        try {
          const utter = new SpeechSynthesisUtterance(line.text);

          const voice = getBritishVoice();
          if (voice) utter.voice = voice;

          utter.lang = "en-GB";
          utter.rate = 0.88;
          utter.pitch =
            line.speaker === "Student"
              ? 1.1
              : line.speaker === "Advisor"
              ? 0.9
              : 1.0;
          utter.volume = 1;

          setCurrentLine(idx);
          utteranceRef.current = utter;

          utter.onend = () => {
            idx++;
            speakNext();
          };

          utter.onerror = () => {
            idx++;
            speakNext();
          };

          window.speechSynthesis.speak(utter);
        } catch {
          idx++;
          speakNext();
        }
      };

      speakNext();
    },
    [getBritishVoice]
  );

  const handlePlay = () => {
    if (!supported) return;
    if (status === "paused") {
      window.speechSynthesis.resume();
      setStatus("playing");
    } else if (status === "playing") {
      window.speechSynthesis.pause();
      setStatus("paused");
    } else {
      speakLines(0);
    }
  };

  const handleReplay = () => {
    window.speechSynthesis.cancel();
    setCurrentLine(-1);
    setTimeout(() => speakLines(0), 100);
  };

  const handleMute = () => {
    setVolume((v) => !v);
  };

  if (!supported) {
    return (
      <div className="rounded-xl bg-slate-800 p-4 text-center text-sm text-slate-400">
        Audio not supported in this browser. Please read the transcript below.
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900 shadow-lg border border-slate-700">
      <div className="px-5 pt-4 pb-2 flex items-center gap-2 border-b border-slate-700/60">
        <Volume2 className="h-4 w-4 text-purple-400" />
        <span className="text-xs font-semibold text-purple-300 uppercase tracking-widest">
          IELTS Listening Audio
        </span>
        <span className="ml-auto text-xs text-slate-500">
          {status === "playing"
            ? "Playing..."
            : status === "paused"
            ? "Paused"
            : status === "done"
            ? "Complete"
            : "Press play to begin"}
        </span>
      </div>

      <div className="px-5 py-4 space-y-2 max-h-44 overflow-y-auto">
        {lines.map((line, i) => (
          <div
            key={i}
            className={`flex gap-2 transition-all duration-300 ${
              currentLine === i ? "opacity-100" : "opacity-50"
            }`}
          >
            {line.speaker && (
              <span
                className={`text-xs font-bold shrink-0 mt-0.5 w-20 ${line.color}`}
              >
                {line.speaker}:
              </span>
            )}
            <p className={`text-sm leading-relaxed ${currentLine === i ? "text-white" : "text-slate-400"}`}>
              {line.text}
            </p>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 border-t border-slate-700/60 flex items-center gap-3">
        <div className="flex items-center gap-0.5 h-8">
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              className={`w-1 rounded-full ${
                status === "playing" ? "bg-purple-400 animate-pulse" : "bg-slate-600"
              }`}
              style={{
                height: status === "playing" ? undefined : "4px",
                minHeight: "4px",
                maxHeight: "28px",
                animation: status === "playing"
                  ? `waveBar 0.8s ease-in-out ${(i * 0.06).toFixed(2)}s infinite alternate`
                  : "none",
              }}
            />
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {hasPlayed && (
            <Button
              size="sm"
              variant="ghost"
              className="text-slate-400 hover:text-white h-8 w-8 p-0"
              onClick={handleReplay}
              title="Replay"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-slate-400 hover:text-white h-8 w-8 p-0"
            onClick={handleMute}
            title={volume ? "Mute" : "Unmute"}
          >
            {volume ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            size="sm"
            className={`h-9 w-9 rounded-full p-0 ${
              status === "playing"
                ? "bg-purple-500 hover:bg-purple-600"
                : "bg-purple-600 hover:bg-purple-700"
            }`}
            onClick={handlePlay}
          >
            {status === "playing" ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 ml-0.5" />
            )}
          </Button>
        </div>
      </div>

      {!hasPlayed && (
        <div className="px-5 pb-3 text-xs text-amber-400/80 flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
          Listen to the audio before answering
        </div>
      )}
    </div>
  );
}
