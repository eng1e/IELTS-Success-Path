import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  useGetUserProfile,
  useCreateUserProfile,
  getGetUserProfileQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { User, Save, Target, Calendar, Clock } from "lucide-react";

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: profile, isLoading } = useGetUserProfile();
  const updateProfile = useCreateUserProfile();

  const [name, setName] = useState("");
  const [targetScore, setTargetScore] = useState("6.5");
  const [examDate, setExamDate] = useState("");
  const [studyHours, setStudyHours] = useState("2");

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setTargetScore(String(profile.targetScore));
      setExamDate(profile.examDate ? new Date(profile.examDate).toISOString().split("T")[0] : "");
      setStudyHours(String(profile.studyHoursPerDay));
    }
  }, [profile]);

  const handleSave = async () => {
    await updateProfile.mutateAsync({
      data: {
        name,
        targetScore: parseFloat(targetScore),
        examDate: examDate || undefined,
        studyHoursPerDay: parseFloat(studyHours),
      },
    });
    queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
    toast({ title: "Profile updated", description: "Your settings have been saved." });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><p>Loading...</p></div>;
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-profile-title">Profile</h1>
        <p className="text-muted-foreground">Manage your account and study preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5" />
            Your Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-profile-name"
            />
          </div>

          <div>
            <Label htmlFor="profile-target">
              <div className="flex items-center gap-1">
                <Target className="h-3 w-3" />
                Target Band Score
              </div>
            </Label>
            <Select value={targetScore} onValueChange={setTargetScore}>
              <SelectTrigger data-testid="select-profile-target">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="profile-exam-date">
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Exam Date
              </div>
            </Label>
            <Input
              id="profile-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              data-testid="input-profile-exam-date"
            />
          </div>

          <div>
            <Label htmlFor="profile-hours">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Study Hours Per Day
              </div>
            </Label>
            <Select value={studyHours} onValueChange={setStudyHours}>
              <SelectTrigger data-testid="select-profile-hours">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["0.5", "1", "1.5", "2", "2.5", "3", "4", "5"].map((h) => (
                  <SelectItem key={h} value={h}>{h} hours</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {profile?.currentLevel && (
            <div>
              <Label>Current Level</Label>
              <div className="mt-1">
                <Badge className="capitalize">{profile.currentLevel.replace("-", " ")}</Badge>
              </div>
            </div>
          )}

          <Button
            className="w-full"
            onClick={handleSave}
            disabled={updateProfile.isPending || !name.trim()}
            data-testid="button-save-profile"
          >
            <Save className="mr-2 h-4 w-4" />
            {updateProfile.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
