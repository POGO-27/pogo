import { getSupabase } from "@/lib/supabase";

export const TABLES = {
  AppNotification: "app_notifications",
  Bill: "bills",
  CalendarEvent: "calendar_events",
  DayPlan: "day_plans",
  Document: "documents",
  EmailLog: "email_logs",
  FocusSession: "focus_sessions",
  Goal: "goals",
  Habit: "habits",
  HabitLog: "habit_logs",
  List: "lists",
  Note: "notes",
  Occasion: "occasions",
  Profile: "profiles",
  Project: "projects",
  ShoppingItem: "shopping_items",
  ShoppingList: "shopping_lists",
  Task: "tasks",
  Trip: "trips",
  WishlistItem: "wishlist_items",
};

function unwrap(row) {
  if (!row) return null;

  return {
    ...(row.data || {}),
    id: row.id,
    user_id: row.user_id,
    created_by_id: row.user_id,
    created_date: row.created_at,
    updated_date: row.updated_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function currentUserId() {
  const { data, error } = await getSupabase().auth.getUser();

  if (error) throw error;
  if (!data.user) {
    throw new Error("You must be signed in to access planner data.");
  }

  return data.user.id;
}

function fieldColumn(field) {
  if (field === "id") return "id";
  if (field === "user_id" || field === "created_by_id") return "user_id";
  return `data->>${field}`;
}

function applyFilters(builder, query = {}) {
  for (const [field, condition] of Object.entries(query || {})) {
    const column = fieldColumn(field);
    const isTopLevel = field === "id" || field === "user_id" || field === "created_by_id";

    if (condition && typeof condition === "object" && !Array.isArray(condition)) {
      for (const [operator, value] of Object.entries(condition)) {
        const val = value == null ? null : String(value);

        switch (operator) {
          case "$ne":
            builder = value == null
              ? builder.not(column, "is", null)
              : builder.filter(column, "neq", val);
            break;
          case "$in":
            builder = builder.in(column, (value || []).map(String));
            break;
          case "$nin": {
            const list = (value || [])
              .map((item) => `"${String(item).replace(/"/g, '\\"')}"`)
              .join(",");
            builder = builder.not(column, "in", `(${list})`);
            break;
          }
          case "$gte":
          case "$gt":
          case "$lte":
          case "$lt":
          case "$eq":
            builder = value == null
              ? builder.is(column, null)
              : builder.filter(column, operator.slice(1), val);
            break;
          case "$exists":
            builder = value
              ? builder.not(column, "is", null)
              : builder.is(column, null);
            break;
          case "$contains":
            builder = builder.contains("data", { [field]: value });
            break;
          default:
            throw new Error(`Unsupported database query operator: ${operator}`);
        }
      }
    } else if (isTopLevel) {
      builder = builder.eq(column, condition);
    } else {
      builder = builder.contains("data", { [field]: condition });
    }
  }

  return builder;
}

function applySort(builder, sort) {
  if (!sort) return builder;

  const descending = sort.startsWith("-");
  const field = descending ? sort.slice(1) : sort;

  if (field === "created_date" || field === "created_at") {
    return builder.order("created_at", { ascending: !descending });
  }

  if (field === "updated_date" || field === "updated_at") {
    return builder.order("updated_at", { ascending: !descending });
  }

  return builder.order(`data->>${field}`, { ascending: !descending });
}

function entity(tableName) {
  return {
    async filter(query = {}, options = {}) {
      const userId = await currentUserId();

      let request = getSupabase()
        .from(tableName)
        .select("*")
        .eq("user_id", userId);

      request = applyFilters(request, query);
      request = applySort(request, options.sort);

      if (options.limit != null) {
        request = request.limit(options.limit);
      }

      const { data, error } = await request;
      if (error) throw error;

      return (data || []).map(unwrap);
    },

    async list(options = {}) {
      return this.filter({}, options);
    },

    async get(id) {
      const userId = await currentUserId();

      const { data, error } = await getSupabase()
        .from(tableName)
        .select("*")
        .eq("id", id)
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      return unwrap(data);
    },

    async create(values) {
      const userId = await currentUserId();

      const {
        id,
        user_id,
        created_by_id,
        created_date,
        updated_date,
        created_at,
        updated_at,
        ...data
      } = values;

      const { data: row, error } = await getSupabase()
        .from(tableName)
        .insert({ user_id: userId, data })
        .select("*")
        .single();

      if (error) throw error;
      return unwrap(row);
    },

    async update(id, patch) {
      const userId = await currentUserId();
      const existing = await this.get(id);

      if (!existing) {
        throw new Error("Record not found or access denied.");
      }

      const merged = { ...existing, ...patch };

      for (const key of [
        "id",
        "user_id",
        "created_by_id",
        "created_date",
        "updated_date",
        "created_at",
        "updated_at",
      ]) {
        delete merged[key];
      }

      const { data: row, error } = await getSupabase()
        .from(tableName)
        .update({
          data: merged,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (error) throw error;
      return unwrap(row);
    },

    async delete(id) {
      const userId = await currentUserId();

      const { error } = await getSupabase()
        .from(tableName)
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) throw error;
      return { id };
    },

    async deleteMany(query = {}) {
      const records = await this.filter(query);
      if (!records.length) return { count: 0 };

      const userId = await currentUserId();

      const { error } = await getSupabase()
        .from(tableName)
        .delete()
        .eq("user_id", userId)
        .in("id", records.map((record) => record.id));

      if (error) throw error;
      return { count: records.length };
    },

    async bulkCreate(records = []) {
      return Promise.all(records.map((record) => this.create(record)));
    },

    async bulkUpdate(records = []) {
      return Promise.all(
        records.map(({ id, ...patch }) => this.update(id, patch)),
      );
    },
  };
}

export const db = {
  entities: new Proxy(
    {},
    {
      get(_target, name) {
        const tableName = TABLES[name];
        if (!tableName) {
          throw new Error(`Unknown planner entity: ${String(name)}`);
        }
        return entity(tableName);
      },
    },
  ),
};

export default db;
