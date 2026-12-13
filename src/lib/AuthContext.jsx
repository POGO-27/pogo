import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo } from "react";
import { getSupabase } from "@/lib/supabase";
import { currentUrl } from "@/lib/authReturnTo";

export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    const { data, error } = await getSupabase().auth.getSession();
    if (error) throw error;
    const authUser = data.session?.user ?? null;
    return {
      user: authUser ? {
        id: authUser.id,
        email: authUser.email,
        full_name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || "",
        ...authUser.user_metadata,
      } : null,
      error: null,
    };
  },
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  useEffect(() => {
    const { data: listener } = getSupabase().auth.onAuthStateChange(() => {
      queryClient.invalidateQueries({ queryKey: authQuery.queryKey });
    });
    return () => listener.subscription.unsubscribe();
  }, [queryClient]);

  const value = useMemo(() => ({
    user: data?.user ?? null,
    isAuthenticated: !!data?.user,
    isLoadingAuth: isPending,
    authError: error ? { type: "unknown", message: error.message } : null,
    refresh: () => queryClient.invalidateQueries({ queryKey: authQuery.queryKey }),
    logout: async () => {
      await getSupabase().auth.signOut();
      queryClient.setQueryData(authQuery.queryKey, { user: null, error: null });
      window.location.href = "/login";
    },
    navigateToLogin: () => {
      window.location.href = `/login?returnTo=${encodeURIComponent(currentUrl())}`;
    },
  }), [data, error, isPending, queryClient]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
