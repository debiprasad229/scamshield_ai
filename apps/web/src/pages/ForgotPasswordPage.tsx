import { CheckCircle2, KeyRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { AuthCardShell } from "@/components/common/AuthCardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { mapFirebaseAuthError } from "@/lib/firebase";

const resetSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export function ForgotPasswordPage() {
  const { isFirebaseConfigured, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = resetSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Enter a valid email.");
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      await resetPassword(parsed.data.email);
      setSent(true);
    } catch (error) {
      setErrorMessage(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCardShell
      title="Reset your password"
      subtitle="We will send a password reset link via Firebase Authentication."
    >
      {errorMessage ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-cyber-red/40 bg-cyber-red/10 px-3 py-2.5 text-xs text-cyber-red"
        >
          {errorMessage}
        </div>
      ) : null}

      {sent ? (
        <div className="space-y-4 rounded-lg border border-cyber-emerald/35 bg-cyber-emerald/10 p-4 text-xs text-foreground-secondary">
          <div className="flex items-center gap-2 font-semibold text-cyber-emerald">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Password reset email sent</span>
          </div>
          <p>
            If an account exists for <span className="font-mono text-foreground">{email}</span>,
            check your inbox for instructions to reset your password.
          </p>
          <Button asChild variant="secondary" className="w-full">
            <Link to="/login">Return to Sign In</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="text-xs font-medium text-foreground-secondary">
              Account Email
            </label>
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={submitting || !isFirebaseConfigured}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Sending link..." : "Send Reset Link"}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-xs text-foreground-secondary">
        Remembered your password?{" "}
        <Link to="/login" className="font-medium text-cyber-cyan hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCardShell>
  );
}
