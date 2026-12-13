import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { TABLES } from "@/lib/db";

const EMAIL_DAILY_LIMIT = 2;
const USER_ENTITIES = Object.keys(TABLES);

function localDateIn(timezone) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

async function getProfile(supabase, userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("data")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data?.data || null;
}

async function getUsage(supabase, userId, timezone) {
  const localDate = localDateIn(timezone);

  const { data, error } = await supabase
    .from("email_logs")
    .select("data,created_at")
    .eq("user_id", userId)
    .eq("data->>local_date", localDate)
    .limit(100);

  if (error) throw error;

  const sentRows = (data || [])
    .filter((row) => row.data?.status === "sent");

  return {
    limit: EMAIL_DAILY_LIMIT,
    used: sentRows.length,
    remaining: Math.max(0, EMAIL_DAILY_LIMIT - sentRows.length),
    localDate,
    timezone,
    history: sentRows.map((row) => ({
      kind: row.data?.kind,
      subject: row.data?.subject,
      at: row.created_at,
    })),
  };
}

export const getEmailUsage = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const profile = await getProfile(context.supabase, context.user.id);
    return getUsage(
      context.supabase,
      context.user.id,
      profile?.timezone || "UTC",
    );
  });

/*
 * Email delivery is deliberately disabled until a real provider and an atomic
 * database-backed daily reservation function are installed.
 * Never report an email as sent when no provider has delivered it.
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
  .handler(async () => ({
    sent: false,
    blocked: true,
    reason: "Email delivery is not configured yet. Please use in-app notifications.",
    limit: EMAIL_DAILY_LIMIT,
  }));

export const exportMyData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const payload = {
      exported_at: new Date().toISOString(),
      account: {
        email: context.user.email,
        id: context.user.id,
      },
    };

    for (const [name, table] of Object.entries(TABLES)) {
      const { data, error } = await context.supabase
        .from(table)
        .select("*")
        .eq("user_id", context.user.id)
        .order("created_at", { ascending: false })
        .limit(10000);

      if (error) throw error;

      payload[name] = (data || []).map((row) => ({
        ...(row.data || {}),
        id: row.id,
        created_date: row.created_at,
        updated_date: row.updated_at,
      }));
    }

    return payload;
  });

export const deleteMyAccountData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ confirm: z.literal("DELETE") }))
  .handler(async ({ context }) => {
    const deleted = {};

    for (const [name, table] of Object.entries(TABLES)) {
      const { data, error } = await context.supabase
        .from(table)
        .delete()
        .eq("user_id", context.user.id)
        .select("id");

      if (error) throw error;
      deleted[name] = data?.length || 0;
    }

    return { deleted };
  });
