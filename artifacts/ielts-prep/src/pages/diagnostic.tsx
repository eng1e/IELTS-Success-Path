import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import ListeningPlayer from "@/components/listening-player";
import {
  useStartDiagnosticTest,
  useGetDiagnosticQuestions,
  useSubmitDiagnosticTest,
  useGetDiagnosticHistory,
  getGetDiagnosticQuestionsQueryKey,
  getGetDiagnosticHistoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Pen,
  Headphones,
  Mic,
  ArrowRight,
  ArrowLeft,
  Play,
  CheckCircle,
  Clock,
  Target,
} from "lucide-react";

const skillIcons: Record<string, typeof BookOpen> = {
  reading: BookOpen,
  writing: Pen,
  listening: Headphones,
  speaking: Mic,
};

const skillColors: Record<string, string> = {
  reading: "bg-blue-100 text-blue-700",
  writing: "bg-emerald-100 text-emerald-700",
  listening: "bg-purple-100 text-purple-700",
  speaking: "bg-amber-100 text-amber-700",
};

export default function DiagnosticPage() {
  const [, setLocation] = useLocation();
  const [testId, setTestId] = useState<number | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<{
    overallScore: number;
    readingScore: number;
    writingScore: number;
    listeningScore: number;
    speakingScore: number;
    level: string;
    strengths: string[];
    weaknesses: string[];
  } | null>(null);

  const queryClient = useQueryClient();
  const startTest = useStartDiagnosticTest();
  const { data: questions, isLoading: questionsLoading } = useGetDiagnosticQuestions(
    testId!,
    { query: { enabled: !!testId, queryKey: getGetDiagnosticQuestionsQueryKey(testId!) } }
  );
  const submitTest = useSubmitDiagnosticTest();
  const { data: history, isLoading: historyLoading } = useGetDiagnosticHistory();

  const handleStart = async () => {
    const test = await startTest.mutateAsync({ data: undefined as never });
    setTestId(test.id);
    setCurrentQ(0);
    setAnswers({});
    setResult(null);
  };

  const handleSubmit = async () => {
    if (!testId) return;
    const answerList = Object.entries(answers).map(([qId, answer]) => ({
      questionId: parseInt(qId),
      answer,
    }));

    const res = await submitTest.mutateAsync({
      testId,
      data: { answers: answerList },
    });

    setResult({
      overallScore: res.overallScore,
      readingScore: res.readingScore,
      writingScore: res.writingScore,
      listeningScore: res.listeningScore,
      speakingScore: res.speakingScore,
      level: res.level,
      strengths: res.strengths,
      weaknesses: res.weaknesses,
    });
    queryClient.invalidateQueries({ queryKey: getGetDiagnosticHistoryQueryKey() });
  };

  if (result) {
    const scores = [
      { skill: "Reading", score: result.readingScore, icon: BookOpen, color: "text-blue-600" },
      { skill: "Writing", score: result.writingScore, icon: Pen, color: "text-emerald-600" },
      { skill: "Listening", score: result.listeningScore, icon: Headphones, color: "text-purple-600" },
      { skill: "Speaking", score: result.speakingScore, icon: Mic, color: "text-amber-600" },
    ];

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
          <h1 className="text-2xl font-bold">Diagnostic Complete!</h1>
          <p className="text-muted-foreground">Here's your proficiency assessment</p>
        </div>

        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground mb-1">Overall Band Score</p>
            <p className="text-5xl font-bold text-primary" data-testid="text-overall-score">{result.overallScore}</p>
            <Badge className="mt-2 capitalize">{result.level.replace("-", " ")}</Badge>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          {scores.map(({ skill, score, icon: Icon, color }) => (
            <Card key={skill}>
              <CardContent className="p-4 flex items-center gap-3">
                <Icon className={`h-5 w-5 ${color}`} />
                <div>
                  <p className="text-sm text-muted-foreground">{skill}</p>
                  <p className="text-xl font-bold">{score}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {result.strengths.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-emerald-600">Strengths</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {result.strengths.map((s) => (
                  <Badge key={s} variant="secondary" className="capitalize">{s}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {result.weaknesses.length > 0 && result.weaknesses[0] !== "none identified" && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-destructive">Areas to Improve</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {result.weaknesses.map((w) => (
                  <Badge key={w} variant="outline" className="capitalize">{w}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={() => { setTestId(null); setResult(null); }} data-testid="button-back-diagnostic">
            Back
          </Button>
          <Button onClick={() => setLocation("/study-plan")} data-testid="button-create-plan">
            Create Study Plan
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  if (testId && questionsLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-12 flex-col gap-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Loading questions...</p>
        </div>
      </div>
    );
  }

  if (testId && questions) {
    const q = questions[currentQ];
    if (!q) return null;
    const Icon = skillIcons[q.skill] ?? BookOpen;
    const progress = ((currentQ + 1) / questions.length) * 100;

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Badge className={skillColors[q.skill] ?? ""}>
            <Icon className="h-3 w-3 mr-1" />
            {q.skill}
          </Badge>
          <span className="text-sm text-muted-foreground">
            Question {currentQ + 1} of {questions.length}
          </span>
        </div>

        <Progress value={progress} className="h-2" />

        <Card>
          <CardContent className="p-6 space-y-4">
            {q.skill === "listening" && q.passage ? (
              <ListeningPlayer
                transcript={q.passage}
                questionIndex={currentQ}
              />
            ) : q.passage ? (
              <div className="bg-muted/50 rounded-lg p-4 text-sm leading-relaxed border">
                {q.passage}
              </div>
            ) : null}

            <p className="font-medium text-lg">{q.questionText}</p>

            {q.options && (
              <RadioGroup
                value={answers[q.id] ?? ""}
                onValueChange={(val) => setAnswers({ ...answers, [q.id]: val })}
              >
                {q.options.map((opt, i) => (
                  <div key={i} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <RadioGroupItem value={opt} id={`opt-${i}`} data-testid={`radio-option-${i}`} />
                    <Label htmlFor={`opt-${i}`} className="cursor-pointer flex-1">{opt}</Label>
                  </div>
                ))}
              </RadioGroup>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-between">
          <Button
            variant="outline"
            disabled={currentQ === 0}
            onClick={() => setCurrentQ(currentQ - 1)}
            data-testid="button-prev-question"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>

          {currentQ < questions.length - 1 ? (
            <Button
              onClick={() => setCurrentQ(currentQ + 1)}
              disabled={!answers[q.id]}
              data-testid="button-next-question"
            >
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={submitTest.isPending || Object.keys(answers).length < questions.length}
              data-testid="button-submit-test"
            >
              {submitTest.isPending ? "Submitting..." : "Submit Test"}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-diagnostic-title">Diagnostic Test</h1>
        <p className="text-muted-foreground">Assess your current IELTS proficiency level</p>
      </div>

      <Card className="border-primary/20">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-primary/10">
              <Target className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold">How It Works</h3>
              <p className="text-sm text-muted-foreground">
                Answer 12 questions across Reading, Writing, Listening, and Speaking.
                The test takes about 15-20 minutes and will determine your current band score estimate.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: BookOpen, label: "3 Reading Questions", color: "text-blue-600" },
              { icon: Pen, label: "3 Writing Questions", color: "text-emerald-600" },
              { icon: Headphones, label: "3 Listening Questions", color: "text-purple-600" },
              { icon: Mic, label: "3 Speaking Questions", color: "text-amber-600" },
            ].map(({ icon: Icon, label, color }) => (
              <div key={label} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                <Icon className={`h-4 w-4 ${color}`} />
                <span className="text-sm">{label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Estimated time: 15-20 minutes
          </div>

          <Button
            className="w-full"
            onClick={handleStart}
            disabled={startTest.isPending}
            data-testid="button-start-test"
          >
            {startTest.isPending ? "Starting..." : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Start Diagnostic Test
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {historyLoading ? (
        <Skeleton className="h-40" />
      ) : history && history.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Previous Tests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30" data-testid={`history-${h.id}`}>
                  <div>
                    <p className="font-medium">Band Score: {h.overallScore}</p>
                    <p className="text-xs text-muted-foreground capitalize">{h.level.replace("-", " ")}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(h.completedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
