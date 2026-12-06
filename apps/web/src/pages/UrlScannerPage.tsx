import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link2, ShieldCheck, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { UrlAnalysisResultView } from "@/components/common/UrlAnalysisResultView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { analyzeUrl } from "@/lib/api-client";

const urlFormSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Enter a URL to analyze.")
    .max(2048, "URL must not exceed 2,048 characters.")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return (
          (parsed.protocol === "http:" || parsed.protocol === "https:") &&
          parsed.hostname.length > 0
        );
      } catch {
        return false;
      }
    }, "Enter a valid http:// or https:// URL."),
  sourceNote: z
    .string()
    .trim()
    .max(200, "Source note must be under 200 characters.")
    .optional(),
});

const SAMPLE_PHISHING_URL = "https://secure-verify-chase-alerts.example.net/login?session=verify";
const SAMPLE_SAFE_URL = "https://www.chase.com";

export function UrlScannerPage() {
  const [url, setUrl] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: analyzeUrl,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      void queryClient.invalidateQueries({ queryKey: ["scans"] });
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = urlFormSchema.safeParse({
      url,
      sourceNote: sourceNote.trim() ? sourceNote.trim() : undefined,
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Invalid URL input.");
      return;
    }

    setValidationError(null);
    mutation.mutate(parsed.data);
  }

  function handleReset() {
    setUrl("");
    setSourceNote("");
    setValidationError(null);
    mutation.reset();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="URL Scanner"
        description="Inspect suspicious web links, lookalike domains, and phishing URL structures safely without visiting the target website."
        badge="SSRF-Protected Hybrid Scan"
        badgeVariant="default"
        actions={
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            Clear Workspace
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <DashboardCard
          title="URL Input"
          description="Submit an http:// or https:// URL for static, reputation, and Gemini AI inspection."
          icon={<Link2 className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-2"
          headerAction={
            <Badge variant="neutral" className="font-mono">
              POST /api/v1/urls/analyze
            </Badge>
          }
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="url-target" className="text-xs font-medium text-foreground-secondary">
                Target URL <span className="text-cyber-red">*</span>
              </label>
              <Input
                id="url-target"
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="https://example.com/verify-account"
                className="font-mono text-xs"
                aria-invalid={validationError ? "true" : "false"}
              />
              {validationError ? (
                <p className="text-xs text-cyber-red">{validationError}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="url-context"
                className="text-xs font-medium text-foreground-secondary"
              >
                Where Was This Link Found? (Optional)
              </label>
              <Input
                id="url-context"
                value={sourceNote}
                onChange={(e) => setSourceNote(e.target.value)}
                placeholder="e.g. Received inside an unexpected billing email"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setUrl(SAMPLE_PHISHING_URL);
                  setSourceNote("Received in SMS alert");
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
                  setUrl(SAMPLE_SAFE_URL);
                  setSourceNote("Official bookmark");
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
                {mutation.isPending ? "Analyzing..." : "Analyze URL"}
              </Button>
            </div>
          </form>
        </DashboardCard>

        <DashboardCard
          title="URL Security Assessment"
          description="Domain structure, reputation status, and hybrid risk breakdown."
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
              label="Running SSRF-safe URL analysis..."
              detail="Inspecting URL structure, optional reputation feed, and Gemini contextual signals."
            />
          ) : mutation.isError ? (
            <ErrorState
              title="URL Analysis Failed"
              message={
                mutation.error instanceof Error
                  ? mutation.error.message
                  : "Unable to complete URL analysis."
              }
              onRetry={() => {
                const parsed = urlFormSchema.safeParse({
                  url,
                  sourceNote: sourceNote.trim() ? sourceNote.trim() : undefined,
                });
                if (parsed.success) {
                  mutation.mutate(parsed.data);
                }
              }}
            />
          ) : mutation.isSuccess ? (
            <UrlAnalysisResultView result={mutation.data} />
          ) : (
            <EmptyState
              title="Ready to Analyze URL"
              description="Enter a link on the left and click Analyze URL. ScamShield AI inspects the URL safely without visiting the destination website."
            />
          )}
        </DashboardCard>
      </div>
    </div>
  );
}
