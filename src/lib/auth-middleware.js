import { createClient } from "@supabase/supabase-js";
import { createMiddleware } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";

function getServerSupabase(token) {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createClient(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

async function authenticateRequest(request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;

  if (!token) return { user: null, supabase: null };

  const supabase = getServerSupabase(token);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return { user: null, supabase: null };
  }

  return { user: data.user, supabase };
}

export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    let token = null;

    try {
      const { data } = await (await import("@/lib/supabase"))
        .getSupabase()
        .auth.getSession();
      token = data.session?.access_token || null;
    } catch {
      token = null;
    }

    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  })
  .server(async ({ next, request }) => {
    const auth = await authenticateRequest(request);
    return next({ context: auth });
  });

export const requireUser = createMiddleware({ type: "function" })
  .server(async ({ next, context }) => {
    if (!context.user || !context.supabase) {
      setResponseStatus(401);
      throw Object.assign(new Error("Unauthorized"), {
        status: 401,
        code: "UNAUTHORIZED",
      });
    }

    return next();
  });

export const requireUserRoute = createMiddleware({ type: "request" })
  .server(async ({ next, request }) => {
    const auth = await authenticateRequest(request);

    if (!auth.user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    return next({ context: auth });
  });

export const verifyCaller = (verify) =>
  createMiddleware({ type: "request" }).server(
    async ({ next, request, context }) => {
      const caller = await verify({
        request: request.clone(),
        context,
      });

      if (!caller) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }

      return next({ context: { caller } });
    },
  );
