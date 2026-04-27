import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  ClipboardCheck,
  CalendarDays,
  ListTodo,
  Trophy,
  UserCircle,
  GraduationCap,
  Library,
  Mic,
  Headphones,
  Menu,
  X,
  LogIn,
  Pen,
  BookMarked,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useGetUserProfile } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/auth-context";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/diagnostic", label: "Diagnostic", icon: ClipboardCheck },
  { href: "/study-plan", label: "Study Plan", icon: CalendarDays },
  { href: "/writing-practice", label: "Writing AI", icon: Pen },
  { href: "/vocabulary", label: "Vocabulary", icon: BookMarked },
  { href: "/listening-lab", label: "Listening Lab", icon: Headphones },
  { href: "/speaking-exam", label: "Speaking Exam", icon: Mic },
  { href: "/resources", label: "Resources", icon: Library },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/profile", label: "Profile", icon: UserCircle },
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: profile } = useGetUserProfile();
  const { user: authUser } = useAuth();

  const displayName = authUser?.username ?? profile?.name ?? null;
  const initials = displayName ? getInitials(displayName) : null;

  return (
    <div className="min-h-screen flex">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r transform transition-transform lg:translate-x-0 lg:static flex flex-col ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-5 border-b">
          <Link href="/" className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary">
              <GraduationCap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg" data-testid="text-app-name">IELTS CLUB</span>
          </Link>
        </div>
        <nav className="p-3 space-y-1 flex-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link key={href} href={href}>
                <div
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  data-testid={`nav-${label.toLowerCase().replace(" ", "-")}`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t">
          <Link href="/profile">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer hover:bg-muted transition-colors">
              <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-semibold shrink-0">
                {initials ? initials : <UserCircle className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                {authUser ? (
                  <>
                    <p className="text-sm font-medium truncate">@{authUser.username}</p>
                    <p className="text-xs text-muted-foreground truncate">{authUser.email}</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium truncate flex items-center gap-1">
                      <LogIn className="h-3 w-3" />
                      Sign In
                    </p>
                    <p className="text-xs text-muted-foreground">Click to log in</p>
                  </>
                )}
              </div>
            </div>
          </Link>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-background/80 backdrop-blur border-b lg:hidden">
          <div className="flex items-center gap-3 p-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileOpen(!mobileOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <span className="font-bold">IELTS CLUB</span>
            {profile && (
              <div className="ml-auto h-7 w-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold">
                {initials || "?"}
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6 max-w-5xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
