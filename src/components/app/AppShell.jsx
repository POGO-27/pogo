import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, LogOut, Settings, User, Plus, ChevronRight } from "lucide-react";
import { NAV_GROUPS, MOBILE_NAV, ALL_NAV_ITEMS } from "@/components/app/nav";
import { useProfile } from "@/components/app/ProfileProvider";
import { ALL_MODULE_LABELS } from "@/components/onboarding/onboardingData";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import Pogo from "@/components/pogo/Pogo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function NavLink({ item, onNavigate }) {
  return (
    <Link
      to={item.to}
      data-tour-nav={item.to}
      onClick={onNavigate}
      activeOptions={{ exact: item.to === "/" }}
      className="group flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] text-foreground/70 transition-colors hover:bg-[hsl(var(--sidebar-accent))] hover:text-foreground"
      activeProps={{ className: "bg-[hsl(var(--sidebar-accent))] text-foreground font-semibold" }}
    >
      <item.icon className="h-[17px] w-[17px] shrink-0 opacity-80" strokeWidth={1.7} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 px-2">
      <Pogo size="xs" />
      <div className="leading-none">
        <div className="font-heading text-[19px] tracking-tight text-foreground">Pogo</div>
        <div className="mt-1 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">Personal planner</div>
      </div>
    </Link>
  );
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { profile } = useProfile();
  const chosen = Array.isArray(profile?.modules) ? profile.modules : null;
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !ALL_MODULE_LABELS.includes(item.label) || !chosen || chosen.includes(item.label),
    ),
  })).filter((group) => group.items.length > 0);
  const mobileItems = MOBILE_NAV.filter((item) => !chosen || chosen.includes(item.label));

  const current = ALL_NAV_ITEMS.find((i) => i.to === pathname) || { label: "Pogo" };

  return (
    <div className="app-ambient min-h-screen">
      <div className="mx-auto flex w-full max-w-[1560px]">
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar))]/70 px-3 py-5 backdrop-blur-xl lg:flex">
          <Brand />
          <nav className="no-scrollbar mt-6 flex-1 space-y-5 overflow-y-auto pb-4">
            {visibleGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavLink key={item.to} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-2 rounded-2xl bg-[hsl(var(--sky))]/70 p-3">
            <p className="text-[12px] font-medium text-foreground">A happier way to organize life</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              Small steps every day. Pogo keeps you company.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className={cn(
              "sticky top-0 z-30 border-b border-transparent px-4 py-3 transition-colors lg:px-8",
              scrolled && "border-border/60 bg-[hsl(var(--background))]/80 backdrop-blur-xl",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 lg:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  onClick={() => setMoreOpen(true)}
                  aria-label="Open navigation"
                >
                  <Menu className="h-5 w-5" />
                </Button>
                <span data-tour="page-title" className="font-heading text-[17px]">
                  {current.label}
                </span>
              </div>
              <div className="hidden lg:block">
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Pogo</p>
                <h1 data-tour="page-title" className="text-[20px] font-medium text-foreground">
                  {current.label}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <Button asChild size="sm" className="hidden rounded-full px-4 sm:inline-flex">
                  <Link to="/tasks" search={{ new: "1" }}>
                    <Plus className="mr-1 h-4 w-4" /> Quick add
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-card/80 text-[12px] font-semibold text-foreground transition hover:bg-card"
                      aria-label="Account menu"
                    >
                      {(user?.full_name || user?.email || "P").slice(0, 1).toUpperCase()}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-2xl">
                    <DropdownMenuLabel className="text-[12px] font-normal text-muted-foreground">
                      {user?.email || "Signed in"}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
                      <User className="mr-2 h-4 w-4" /> Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
                      <Settings className="mr-2 h-4 w-4" /> Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => logout()}>
                      <LogOut className="mr-2 h-4 w-4" /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-28 pt-2 lg:px-8 lg:pb-12">{children}</main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-[hsl(var(--background))]/88 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 py-2">
          {mobileItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              data-tour-nav={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="flex flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-[10.5px] text-muted-foreground transition-colors"
              activeProps={{ className: "text-foreground" }}
            >
              <item.icon className="h-[19px] w-[19px]" strokeWidth={1.7} />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="left" className="w-[86%] max-w-xs overflow-y-auto border-r bg-[hsl(var(--sidebar))] p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="px-3 py-5">
            <Brand />
            <nav className="mt-5 space-y-5">
              {visibleGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <NavLink key={item.to} item={item} onNavigate={() => setMoreOpen(false)} />
                    ))}
                  </div>
                </div>
              ))}
            </nav>
            <button
              onClick={() => {
                setMoreOpen(false);
                logout();
              }}
              className="mt-6 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] text-muted-foreground"
            >
              <LogOut className="h-[17px] w-[17px]" /> Sign out
              <ChevronRight className="ml-auto h-4 w-4" />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}