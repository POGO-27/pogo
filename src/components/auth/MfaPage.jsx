import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ShieldCheck } from "lucide-react";

export function MfaPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [factor, setFactor] = useState(null);
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const currentUser = sessionData.session?.user || null;
      setUser(currentUser);

      if (!currentUser) {
        setFactor(null);
        return;
      }

      const { data, error: factorsError } =
        await supabase.auth.mfa.listFactors();

      if (factorsError) throw factorsError;

      const verifiedFactor = (data.totp || []).find(
        (item) => item.status === "verified",
      );

      setFactor(verifiedFactor || null);
    } catch (err) {
      setError(err.message || "Unable to load MFA settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function beginSetup() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data, error: enrollError } =
        await getSupabase().auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "Pogo authenticator",
        });

      if (enrollError) throw enrollError;

      setSetup({
        id: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
      setCode("");
      setMessage("Scan the QR code with your authenticator app.");
    } catch (err) {
      setError(err.message || "Could not start authenticator setup.");
    } finally {
      setBusy(false);
    }
  }

  async function verifySetup() {
    if (!setup || code.trim().length !== 6) {
      setError("Enter the six-digit code from your authenticator app.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const supabase = getSupabase();
      const { data: challenge, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId: setup.id });

      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: setup.id,
        challengeId: challenge.id,
        code: code.trim(),
      });

      if (verifyError) throw verifyError;

      setSetup(null);
      setCode("");
      setMessage("Authenticator app successfully enabled.");
      await load();
    } catch (err) {
      setError(err.message || "The code could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  async function disableMfa() {
    if (!factor) return;

    const confirmed = window.confirm(
      "Disable authenticator-app verification for your Pogo account?",
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: unenrollError } =
        await getSupabase().auth.mfa.unenroll({
          factorId: factor.id,
        });

      if (unenrollError) throw unenrollError;

      setMessage("Authenticator app disabled.");
      await load();
    } catch (err) {
      setError(err.message || "Could not disable MFA.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold">Two-factor authentication</h1>
          <p className="text-sm text-muted-foreground">
            Add an authenticator app as an extra layer of account security.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="rounded-lg bg-muted p-3 text-sm">
            {message}
          </p>
        )}

        {!user ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in to manage your security settings.
            </p>
            <Button asChild className="w-full">
              <Link to="/login">Go to login</Link>
            </Button>
          </div>
        ) : setup ? (
          <div className="space-y-4">
            <p className="text-sm">
              1. Scan this QR code using Google Authenticator, Microsoft
              Authenticator, or another TOTP-compatible app.
            </p>
            <div className="flex justify-center rounded-xl bg-white p-4">
              <img
                src={setup.qrCode}
                alt="Authenticator setup QR code"
                className="h-48 w-48"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">
                Or enter this setup key manually:
              </p>
              <code className="block break-all rounded-lg bg-muted p-3 text-sm">
                {setup.secret}
              </code>
            </div>
            <p className="text-sm">
              2. Enter the six-digit code shown in your authenticator app.
            </p>
            <Input
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              maxLength={6}
            />
            <Button
              className="w-full"
              disabled={busy || code.length !== 6}
              onClick={verifySetup}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Verify and enable
            </Button>
            <Button
              variant="outline"
              className="w-full"
              disabled={busy}
              onClick={() => {
                setSetup(null);
                setCode("");
                setMessage("");
              }}
            >
              Cancel setup
            </Button>
          </div>
        ) : factor ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-border p-4">
              <p className="font-medium">Authenticator app enabled</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your account has a verified authenticator factor.
              </p>
            </div>
            <Button
              variant="destructive"
              className="w-full"
              disabled={busy}
              onClick={disableMfa}
            >
              Disable authenticator app
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              No authenticator app is currently connected to your account.
            </p>
            <Button
              className="w-full"
              disabled={busy}
              onClick={beginSetup}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Set up authenticator app
            </Button>
          </div>
        )}

        <div className="border-t border-border pt-4 text-center">
          <Link to="/" className="text-sm text-primary hover:underline">
            Back to Pogo
          </Link>
        </div>
      </section>
    </main>
  );
}
