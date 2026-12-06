import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail, ShieldCheck, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmailAnalysisResultView } from "@/components/common/EmailAnalysisResultView";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { analyzeEmail } from "@/lib/api-client";

const emailFormSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, "Email subject is required.")
    .max(300, "Subject cannot exceed 300 characters."),
  senderEmail: z
    .string()
    .trim()
    .email("Enter a valid sender email address (e.g. alerts@example.com)."),
  displayName: z.string().trim().max(150).optional(),
  replyTo: z
    .string()
    .trim()
    .email("Enter a valid Reply-To email address.")
    .optional(),
  body: z
    .string()
    .trim()
    .min(10, "Email body must be at least 10 characters.")
    .max(15000, "Email body cannot exceed 15,000 characters."),
  rawHeaders: z.string().trim().max(15000).optional(),
});

const SAMPLE_PHISHING_EMAIL = {
  displayName: "PayPal Security Team",
  senderEmail: "security-notice@external-alerts.example",
  replyTo: "claim-desk@gmail.com",
  subject: "URGENT: Your PayPal account will be suspended in 12 hours",
  rawHeaders:
    "Authentication-Results: mx.example.org; spf=fail smtp.mailfrom=external-alerts.example; dkim=fail; dmarc=fail",
  body: "Dear Customer, unauthorized activity was detected. Confirm your password and bank account number within 12 hours at https://paypal-security-verify.example.net/login to avoid permanent suspension.",
};

const SAMPLE_SAFE_EMAIL = {
  displayName: "Chase Alerts",
  senderEmail: "no-reply@chase.com",
  replyTo: "",
  subject: "Your monthly checking statement is ready",
  rawHeaders:
    "Authentication-Results: mx.example.org; spf=pass smtp.mailfrom=chase.com; dkim=pass; dmarc=pass",
  body: "Hello, your monthly checking statement is now available at https://www.chase.com. For your security, Chase will never ask you to share your OTP or password.",
};

export function EmailAnalyzerPage() {
  const [displayName, setDisplayName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [rawHeaders, setRawHeaders] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: analyzeEmail,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      void queryClient.invalidateQueries({ queryKey: ["scans"] });
    },
  });

  function buildPayload() {
    return emailFormSchema.safeParse({
      subject,
      senderEmail,
      displayName: displayName.trim() || undefined,
      replyTo: replyTo.trim() || undefined,
      body,
      rawHeaders: rawHeaders.trim() || undefined,
    });
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = buildPayload();
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Invalid email fields.");
      return;
    }
    setValidationError(null);
    mutation.mutate(parsed.data);
  }

  function handleReset() {
    setDisplayName("");
    setSenderEmail("");
    setReplyTo("");
    setSubject("");
    setBody("");
    setRawHeaders("");
    setValidationError(null);
    mutation.reset();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email Analyzer"
        description="Evaluate sender identity, SPF/DKIM/DMARC headers, embedded links, and email body content for phishing and BEC."
        badge="Hybrid Email Analysis"
        badgeVariant="default"
        actions={
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            Clear Workspace
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <DashboardCard
          title="Email Input"
          description="Paste email content and optional raw headers (never fetches embedded links)."
          icon={<Mail className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-2"
          headerAction={
            <Badge variant="neutral" className="font-mono">
              POST /api/v1/emails/analyze
            </Badge>
          }
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="email-display-name"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Display Name (Optional)
                </label>
                <Input
                  id="email-display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. PayPal Security"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="email-sender"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Sender Email <span className="text-cyber-red">*</span>
                </label>
                <Input
                  id="email-sender"
                  type="email"
                  value={senderEmail}
                  onChange={(e) => {
                    setSenderEmail(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="alerts@example.com"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="email-reply-to"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Reply-To Address (Optional)
                </label>
                <Input
                  id="email-reply-to"
                  type="email"
                  value={replyTo}
                  onChange={(e) => {
                    setReplyTo(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="reply@example.com"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="email-subject"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Subject <span className="text-cyber-red">*</span>
                </label>
                <Input
                  id="email-subject"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Email subject line"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="email-body"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Email Body <span className="text-cyber-red">*</span>
                </label>
                <span className="font-mono text-[11px] text-foreground-muted">
                  {body.length} / 15000
                </span>
              </div>
              <Textarea
                id="email-body"
                rows={5}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste the email body content here..."
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="email-headers"
                className="text-xs font-medium text-foreground-secondary"
              >
                Raw Email Headers (Optional — SPF/DKIM/DMARC)
              </label>
              <Textarea
                id="email-headers"
                rows={3}
                value={rawHeaders}
                onChange={(e) => setRawHeaders(e.target.value)}
                placeholder="Authentication-Results: ... spf=pass dkim=pass dmarc=pass"
                className="min-h-[80px] font-mono text-xs"
              />
            </div>

            {validationError ? <p className="text-xs text-cyber-red">{validationError}</p> : null}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDisplayName(SAMPLE_PHISHING_EMAIL.displayName);
                  setSenderEmail(SAMPLE_PHISHING_EMAIL.senderEmail);
                  setReplyTo(SAMPLE_PHISHING_EMAIL.replyTo);
                  setSubject(SAMPLE_PHISHING_EMAIL.subject);
                  setRawHeaders(SAMPLE_PHISHING_EMAIL.rawHeaders);
                  setBody(SAMPLE_PHISHING_EMAIL.body);
                  setValidationError(null);
                  mutation.reset();
                }}
              >
                <Sparkles className="h-3.5 w-3.5 text-cyber-cyan" aria-hidden="true" />
                Load Phishing Sample
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setDisplayName(SAMPLE_SAFE_EMAIL.displayName);
                  setSenderEmail(SAMPLE_SAFE_EMAIL.senderEmail);
                  setReplyTo(SAMPLE_SAFE_EMAIL.replyTo);
                  setSubject(SAMPLE_SAFE_EMAIL.subject);
                  setRawHeaders(SAMPLE_SAFE_EMAIL.rawHeaders);
                  setBody(SAMPLE_SAFE_EMAIL.body);
                  setValidationError(null);
                  mutation.reset();
                }}
              >
                Load Safe Sample
              </Button>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                Clear
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Analyzing..." : "Analyze Email"}
              </Button>
            </div>
          </form>
        </DashboardCard>

        <DashboardCard
          title="Email Security Assessment"
          description="Sender spoofing, authentication headers, and hybrid risk breakdown."
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-3"
          headerAction={
            mutation.isPending ? (
              <Badge variant="warning" className="font-mono">
                ANALYZING
              </Badge>
            ) : mutation.isError ? (
              <Badge variant="danger" className="font-mono">
                ERROR
              </Badge>
            ) : mutation.isSuccess ? (
              <Badge variant="success" className="font-mono">
                {mutation.data.analysisMode === "hybrid" ? "HYBRID AI" : "FALLBACK"}
              </Badge>
            ) : (
              <Badge variant="neutral" className="font-mono">
                READY
              </Badge>
            )
          }
        >
          {mutation.isPending ? (
            <LoadingState
              label="Running hybrid email analysis..."
              detail="Inspecting sender metadata, authentication headers, links, and Gemini contextual signals."
            />
          ) : mutation.isError ? (
            <ErrorState
              title="Email Analysis Failed"
              message={
                mutation.error instanceof Error
                  ? mutation.error.message
                  : "Unable to complete email analysis."
              }
              onRetry={() => {
                const parsed = buildPayload();
                if (parsed.success) {
                  mutation.mutate(parsed.data);
                }
              }}
            />
          ) : mutation.isSuccess ? (
            <EmailAnalysisResultView result={mutation.data} />
          ) : (
            <EmptyState
              title="Ready to Analyze Email"
              description="Fill in the email details on the left and click Analyze Email to inspect spoofing, authentication headers, and phishing indicators."
            />
          )}
        </DashboardCard>
      </div>
    </div>
  );
}
