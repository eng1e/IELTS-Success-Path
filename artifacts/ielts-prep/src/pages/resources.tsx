import { useState } from "react";
import { Headphones, BookOpen, Pen, Mic } from "lucide-react";
import ListeningTab from "@/components/resources/listening-tab";
import ReadingTab from "@/components/resources/reading-tab";
import WritingTab from "@/components/resources/writing-tab";
import SpeakingTab from "@/components/resources/speaking-tab";

const tabs = [
  {
    id: "listening",
    label: "Listening",
    icon: Headphones,
    description: "BBC audio + IELTS practice",
    color: "text-purple-600",
    bg: "bg-purple-50",
    activeBg: "bg-purple-600",
  },
  {
    id: "reading",
    label: "Reading",
    icon: BookOpen,
    description: "Academic texts + highlighting",
    color: "text-blue-600",
    bg: "bg-blue-50",
    activeBg: "bg-blue-600",
  },
  {
    id: "writing",
    label: "Writing",
    icon: Pen,
    description: "AI band score feedback",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    activeBg: "bg-emerald-600",
  },
  {
    id: "speaking",
    label: "Speaking",
    icon: Mic,
    description: "Record + examiner feedback",
    color: "text-amber-600",
    bg: "bg-amber-50",
    activeBg: "bg-amber-600",
  },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function ResourcesPage() {
  const [activeTab, setActiveTab] = useState<TabId>("listening");

  const current = tabs.find((t) => t.id === activeTab)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Practice Resources</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Curated materials and AI-powered tools for all four IELTS skills.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl border p-4 text-left transition-all ${
                isActive
                  ? `${tab.activeBg} text-white border-transparent shadow-md`
                  : `bg-card hover:bg-muted/50 border-border hover:border-primary/30`
              }`}
            >
              <Icon
                className={`h-5 w-5 mb-2 ${isActive ? "text-white/90" : tab.color}`}
              />
              <p className={`font-semibold text-sm ${isActive ? "text-white" : ""}`}>
                {tab.label}
              </p>
              <p
                className={`text-xs mt-0.5 ${
                  isActive ? "text-white/75" : "text-muted-foreground"
                }`}
              >
                {tab.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="min-h-96">
        {activeTab === "listening" && <ListeningTab />}
        {activeTab === "reading" && <ReadingTab />}
        {activeTab === "writing" && <WritingTab />}
        {activeTab === "speaking" && <SpeakingTab />}
      </div>
    </div>
  );
}
