const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { useAuth } from "@/lib/AuthContext";

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user?.id) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await db.entities.Profile.filter({ created_by_id: user.id }, { limit: 1 });
      const rows = res?.items ?? res ?? [];
      if (rows.length) {
        setProfile(rows[0]);
      } else {
        const created = await db.entities.Profile.create({
          full_name: user.full_name || "",
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          onboarding_completed: false,
          onboarding_step: 0,
        });
        setProfile(created);
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.full_name]);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(
    async (patch) => {
      if (!profile?.id) return null;
      const next = await db.entities.Profile.update(profile.id, patch);
      setProfile((prev) => ({ ...prev, ...patch, ...(next || {}) }));
      return next;
    },
    [profile?.id],
  );

  const applyTheme = useCallback((value, reduceMotion) => {
    if (typeof document === "undefined") return;
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const dark = value === "dark" || (value === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.reduceMotion = reduceMotion ? "true" : "false";
  }, []);

  useEffect(() => {
    if (loading) return;
    const theme = profile?.theme || "light";
    applyTheme(theme, !!profile?.reduce_motion);
  }, [profile?.theme, profile?.reduce_motion, loading, applyTheme]);

  // Pogo's motion preference and visibility are read by CSS, so every mascot
  // instance follows the setting without each page passing props.
  useEffect(() => {
    if (loading || typeof document === "undefined") return;
    document.documentElement.dataset.pogoMotion = profile?.pogo_animations === false ? "off" : "on";
    document.documentElement.dataset.hidePogo = profile?.hide_pogo ? "true" : "false";
  }, [profile?.pogo_animations, profile?.hide_pogo, loading]);

  return (
    <ProfileContext.Provider value={{ profile, loading, save, reload: load }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside ProfileProvider");
  return ctx;
}