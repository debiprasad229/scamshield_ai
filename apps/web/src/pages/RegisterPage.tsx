import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AuthCardShell } from "@/components/common/AuthCardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { mapFirebaseAuthError } from "@/lib/firebase";

const registerSchema = z
  .object({
    displayName: z.string().trim().max(80, "Display name must be under 80 characters.").optional(),
    email: z.string().trim().email("Enter a valid email address."),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function RegisterPage() {
  const { user, loading, isFirebaseConfigured, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = registerSchema.safeParse({
      displayName: displayName.trim() || undefined,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Invalid registration details.");
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      await register(parsed.data.email, parsed.data.password, parsed.data.displayName);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCardShell
      title="Create your ScamShield AI account"
      subtitle="Register with Firebase Authentication to save scan history and view personal telemetry."
    >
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
          <label htmlFor="reg-name" className="text-xs font-medium text-foreground-secondary">
            Display Name (Optional)
          </label>
          <Input
            id="reg-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Alex Morgan"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="text-xs font-medium text-foreground-secondary">
            Email Address
          </label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-password" className="text-xs font-medium text-foreground-secondary">
            Password
          </label>
          <Input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-confirm" className="text-xs font-medium text-foreground-secondary">
            Confirm Password
          </label>
          <Input
            id="reg-confirm"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={submitting || !isFirebaseConfigured}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Creating account..." : "Create Account"}
        </Button>
      </form>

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
        onClick={() => {
          setErrorMessage(null);
          setSubmitting(true);
          void loginWithGoogle()
            .then(() => navigate("/dashboard", { replace: true }))
            .catch((err) => setErrorMessage(mapFirebaseAuthError(err)))
            .finally(() => setSubmitting(false));
        }}
      >
        Sign up with Google
      </Button>

      <p className="mt-6 text-center text-xs text-foreground-secondary">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-cyber-cyan hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCardShell>
  );
}
