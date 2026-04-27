import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/auth-context";
import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import DiagnosticPage from "@/pages/diagnostic";
import StudyPlanPage from "@/pages/study-plan";
import TasksPage from "@/pages/tasks";
import AchievementsPage from "@/pages/achievements";
import ProfilePage from "@/pages/profile";
import OnboardingPage from "@/pages/onboarding";
import ResourcesPage from "@/pages/resources";
import SpeakingExamPage from "@/pages/speaking-exam";
import ListeningLabPage from "@/pages/listening-lab";
import WritingPracticePage from "@/pages/writing-practice";
import VocabularyPage from "@/pages/vocabulary";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/onboarding" component={OnboardingPage} />
      <Route path="/">
        <Layout><Dashboard /></Layout>
      </Route>
      <Route path="/diagnostic">
        <Layout><DiagnosticPage /></Layout>
      </Route>
      <Route path="/study-plan">
        <Layout><StudyPlanPage /></Layout>
      </Route>
      <Route path="/resources">
        <Layout><ResourcesPage /></Layout>
      </Route>
      <Route path="/speaking-exam">
        <Layout><SpeakingExamPage /></Layout>
      </Route>
      <Route path="/listening-lab">
        <Layout><ListeningLabPage /></Layout>
      </Route>
      <Route path="/writing-practice">
        <Layout><WritingPracticePage /></Layout>
      </Route>
      <Route path="/vocabulary">
        <Layout><VocabularyPage /></Layout>
      </Route>
      <Route path="/tasks">
        <Layout><TasksPage /></Layout>
      </Route>
      <Route path="/achievements">
        <Layout><AchievementsPage /></Layout>
      </Route>
      <Route path="/profile">
        <Layout><ProfilePage /></Layout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
