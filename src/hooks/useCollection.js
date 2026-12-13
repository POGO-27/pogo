const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Small data helper around one entity, scoped by the platform's row rules to the
 * signed-in user's own records.
 */
export default function useCollection(entityName, query = {}, options = {}) {
  const { sort = "-created_date", limit = 200, enabled = true } = options;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const queryKey = useMemo(() => JSON.stringify(query), [query]);

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const parsed = JSON.parse(queryKey);
      const res = await db.entities[entityName].filter(parsed, { sort, limit });
      setItems(res?.items ?? res ?? []);
    } finally {
      setLoading(false);
    }
  }, [entityName, queryKey, sort, limit, enabled]);

  useEffect(() => {
    load();
  }, [load]);

  // A record created elsewhere (the guided tour, for example) can ask every
  // mounted collection to refresh.
  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener("pogo:refresh", onRefresh);
    return () => window.removeEventListener("pogo:refresh", onRefresh);
  }, [load]);

  const create = useCallback(
    async (data) => {
      const record = await db.entities[entityName].create(data);
      await load();
      return record;
    },
    [entityName, load],
  );

  const update = useCallback(
    async (id, data) => {
      const record = await db.entities[entityName].update(id, data);
      await load();
      return record;
    },
    [entityName, load],
  );

  const remove = useCallback(
    async (id) => {
      await db.entities[entityName].delete(id);
      await load();
    },
    [entityName, load],
  );

  return { items, loading, reload: load, create, update, remove };
}