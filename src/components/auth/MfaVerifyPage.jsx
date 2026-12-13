import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { getSupabase } from "@/lib/supabase";
import { safeReturnTo } from "@/lib/authReturnTo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ShieldCheck } from "lucide-react";

export function MfaVerifyPage() {
  const [loading, setLoading] = useState(true);
  const [factorId, setFactorId] = useState(null);
  const [challengeId, setChallengeId] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const returnTo = safeReturnTo();

  useEffect(() => {
    let cancelled = false;

    async function prepare() {
      try {
        const supabase = getSupabase();
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!sessionData.session) {
          window.location.replace("/login");
          return;
        }

        const { data: assurance, error: assuranceError } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (assuranceError) throw assuranceError;

        if (assurance.currentLevel === "aal2") {
          window.location.replace(returnTo);
          return;
        }

        const { data: factors, error: factorsError } =
          await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const factor = (factors.totp || []).find(
          (item) => item.status === "verified",
        );

        if (!factor) {
          throw new Error(
            "No verified authenticator is connected. Sign in again or set one up in Security settings.",
          );
        }

        const { data: challenge, error: challengeError } =
          await supabase.auth.mfa.challenge({ factorId: factor.id });

        if (challengeError) throw challengeError;

        if (!cancelled) {
          setFactorId(factor.id);
          setChallengeId(challenge.id);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Unable to start verification.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    prepare();
    return () => {
      cancelled = true;
    };
  }, []);

  async function verify(event) {
    event.preventDefault();
    if (!factorId || !challengeId || code.length !== 6) return;

    setBusy(true);
    setError("");

    try {
      const { error: verifyError } = await getSupabase().auth.mfa.verify({
        factorId,
        challengeId,
        code,
      });

      if (verifyError) throw verifyError;
      window.location.replace(returnTo);
    } catch (err) {
      setError(err.message || "The verification code is incorrect.");
      setCode("");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold">Verify it's you</h1>
          <p className="text-sm text-muted-foreground">
            Enter the six-digit code from your authenticator app to continue.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        ) : (
          <form onSubmit={verify} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </p>
            )}

            {factorId && challengeId && (
              <>
                <Input
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  className="h-12 text-center text-lg tracking-[0.4em]"
                  autoFocus
                  required
                />
                <Button className="w-full" type="submit" disabled={busy || code.length !== 6}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Verify and continue
                </Button>
              </>
            )}
          </form>
        )}

        <div className="border-t border-border pt-4 text-center">
          <Link to="/login" className="text-sm text-primary hover:underline">
            Return to login
          </Link>
        </div>
      </section>
    </main>
  );
}
