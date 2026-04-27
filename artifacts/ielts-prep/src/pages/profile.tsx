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
import { useAuth } from "@/contexts/auth-context";
import {
  User,
  Save,
  Target,
  Calendar,
  Clock,
  Mail,
  AtSign,
  LogIn,
  UserPlus,
  LogOut,
  ShieldCheck,
} from "lucide-react";

function LoginForm() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email.trim(), username.trim());
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      toast({ title: "Welcome to IELTS Mastery!", description: "You are now signed in." });
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6 pt-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-2">
          <ShieldCheck className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold" data-testid="text-profile-title">Sign In</h1>
        <p className="text-muted-foreground text-sm">
          Enter your email and username to access your IELTS Mastery account.
          <br />
          New users are registered automatically.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <LogIn className="h-4 w-4" />
            Sign In / Register
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                Email Address
              </Label>
              <Input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-login-email"
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-username" className="flex items-center gap-1.5">
                <AtSign className="h-3.5 w-3.5" />
                Username
              </Label>
              <Input
                id="login-username"
                type="text"
                placeholder="e.g. sarah_ielts"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                data-testid="input-login-username"
                required
                autoComplete="username"
              />
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 text-destructive text-sm px-3 py-2" data-testid="text-login-error">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !email.trim() || !username.trim()}
              data-testid="button-login-submit"
            >
              {loading ? (
                "Signing in..."
              ) : (
                <>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Sign In / Create Account
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        No password needed — your email and username are your identity.
      </p>
    </div>
  );
}

function ProfileForm() {
  const { user, logout } = useAuth();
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
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-profile-title">Profile</h1>
          <p className="text-muted-foreground">Manage your account and study preferences</p>
        </div>
        <Button variant="outline" size="sm" onClick={logout} data-testid="button-logout">
          <LogOut className="mr-2 h-3.5 w-3.5" />
          Sign Out
        </Button>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-lg font-bold shrink-0">
              {user?.username?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="font-semibold">{user?.username}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {user?.email}
              </p>
            </div>
            {user?.currentLevel && (
              <div className="ml-auto">
                <Badge variant="secondary">{user.currentLevel}</Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5" />
            Study Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="profile-name">Display Name</Label>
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

export default function ProfilePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><p>Loading...</p></div>;
  }

  if (!user) {
    return <LoginForm />;
  }

  return <ProfileForm />;
}
