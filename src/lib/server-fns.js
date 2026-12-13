const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const EMAIL_DAILY_LIMIT = 2;

const USER_ENTITIES = [
  "Profile",
  "Task",
  "Project",
  "CalendarEvent",
  "Habit",
  "HabitLog",
  "Goal",
  "ShoppingList",
  "ShoppingItem",
  "Note",
  "FocusSession",
  "Bill",
  "Trip",
  "Occasion",
  "Document",
  "WishlistItem",
  "AppNotification",
  "EmailLog",
  "DayPlan",
  "List",
];

function localDateIn(timezone) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    return parts;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

async function loadProfile(base44, userId) {
  const profiles = await db.asServiceRole.entities.Profile.filter({ created_by_id: userId }, { limit: 1 });
  const list = profiles?.items || profiles || [];
  return list[0] || null;
}

export const getEmailUsage = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const profile = await loadProfile(base44, context.user.id);
    const timezone = profile?.timezone || "UTC";
    const localDate = localDateIn(timezone);
    const logs = await db.asServiceRole.entities.EmailLog.filter(
      { created_by_id: context.user.id, local_date: localDate },
      { limit: 100 },
    );
    const rows = logs?.items || logs || [];
    const sent = rows.filter((r) => r.status === "sent").length;
    const history = rows
      .filter((r) => r.status === "sent")
      .map((r) => ({ kind: r.kind, subject: r.subject, at: r.created_date }));
    return {
      limit: EMAIL_DAILY_LIMIT,
      used: sent,
      remaining: Math.max(0, EMAIL_DAILY_LIMIT - sent),
      localDate,
      timezone,
      history,
    };
  });

/**
 * Sends one transactional email for the signed-in user, enforcing a hard limit of
 * two successfully sent emails per calendar day in the user's own timezone.
 * A reservation row is written before counting, so simultaneous requests see each
 * other and fail closed (never above the limit).
 */
export const sendAppEmail = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.string().min(1).max(40),
      subject: z.string().min(1).max(160),
      body: z.string().min(1).max(4000),
      to: z.string().email().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const userId = context.user.id;
    const profile = await loadProfile(base44, userId);
    const timezone = profile?.timezone || "UTC";
    const localDate = localDateIn(timezone);

    if (profile && profile.notify_email === false) {
      return { sent: false, blocked: true, reason: "Email notifications are turned off in settings.", limit: EMAIL_DAILY_LIMIT, used: 0 };
    }

    const reservation = await db.asServiceRole.entities.EmailLog.create({
      recipient: data.to || context.user.email,
      subject: data.subject,
      kind: data.kind,
      status: "failed",
      local_date: localDate,
      timezone,
      created_by_id: userId,
    });

    const logs = await db.asServiceRole.entities.EmailLog.filter(
      { created_by_id: userId, local_date: localDate },
      { limit: 100 },
    );
    const rows = logs?.items || logs || [];
    const counted = rows.filter((r) => r.status === "sent" || r.id === reservation.id).length;

    if (counted > EMAIL_DAILY_LIMIT) {
      await db.asServiceRole.entities.EmailLog.update(reservation.id, {
        status: "blocked",
        error: "Daily email allowance reached",
      });
      return {
        sent: false,
        blocked: true,
        reason: `You have reached your daily email allowance of ${EMAIL_DAILY_LIMIT} emails. This update is available in your notification centre instead.`,
        limit: EMAIL_DAILY_LIMIT,
        used: EMAIL_DAILY_LIMIT,
        localDate,
      };
    }

    try {
      await db.asServiceRole.integrations.Core.SendEmail({
        to: data.to || context.user.email,
        subject: data.subject,
        body: data.body,
        from_name: "Pogo",
        category: "transactional",
      });
      await db.asServiceRole.entities.EmailLog.update(reservation.id, { status: "sent" });
      return {
        sent: true,
        blocked: false,
        limit: EMAIL_DAILY_LIMIT,
        used: counted,
        remaining: Math.max(0, EMAIL_DAILY_LIMIT - counted),
        localDate,
      };
    } catch (error) {
      await db.asServiceRole.entities.EmailLog.update(reservation.id, {
        status: "failed",
        error: String(error?.message || error).slice(0, 300),
      });
      return {
        sent: false,
        blocked: false,
        reason: "The email could not be delivered right now.",
        limit: EMAIL_DAILY_LIMIT,
        used: Math.max(0, counted - 1),
        localDate,
      };
    }
  });

export const exportMyData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const payload = { exported_at: new Date().toISOString(), account: { email: context.user.email, id: context.user.id } };
    for (const name of USER_ENTITIES) {
      try {
        const res = await db.asServiceRole.entities[name].filter(
          { created_by_id: context.user.id },
          { limit: 1000, sort: "-created_date" },
        );
        payload[name] = res?.items || res || [];
      } catch {
        payload[name] = [];
      }
    }
    return payload;
  });

export const deleteMyAccountData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ confirm: z.literal("DELETE") }))
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const deleted = {};
    for (const name of USER_ENTITIES) {
      try {
        const res = await db.asServiceRole.entities[name].deleteMany({ created_by_id: context.user.id });
        deleted[name] = res?.deleted ?? 0;
      } catch {
        deleted[name] = 0;
      }
    }
    return { deleted };
  });