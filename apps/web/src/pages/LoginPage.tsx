import { AlertTriangle, LogIn, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AuthCardShell } from "@/components/common/AuthCardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { mapFirebaseAuthError } from "@/lib/firebase";

const DEMO_EMAIL = "demo@scamshield.ai";
const DEMO_PASSWORD = "DemoUser!2026";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export function LoginPage() {
  const { user, loading, isFirebaseConfigured, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!loading && user) {
    return <Navigate to={fromPath} replace />;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Invalid login credentials.");
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      navigate(fromPath, { replace: true });
    } catch (error) {
      setErrorMessage(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(fromPath, { replace: true });
    } catch (error) {
      setErrorMessage(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  function handleFillDemo() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrorMessage(null);
  }

  async function handleDemoLogin() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      navigate(fromPath, { replace: true });
    } catch (error) {
      setErrorMessage(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCardShell
      title="Sign in to ScamShield AI"
      subtitle="Access your protected dashboard, scan history, and hybrid detection tools."
    >
      {!isFirebaseConfigured ? (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-cyber-amber/40 bg-cyber-amber/10 p-3 text-xs text-foreground-secondary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-cyber-amber" aria-hidden="true" />
          <p>
            Firebase client configuration (`VITE_FIREBASE_*`) is not set in `apps/web/.env`.
            Configure your Firebase Web App credentials to sign in.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-cyber-red/40 bg-cyber-red/10 px-3 py-2.5 text-xs text-cyber-red"
        >
          {errorMessage}
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-xs font-medium text-foreground-secondary">
            Email Address
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-medium text-foreground-secondary"
            >
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-cyber-cyan hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={submitting || !isFirebaseConfigured}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      <div className="mt-4 rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/5 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-semibold text-cyber-cyan">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Demo Login Credentials
          </span>
          <span className="text-[11px] text-foreground-muted">Shared demo account</span>
        </div>
        <div className="mt-2 space-y-0.5 font-mono text-[11px] text-foreground-secondary">
          <p>Email: {DEMO_EMAIL}</p>
          <p>Password: {DEMO_PASSWORD}</p>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleFillDemo}
            disabled={submitting}
          >
            Fill Credentials
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleDemoLogin()}
            disabled={submitting || !isFirebaseConfigured}
          >
            One-Click Demo Sign In
          </Button>
        </div>
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-foreground-muted">
        <span className="h-[1px] flex-1 bg-border" />
        <span>OR</span>
        <span className="h-[1px] flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={submitting || !isFirebaseConfigured}
        onClick={() => void handleGoogleLogin()}
      >
        Continue with Google
      </Button>

      <p className="mt-6 text-center text-xs text-foreground-secondary">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="font-medium text-cyber-cyan hover:underline">
          Create account
        </Link>
      </p>
    </AuthCardShell>
  );
}
