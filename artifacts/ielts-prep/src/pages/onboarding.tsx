import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateUserProfile, useGenerateStudyPlan } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Target, Calendar, Clock, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [targetScore, setTargetScore] = useState("6.5");
  const [examDate, setExamDate] = useState("");
  const [studyHours, setStudyHours] = useState("2");
  const queryClient = useQueryClient();

  const createProfile = useCreateUserProfile();
  const generatePlan = useGenerateStudyPlan();

  const handleComplete = async () => {
    await createProfile.mutateAsync({
      data: {
        name,
        targetScore: parseFloat(targetScore),
        examDate: examDate || undefined,
        studyHoursPerDay: parseFloat(studyHours),
      },
    });

    await generatePlan.mutateAsync({
      data: {
        targetScore: parseFloat(targetScore),
        examDate: examDate || undefined,
        studyHoursPerDay: parseFloat(studyHours),
        focusSkills: ["reading", "writing", "listening", "speaking"],
      },
    });

    queryClient.invalidateQueries();
    setLocation("/");
  };

  const steps = [
    {
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      title: "Welcome to IELTS Prep",
      subtitle: "Let's set up your profile to create a personalized study plan",
      content: (
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Your Name</Label>
            <Input
              id="name"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-name"
            />
          </div>
        </div>
      ),
      valid: name.trim().length > 0,
    },
    {
      icon: <Target className="h-8 w-8 text-primary" />,
      title: "Set Your Target",
      subtitle: "What IELTS band score are you aiming for?",
      content: (
        <div className="space-y-4">
          <div>
            <Label htmlFor="target">Target Band Score</Label>
            <Select value={targetScore} onValueChange={setTargetScore}>
              <SelectTrigger data-testid="select-target-score">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ),
      valid: true,
    },
    {
      icon: <Calendar className="h-8 w-8 text-primary" />,
      title: "Exam Date",
      subtitle: "When are you planning to take the exam? (Optional)",
      content: (
        <div className="space-y-4">
          <div>
            <Label htmlFor="examDate">Exam Date</Label>
            <Input
              id="examDate"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              data-testid="input-exam-date"
            />
            <p className="text-xs text-muted-foreground mt-1">Leave blank if you haven't decided yet</p>
          </div>
        </div>
      ),
      valid: true,
    },
    {
      icon: <Clock className="h-8 w-8 text-primary" />,
      title: "Study Schedule",
      subtitle: "How many hours per day can you dedicate to studying?",
      content: (
        <div className="space-y-4">
          <div>
            <Label htmlFor="hours">Study Hours Per Day</Label>
            <Select value={studyHours} onValueChange={setStudyHours}>
              <SelectTrigger data-testid="select-study-hours">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["0.5", "1", "1.5", "2", "2.5", "3", "4", "5"].map((h) => (
                  <SelectItem key={h} value={h}>{h} hours</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ),
      valid: true,
    },
  ];

  const currentStep = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 via-background to-amber-50">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center">{currentStep.icon}</div>
          <CardTitle className="text-xl">{currentStep.title}</CardTitle>
          <p className="text-sm text-muted-foreground">{currentStep.subtitle}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-1 justify-center">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 w-8 rounded-full transition-colors ${
                  i <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>

          {currentStep.content}

          <div className="flex justify-between gap-3">
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep(step - 1)} data-testid="button-back">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            ) : (
              <div />
            )}
            {isLast ? (
              <Button
                onClick={handleComplete}
                disabled={!currentStep.valid || createProfile.isPending || generatePlan.isPending}
                data-testid="button-complete"
              >
                {createProfile.isPending || generatePlan.isPending ? (
                  "Setting up..."
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Start Learning
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={() => setStep(step + 1)}
                disabled={!currentStep.valid}
                data-testid="button-next"
              >
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
