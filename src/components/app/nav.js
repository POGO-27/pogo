import {
  LayoutDashboard,
  Sunrise,
  Inbox,
  CheckSquare,
  FolderKanban,
  ListChecks,
  CalendarDays,
  Users,
  ShoppingBasket,
  Repeat,
  Target,
  Timer,
  BookOpen,
  Receipt,
  Plane,
  Cake,
  FileText,
  Sparkles,
  TrendingUp,
  Bell,
  Settings,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", to: "/", icon: LayoutDashboard },
      { label: "My Day", to: "/my-day", icon: Sunrise },
      { label: "Inbox", to: "/inbox", icon: Inbox },
    ],
  },
  {
    label: "Plan",
    items: [
      { label: "Tasks", to: "/tasks", icon: CheckSquare },
      { label: "Projects", to: "/projects", icon: FolderKanban },
      { label: "Lists", to: "/lists", icon: ListChecks },
      { label: "Calendar", to: "/calendar", icon: CalendarDays },
      { label: "Meetings", to: "/meetings", icon: Users },
    ],
  },
  {
    label: "Personal life",
    items: [
      { label: "Shopping", to: "/shopping", icon: ShoppingBasket },
      { label: "Habits", to: "/habits", icon: Repeat },
      { label: "Goals", to: "/goals", icon: Target },
      { label: "Focus", to: "/focus", icon: Timer },
      { label: "Notes & Journal", to: "/notes", icon: BookOpen },
      { label: "Bills", to: "/bills", icon: Receipt },
      { label: "Travel", to: "/travel", icon: Plane },
      { label: "Important dates", to: "/dates", icon: Cake },
      { label: "Documents", to: "/documents", icon: FileText },
      { label: "Wishlist", to: "/wishlist", icon: Sparkles },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Reports", to: "/reports", icon: TrendingUp },
      { label: "Notifications", to: "/notifications", icon: Bell },
    ],
  },
  {
    label: "Settings",
    items: [{ label: "Settings", to: "/settings", icon: Settings }],
  },
];

export const MOBILE_NAV = [
  { label: "Home", to: "/", icon: LayoutDashboard },
  { label: "Tasks", to: "/tasks", icon: CheckSquare },
  { label: "Calendar", to: "/calendar", icon: CalendarDays },
  { label: "Habits", to: "/habits", icon: Repeat },
  { label: "Focus", to: "/focus", icon: Timer },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);