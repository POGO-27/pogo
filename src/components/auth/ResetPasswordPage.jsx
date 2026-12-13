import { Link } from "@tanstack/react-router";
import { AlertTriangle, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabase } from "@/lib/supabase";

export function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    getSupabase().auth.getSession().then(({ data, error }) => {
      setReady(Boolean(data.session) && !error);
    });
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.updateUser({ password });
      if (error) throw error;
      setComplete(true);
    } catch (err) {
      setError(err.message || "Unable to update password. Request a new reset link.");
    } finally {
      setBusy(false);
    }
  }

  if (complete) {
    return (
      <AuthLayout title="Password updated" subtitle="Your new password is ready to use">
        <Link to="/login" className="block text-center font-medium text-primary hover:underline">Continue to sign in</Link>
      </AuthLayout>
    );
  }

  if (!ready) {
    return (
      <AuthLayout title="Invalid or expired link" subtitle="This password reset link is no longer valid">
        <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <Link to="/forgot-password" className="block text-center font-medium text-primary hover:underline">Request a new reset link</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="New password" subtitle="Enter your new password below">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-password">New password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="reset-password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-confirm">Confirm password</Label>
          <Input id="reset-confirm" type="password" autoComplete="new-password" placeholder="Re-enter your password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        <SubmitButton busy={busy} busyLabel="Updating...">Update password</SubmitButton>
      </form>
    </AuthLayout>
  );
}
