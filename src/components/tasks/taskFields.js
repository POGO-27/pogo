export const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export const RECURRENCE_OPTIONS = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Every day" },
  { value: "weekdays", label: "Every weekday" },
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
];

export function taskFields(projects = []) {
  return [
    { name: "title", label: "Task", type: "text", required: true, placeholder: "What needs doing?", span: 2 },
    { name: "notes", label: "Notes", type: "textarea", placeholder: "Anything to remember" },
    { name: "priority", label: "Priority", type: "select", options: PRIORITY_OPTIONS, defaultValue: "medium" },
    { name: "due_date", label: "Due", type: "datetime" },
    { name: "start_date", label: "Start", type: "datetime" },
    {
      name: "project_id",
      label: "Project",
      type: "select",
      noneAsNull: true,
      defaultValue: "none",
      options: [{ value: "none", label: "No project" }, ...projects.map((p) => ({ value: p.id, label: p.name }))],
    },
    { name: "category", label: "Category", type: "text", placeholder: "Work, home, health…" },
    { name: "recurrence", label: "Repeat", type: "select", options: RECURRENCE_OPTIONS, defaultValue: "none" },
    { name: "estimate_minutes", label: "Estimate (minutes)", type: "number" },
    { name: "tags", label: "Tags (comma separated)", type: "tags", placeholder: "deep work, errand" },
    { name: "reminder_at", label: "Reminder", type: "datetime" },
    { name: "my_day", label: "Add to My Day", type: "checkbox" },
  ];
}