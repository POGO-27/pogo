const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };


function nextDue(task) {
  if (!task.recurrence || task.recurrence === "none") return null;
  const d = new Date(task.due_date || Date.now());
  if (task.recurrence === "daily") d.setDate(d.getDate() + 1);
  else if (task.recurrence === "weekly") d.setDate(d.getDate() + 7);
  else if (task.recurrence === "monthly") d.setMonth(d.getMonth() + 1);
  else if (task.recurrence === "weekdays") {
    do {
      d.setDate(d.getDate() + 1);
    } while (d.getDay() === 0 || d.getDay() === 6);
  } else return null;
  return d.toISOString();
}

/**
 * Completes or reopens a task. Completing a repeating task schedules the next
 * occurrence with a fresh, unticked checklist.
 */
export async function toggleTaskComplete(task) {
  const done = task.status !== "done";
  await db.entities.Task.update(task.id, {
    status: done ? "done" : "todo",
    completed_date: done ? new Date().toISOString() : null,
  });

  const upcoming = done ? nextDue(task) : null;
  if (upcoming) {
    await db.entities.Task.create({
      title: task.title,
      notes: task.notes || null,
      priority: task.priority || "medium",
      category: task.category || null,
      tags: task.tags || [],
      project_id: task.project_id || null,
      due_date: upcoming,
      start_date: task.start_date || null,
      recurrence: task.recurrence,
      reminder_at: null,
      my_day: false,
      subtasks: (task.subtasks || []).map((s) => ({ ...s, id: crypto.randomUUID(), done: false })),
      status: "todo",
    });
  }
  return done;
}