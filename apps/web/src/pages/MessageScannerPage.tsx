import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquareWarning, ShieldCheck, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { DashboardCard } from "@/components/common/DashboardCard";
import { DetectionResultView } from "@/components/common/DetectionResultView";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { analyzeMessage } from "@/lib/api-client";

const messageFormSchema = z.object({
  sender: z.string().trim().max(120, "Sender handle must be under 120 characters.").optional(),
  text: z
    .string()
    .trim()
    .min(5, "Enter at least 5 characters of message text to analyze.")
    .max(4000, "Message content cannot exceed 4,000 characters."),
});

const SAMPLE_SCAM_MESSAGE =
  "URGENT: Your Chase account will be suspended within 12 hours due to unauthorized login detected. Reply with your OTP verification code and confirm your password at https://chase-verify-alerts.example.net/login";

const SAMPLE_SAFE_MESSAGE =
  "Chase Alert: Your monthly checking statement is ready at https://www.chase.com. For your security, never share your OTP or password with anyone.";

export function MessageScannerPage() {
  const [sender, setSender] = useState("");
  const [text, setText] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: analyzeMessage,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      void queryClient.invalidateQueries({ queryKey: ["scans"] });
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = messageFormSchema.safeParse({
      sender: sender.trim() ? sender.trim() : undefined,
      text,
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Invalid message input.");
      return;
    }

    setValidationError(null);
    mutation.mutate(parsed.data);
  }

  function handleReset() {
    setSender("");
    setText("");
    setValidationError(null);
    mutation.reset();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Message Scanner"
        description="Analyze SMS, WhatsApp, Telegram, and social messages using ScamShield AI's hybrid deterministic and Gemini contextual engine."
        badge="Hybrid AI Active"
        badgeVariant="default"
        actions={
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            Clear Workspace
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <DashboardCard
          title="Message Input"
          description="Submit untrusted message text for hybrid risk assessment."
          icon={<MessageSquareWarning className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-2"
          headerAction={
            <Badge variant="neutral" className="font-mono">
              POST /api/v1/messages/analyze
            </Badge>
          }
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="message-sender"
                className="text-xs font-medium text-foreground-secondary"
              >
                Sender Phone or Handle (Optional)
              </label>
              <Input
                id="message-sender"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="e.g. +1-555-0192 or @support_desk"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="message-content"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Message Content <span className="text-cyber-red">*</span>
                </label>
                <span className="font-mono text-[11px] text-foreground-muted">
                  {text.length} / 4000
                </span>
              </div>
              <Textarea
                id="message-content"
                rows={7}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste suspicious SMS, WhatsApp, or direct message text here..."
                aria-invalid={validationError ? "true" : "false"}
              />
              {validationError ? (
                <p className="text-xs text-cyber-red">{validationError}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSender("+1-800-555-0144");
                  setText(SAMPLE_SCAM_MESSAGE);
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
                  setSender("CHASE");
                  setText(SAMPLE_SAFE_MESSAGE);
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
                {mutation.isPending ? "Analyzing..." : "Analyze Message"}
              </Button>
            </div>
          </form>
        </DashboardCard>

        <DashboardCard
          title="Detection Assessment"
          description="Explainable risk score, detected indicators, and safety guidance."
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
              label="Running hybrid scam analysis..."
              detail="Evaluating deterministic rules and Gemini contextual signals."
            />
          ) : mutation.isError ? (
            <ErrorState
              title="Message Analysis Failed"
              message={
                mutation.error instanceof Error
                  ? mutation.error.message
                  : "Unable to complete message analysis."
              }
              onRetry={() => {
                const parsed = messageFormSchema.safeParse({
                  sender: sender.trim() ? sender.trim() : undefined,
                  text,
                });
                if (parsed.success) {
                  mutation.mutate(parsed.data);
                }
              }}
            />
          ) : mutation.isSuccess ? (
            <DetectionResultView result={mutation.data} />
          ) : (
            <EmptyState
              title="Ready to Analyze Message"
              description="Paste a message on the left and click Analyze Message to run deterministic + Gemini AI detection."
            />
          )}
        </DashboardCard>
      </div>
    </div>
  );
}
