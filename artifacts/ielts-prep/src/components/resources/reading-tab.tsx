import { useState, useCallback, useRef } from "react";
import { BookOpen, ChevronDown, CheckCircle, XCircle, HelpCircle, Highlighter, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { readingPassages } from "@/data/reading-passages";

interface Highlight {
  id: string;
  start: number;
  end: number;
  color: string;
  text: string;
}

const HIGHLIGHT_COLORS = [
  { name: "Yellow", class: "bg-yellow-200", hex: "#fef08a" },
  { name: "Green", class: "bg-green-200", hex: "#bbf7d0" },
  { name: "Blue", class: "bg-blue-200", hex: "#bfdbfe" },
  { name: "Pink", class: "bg-pink-200", hex: "#fbcfe8" },
];

function HighlightableText({ text, highlights, onHighlight }: {
  text: string;
  highlights: Highlight[];
  onHighlight: (start: number, end: number, selectedText: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const container = containerRef.current;
    if (!container || !container.contains(range.commonAncestorContainer)) return;

    const preCaretRange = range.cloneRange();
    preCaretRange.selectNodeContents(container);
    preCaretRange.setEnd(range.startContainer, range.startOffset);
    const start = preCaretRange.toString().length;
    const end = start + range.toString().length;

    if (start < end) {
      onHighlight(start, end, range.toString());
    }
    selection.removeAllRanges();
  }, [onHighlight]);

  const sortedHighlights = [...highlights].sort((a, b) => a.start - b.start);

  const segments: { text: string; highlight?: Highlight }[] = [];
  let cursor = 0;

  for (const h of sortedHighlights) {
    if (h.start > cursor) segments.push({ text: text.slice(cursor, h.start) });
    if (h.start < h.end) segments.push({ text: text.slice(h.start, h.end), highlight: h });
    cursor = h.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });

  return (
    <div
      ref={containerRef}
      onMouseUp={handleMouseUp}
      className="text-sm leading-relaxed select-text cursor-text"
      style={{ userSelect: "text" }}
    >
      {segments.map((seg, i) =>
        seg.highlight ? (
          <mark
            key={i}
            style={{ backgroundColor: seg.highlight.color, padding: "1px 0", borderRadius: "2px" }}
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </div>
  );
}

export default function ReadingTab() {
  const [selectedId, setSelectedId] = useState(readingPassages[0].id);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [activeColor, setActiveColor] = useState(HIGHLIGHT_COLORS[0].hex);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);
  const [openSelect, setOpenSelect] = useState(false);

  const passage = readingPassages.find((p) => p.id === selectedId)!;

  const addHighlight = useCallback((start: number, end: number, text: string) => {
    setHighlights((prev) => [
      ...prev.filter((h) => h.end <= start || h.start >= end),
      { id: `h-${Date.now()}`, start, end, color: activeColor, text },
    ]);
  }, [activeColor]);

  const clearHighlights = () => setHighlights([]);

  const selectPassage = (id: string) => {
    setSelectedId(id);
    setHighlights([]);
    setAnswers({});
    setRevealed(false);
    setOpenSelect(false);
  };

  const levelColor =
    passage.level === "C2" ? "bg-red-100 text-red-700" :
    passage.level === "C1" ? "bg-orange-100 text-orange-700" :
    "bg-amber-100 text-amber-700";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold mb-1">IELTS Reading Practice</h2>
        <p className="text-sm text-muted-foreground">
          Academic-style passages with True/False/Not Given and multiple-choice questions.
          Highlight key text as you read — just like in the real exam.
        </p>
      </div>

      <div className="relative">
        <button
          onClick={() => setOpenSelect(!openSelect)}
          className="w-full flex items-center justify-between px-4 py-2.5 border rounded-lg bg-card text-sm font-medium hover:bg-muted/50 transition-colors"
        >
          <span>{passage.title}</span>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openSelect ? "rotate-180" : ""}`} />
        </button>
        {openSelect && (
          <div className="absolute top-full left-0 right-0 mt-1 border rounded-lg bg-card shadow-lg z-10 overflow-hidden">
            {readingPassages.map((p) => (
              <button
                key={p.id}
                onClick={() => selectPassage(p.id)}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-muted/50 transition-colors ${p.id === selectedId ? "bg-primary/10 text-primary font-medium" : ""}`}
              >
                <span>{p.title}</span>
                <span className="ml-2 text-xs text-muted-foreground">— {p.topic}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${levelColor}`}>
                  {passage.level}
                </span>
                <span className="text-xs text-muted-foreground">{passage.topic}</span>
                <span className="text-xs text-muted-foreground">~{passage.wordCount} words</span>
              </div>
              <CardTitle className="text-base">{passage.title}</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">{passage.source}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 border rounded-lg p-1">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    title={c.name}
                    onClick={() => setActiveColor(c.hex)}
                    className={`h-5 w-5 rounded ${c.class} border-2 transition-all ${activeColor === c.hex ? "border-gray-600 scale-110" : "border-transparent"}`}
                  />
                ))}
                <button
                  onClick={clearHighlights}
                  title="Clear highlights"
                  className="ml-1 p-1 rounded hover:bg-muted transition-colors text-muted-foreground"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Highlighter className="h-3 w-3" />
                Select text to highlight
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="bg-muted/30 rounded-lg p-4 border mb-4 whitespace-pre-line">
            <HighlightableText
              text={passage.text}
              highlights={highlights}
              onHighlight={addHighlight}
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                Comprehension Questions
              </h3>
              <Button
                size="sm"
                variant={revealed ? "secondary" : "default"}
                onClick={() => setRevealed(!revealed)}
              >
                {revealed ? "Hide Answers" : "Check Answers"}
              </Button>
            </div>

            {passage.questions.map((q, qi) => (
              <div key={q.id} className="space-y-2">
                <p className="text-sm font-medium">
                  {qi + 1}. {q.question}
                </p>
                {q.type === "true-false-ng" && (
                  <div className="flex gap-2 flex-wrap">
                    {["TRUE", "FALSE", "NOT GIVEN"].map((opt) => {
                      const selected = answers[q.id] === opt;
                      const correct = revealed && opt === q.answer;
                      const wrong = revealed && selected && opt !== q.answer;
                      return (
                        <button
                          key={opt}
                          onClick={() => !revealed && setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                            correct
                              ? "bg-green-100 text-green-700 border-green-300"
                              : wrong
                              ? "bg-red-100 text-red-700 border-red-300"
                              : selected
                              ? "bg-primary/10 text-primary border-primary"
                              : "border-muted-foreground/30 hover:border-primary text-muted-foreground"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === "multiple-choice" && q.options && (
                  <div className="space-y-1.5">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt;
                      const correct = revealed && opt === q.answer;
                      const wrong = revealed && selected && opt !== q.answer;
                      return (
                        <button
                          key={opt}
                          onClick={() => !revealed && setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`w-full text-left text-xs px-3 py-2 rounded-lg border transition-all flex items-center gap-2 ${
                            correct
                              ? "bg-green-50 text-green-700 border-green-300"
                              : wrong
                              ? "bg-red-50 text-red-700 border-red-300"
                              : selected
                              ? "bg-primary/10 text-primary border-primary"
                              : "border-muted-foreground/20 hover:border-primary text-foreground"
                          }`}
                        >
                          {revealed && correct && <CheckCircle className="h-3.5 w-3.5 shrink-0" />}
                          {revealed && wrong && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 border">
        <strong>Tip:</strong> In IELTS Reading, time management is critical. Aim to spend no more than 20 minutes
        per passage. Practise scanning for keywords before reading the full text.
      </div>
    </div>
  );
}
