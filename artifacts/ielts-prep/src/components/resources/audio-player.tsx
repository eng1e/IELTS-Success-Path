import { useState, useRef, useEffect } from "react";
import { Play, Pause, RotateCcw, ExternalLink, Clock, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type ListeningTrack } from "@/data/listening-resources";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface AudioPlayerProps {
  track: ListeningTrack;
}

export default function AudioPlayer({ track }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [status, setStatus] = useState<"idle" | "generating" | "ready" | "playing" | "paused" | "done">("idle");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  const generateAndPlay = async () => {
    if (!track.transcript) return;
    setStatus("generating");
    setError(null);
    setCurrentTime(0);
    setDuration(0);

    if (audioRef.current) audioRef.current.pause();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    try {
      const res = await fetch(`${BASE_URL}/api/ai/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: track.transcript, voice: "nova" }),
      });
      if (!res.ok) throw new Error("TTS request failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onloadedmetadata = () => setDuration(audio.duration);
      audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
      audio.onended = () => { setStatus("done"); setCurrentTime(0); };
      audio.onerror = () => { setError("Playback failed."); setStatus("idle"); };

      await audio.play();
      setStatus("playing");
    } catch (err: any) {
      setError("Audio generation failed. Please try again.");
      setStatus("idle");
    }
  };

  const toggle = async () => {
    if (!audioRef.current) return;
    if (status === "playing") {
      audioRef.current.pause();
      setStatus("paused");
    } else if (status === "paused" || status === "done") {
      if (status === "done") audioRef.current.currentTime = 0;
      await audioRef.current.play();
      setStatus("playing");
    }
  };

  const restart = async () => {
    if (blobUrlRef.current) {
      await generateAndPlay();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    if (audioRef.current) audioRef.current.currentTime = t;
    setCurrentTime(t);
  };

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const levelColor =
    track.level === "C1" ? "bg-red-100 text-red-700" :
    track.level === "B2" ? "bg-amber-100 text-amber-700" :
    "bg-green-100 text-green-700";

  const isIdle = status === "idle" || status === "done";
  const isPlaying = status === "playing";
  const isPaused = status === "paused";
  const isGenerating = status === "generating";
  const hasAudio = ["ready", "playing", "paused", "done"].includes(status) && !!blobUrlRef.current;

  return (
    <div className="border rounded-xl overflow-hidden bg-card hover:shadow-md transition-shadow">
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${levelColor}`}>
                {track.level}
              </span>
              <span className="text-xs text-muted-foreground capitalize">{track.type}</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {track.duration}
              </span>
            </div>
            <h3 className="font-semibold text-sm">{track.title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{track.topic}</p>
          </div>
          <a
            href={track.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs text-primary flex items-center gap-1 hover:underline"
          >
            {track.source}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <p className="text-xs text-muted-foreground">{track.description}</p>

        {track.transcript && (
          <div className="text-xs bg-muted/30 rounded-lg p-3 border leading-relaxed text-muted-foreground max-h-24 overflow-y-auto italic">
            {track.transcript}
          </div>
        )}

        {error && (
          <p className="text-xs text-red-600">{error}</p>
        )}

        {hasAudio && (
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="flex-1 h-1.5 accent-primary cursor-pointer"
            />
            <span className="text-xs text-muted-foreground tabular-nums shrink-0 w-16 text-right">
              {fmt(currentTime)}/{fmt(duration)}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {hasAudio && (
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full" onClick={restart} title="Replay">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}

          {(isIdle || isGenerating) && !hasAudio ? (
            <Button
              size="sm"
              onClick={generateAndPlay}
              disabled={isGenerating || !track.transcript}
              className="gap-2 text-xs"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating Audio...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate AI Audio
                </>
              )}
            </Button>
          ) : (
            <Button
              size="sm"
              className="h-8 w-8 p-0 rounded-full bg-primary"
              onClick={toggle}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
            </Button>
          )}

          {isPlaying && (
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="w-0.5 rounded-full bg-primary"
                  style={{
                    animation: `waveBar 0.8s ease-in-out ${(i * 0.1).toFixed(1)}s infinite alternate`,
                    height: "4px",
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
