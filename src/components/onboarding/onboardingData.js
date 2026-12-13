import {
  CheckSquare,
  Sunrise,
  FolderKanban,
  CalendarDays,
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
  Sun,
  Moon,
} from "lucide-react";

/** The 14 planner modules, grouped the way the navigation stores them. */
export const MODULES = [
  { key: "tasks", label: "Tasks", labels: ["Tasks"], icon: CheckSquare, blurb: "Everything you need to do" },
  { key: "my-day", label: "My Day", labels: ["My Day"], icon: Sunrise, blurb: "One calm plan for today" },
  { key: "projects", label: "Projects & Lists", labels: ["Projects", "Lists"], icon: FolderKanban, blurb: "Bigger work and checklists" },
  { key: "calendar", label: "Calendar", labels: ["Calendar"], icon: CalendarDays, blurb: "Events, meetings, appointments" },
  { key: "shopping", label: "Shopping", labels: ["Shopping"], icon: ShoppingBasket, blurb: "Lists that know their total" },
  { key: "habits", label: "Habits", labels: ["Habits"], icon: Repeat, blurb: "Small things, done often" },
  { key: "goals", label: "Goals", labels: ["Goals"], icon: Target, blurb: "Milestones worth reaching" },
  { key: "focus", label: "Focus", labels: ["Focus"], icon: Timer, blurb: "Quiet Pomodoro sessions" },
  { key: "notes", label: "Notes & Journal", labels: ["Notes & Journal"], icon: BookOpen, blurb: "Thoughts worth keeping" },
  { key: "bills", label: "Bills & Subscriptions", labels: ["Bills"], icon: Receipt, blurb: "Never miss a renewal" },
  { key: "travel", label: "Travel", labels: ["Travel"], icon: Plane, blurb: "Trips, flights and packing" },
  { key: "dates", label: "Important Dates", labels: ["Important dates"], icon: Cake, blurb: "Birthdays and anniversaries" },
  { key: "documents", label: "Documents", labels: ["Documents"], icon: FileText, blurb: "Warranties and paperwork" },
  { key: "wishlist", label: "Wishlist", labels: ["Wishlist"], icon: Sparkles, blurb: "Things to look forward to" },
];

export const ALL_MODULE_LABELS = MODULES.flatMap((m) => m.labels);

export function isModuleOn(module, selected) {
  return module.labels.every((label) => selected.includes(label));
}

export function toggleModule(module, selected) {
  const on = isModuleOn(module, selected);
  return on
    ? selected.filter((label) => !module.labels.includes(label))
    : [...new Set([...selected, ...module.labels])];
}

export const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Anchorage",
  "America/Sao_Paulo",
  "America/Mexico_City",
  "Europe/London",
  "Europe/Lisbon",
  "Europe/Dublin",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Paris",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Stockholm",
  "Europe/Warsaw",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Bangkok",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Australia/Perth",
  "Australia/Sydney",
  "Pacific/Auckland",
];

export const DATE_FORMATS = [
  { value: "mdy", label: "Month first", sample: "March 14, 2026" },
  { value: "dmy", label: "Day first", sample: "14 March 2026" },
  { value: "ymd", label: "Year first", sample: "2026-03-14" },
];

export const CALENDAR_VIEWS = [
  { value: "month", label: "Month", hint: "The whole picture" },
  { value: "week", label: "Week", hint: "Your seven days" },
  { value: "agenda", label: "Agenda", hint: "A running list" },
];

export const DAY_PARTS = [
  { value: "morning", label: "Morning", hint: "Early and fresh", icon: Sunrise },
  { value: "afternoon", label: "Afternoon", hint: "After lunch", icon: Sun },
  { value: "evening", label: "Evening", hint: "Quiet hours", icon: Moon },
];

export const REMINDER_STYLES = [
  { value: "quiet", label: "Quiet", hint: "Only what truly matters" },
  { value: "balanced", label: "Balanced", hint: "A gentle nudge or two" },
  { value: "frequent", label: "Frequent", hint: "Keep me on track" },
];

export const WEEKLY_PLANNING = [
  { value: "sunday", label: "Sunday", hint: "Plan before the week" },
  { value: "monday", label: "Monday", hint: "Plan as it starts" },
  { value: "none", label: "Not for now", hint: "I'll plan as I go" },
];

export const ONBOARDING_STEPS = [
  "Welcome",
  "About you",
  "Your region",
  "Your features",
  "Your rhythm",
  "Notifications",
  "Ready",
];