import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "pogo-private-files";
const PAGE_SIZE = 100;

const USER_TABLES = [
  "app_notifications",
  "email_logs",
  "focus_sessions",
  "habit_logs",
  "shopping_items",
  "tasks",
  "calendar_events",
  "day_plans",
  "bills",
  "goals",
  "habits",
  "lists",
  "notes",
  "occasions",
  "projects",
  "trips",
  "wishlist_items",
  "documents",
  "shopping_lists",
  "profiles",
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

async function listUserFiles(
  admin: ReturnType<typeof createClient>,
  folder: string,
  depth = 0,
): Promise<string[]> {
  if (depth > 10) {
    throw new Error("Storage folder nesting limit exceeded.");
  }

  const files: string[] = [];
  const folders: string[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await admin.storage
      .from(BUCKET)
      .list(folder, {
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: "name", order: "asc" },
      });

    if (error) {
      throw new Error(`Storage listing failed: ${error.message}`);
    }

    const entries = data ?? [];

    for (const entry of entries) {
      const path = `${folder}/${entry.name}`;

      if (entry.id === null && entry.metadata === null) {
        folders.push(path);
      } else {
        files.push(path);
      }
    }

    if (entries.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  for (const subfolder of folders) {
    files.push(...await listUserFiles(admin, subfolder, depth + 1));
  }

  return files;
}

async function deleteUserFiles(
  admin: ReturnType<typeof createClient>,
  userId: string,
) {
  const paths = await listUserFiles(admin, userId);

  for (let i = 0; i < paths.length; i += 100) {
    const batch = paths.slice(i, i + 100);

    const { error } = await admin.storage
      .from(BUCKET)
      .remove(batch);

    if (error) {
      throw new Error(`Storage deletion failed: ${error.message}`);
    }
  }

  return paths.length;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authorization = req.headers.get("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse({ error: "Authentication required." }, 401);
  }

  const accessToken = authorization.slice("Bearer ".length).trim();

  if (!accessToken) {
    return jsonResponse({ error: "Invalid authentication token." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Required Supabase server environment variables are missing.");
    return jsonResponse({ error: "Server configuration error." }, 500);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  try {
    // 1. Verify the access token with Supabase Auth.
    const {
      data: { user },
      error: authError,
    } = await admin.auth.getUser(accessToken);

    if (authError || !user) {
      return jsonResponse(
        { error: "Your session is invalid or expired." },
        401,
      );
    }

    const userId = user.id;

    // 2. Verify the JWT claims and confirm the token belongs to this user.
    const { data: claimsData, error: claimsError } =
      await admin.auth.getClaims(accessToken);

    if (claimsError || !claimsData?.claims) {
      return jsonResponse(
        { error: "Unable to verify your authentication session." },
        401,
      );
    }

    const claims = claimsData.claims;

    if (claims.sub !== userId) {
      return jsonResponse(
        { error: "Authentication identity mismatch." },
        401,
      );
    }

    // 3. Check whether this account has a verified MFA factor.
    const { data: factorData, error: factorError } =
      await admin.auth.admin.mfa.listFactors({ userId });

    if (factorError || !factorData) {
      console.error("Could not verify account MFA factors:", factorError);
      return jsonResponse(
        { error: "Unable to verify your account security settings." },
        500,
      );
    }

    const hasVerifiedFactor = factorData.factors.some(
      (factor) => factor.status === "verified",
    );

    // 4. Require an AAL2 session when MFA is enrolled and verified.
    if (hasVerifiedFactor && claims.aal !== "aal2") {
      return jsonResponse(
        {
          error: "Additional authentication is required. Complete MFA verification and try again.",
          code: "MFA_REQUIRED",
        },
        403,
      );
    }

    // 5. Delete all files under this user's private Storage folder.
    const deletedFiles = await deleteUserFiles(admin, userId);

    // 6. Delete the user's records from all Pogo application tables.
    const deletedRows: Record<string, number> = {};

    for (const table of USER_TABLES) {
      const { data, error } = await admin
        .from(table)
        .delete()
        .eq("user_id", userId)
        .select("id");

      if (error) {
        throw new Error(
          `Could not clean table "${table}": ${error.message}`,
        );
      }

      deletedRows[table] = data?.length ?? 0;
    }

    // 7. Delete the Auth account last.
    const { error: deleteAuthError } =
      await admin.auth.admin.deleteUser(userId);

    if (deleteAuthError) {
      throw new Error(
        `Auth account deletion failed: ${deleteAuthError.message}`,
      );
    }

    console.log(
      `Account deletion completed for ${userId}. Files: ${deletedFiles}.`,
    );

    return jsonResponse({
      success: true,
      deletedFiles,
      deletedRows,
    });
  } catch (error) {
    console.error("Account deletion failed:", error);

    return jsonResponse(
      {
        error:
          "Account cleanup did not complete. Your account may still exist. Please try again. If the problem persists, contact support.",
      },
      500,
    );
  }
});
