import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ALLOWED_IMAGE_MIME_TYPES } from "@scamshield/shared";
import { Image, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { ImageAnalysisResultView } from "@/components/common/ImageAnalysisResultView";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { analyzeScreenshot } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ScreenshotAnalyzerPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: analyzeScreenshot,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      void queryClient.invalidateQueries({ queryKey: ["scans"] });
    },
  });

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleSelectFile(file: File | undefined) {
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      setFieldError("Unsupported image format. Upload PNG, JPEG, or WebP screenshots only.");
      return;
    }

    if (file.size === 0) {
      setFieldError("Uploaded image file is empty.");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setFieldError("File exceeds the 5 MB upload limit.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFieldError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    mutation.reset();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    handleSelectFile(e.target.files?.[0]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    handleSelectFile(e.dataTransfer.files[0]);
  }

  function handleReset() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setFieldError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    mutation.reset();
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedFile) {
      setFieldError("Select or drop a PNG, JPEG, or WebP screenshot before analyzing.");
      return;
    }
    setFieldError(null);
    mutation.mutate(selectedFile);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Screenshot Analyzer"
        description="Upload screenshots of suspicious payment receipts, chats, or security alerts for OCR text extraction, deterministic checks, and Gemini Vision analysis."
        badge="OCR + Gemini Vision"
        badgeVariant="default"
        actions={
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            Clear Workspace
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <DashboardCard
          title="Screenshot Upload"
          description="PNG, JPEG, or WebP up to 5 MB (processed temporarily and deleted immediately)."
          icon={<Image className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-2"
          headerAction={
            <Badge variant="neutral" className="font-mono">
              POST /api/v1/images/analyze
            </Badge>
          }
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors",
                isDragging
                  ? "border-cyber-cyan bg-cyber-cyan/10"
                  : "border-border bg-surface/60 hover:border-border-accent",
              )}
            >
              <input
                ref={inputRef}
                id="screenshot-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />

              {!previewUrl ? (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface-elevated text-cyber-cyan">
                    <UploadCloud className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-foreground">
                    Drag and drop a screenshot here
                  </p>
                  <p className="mt-1 text-xs text-foreground-secondary">
                    PNG, JPG, or WebP up to 5 MB
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    onClick={() => inputRef.current?.click()}
                  >
                    Choose Image File
                  </Button>
                </>
              ) : (
                <div className="w-full space-y-3">
                  <div className="overflow-hidden rounded-md border border-border bg-canvas">
                    <img
                      src={previewUrl}
                      alt={selectedFile?.name ?? "Uploaded screenshot preview"}
                      className="mx-auto max-h-72 w-auto object-contain"
                    />
                  </div>
                  {selectedFile ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs">
                      <span className="truncate font-mono text-foreground">{selectedFile.name}</span>
                      <span className="font-mono text-foreground-secondary">
                        {selectedFile.type} · {formatFileSize(selectedFile.size)}
                      </span>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {fieldError ? <p className="text-xs text-cyber-red">{fieldError}</p> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => inputRef.current?.click()}
              >
                {selectedFile ? "Replace Image" : "Browse Files"}
              </Button>

              <div className="flex items-center gap-2">
                {selectedFile ? (
                  <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                ) : null}
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? "Analyzing..." : "Analyze Screenshot"}
                </Button>
              </div>
            </div>
          </form>
        </DashboardCard>

        <DashboardCard
          title="Screenshot Security Assessment"
          description="OCR text extraction, visual AI analysis, and combined risk assessment."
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
              label="Running OCR and visual scam analysis..."
              detail="Validating image signature, extracting visible text, and running hybrid risk checks."
            />
          ) : mutation.isError ? (
            <ErrorState
              title="Screenshot Analysis Failed"
              message={
                mutation.error instanceof Error
                  ? mutation.error.message
                  : "Unable to complete screenshot analysis."
              }
              onRetry={() => {
                if (selectedFile) {
                  mutation.mutate(selectedFile);
                }
              }}
            />
          ) : mutation.isSuccess ? (
            <ImageAnalysisResultView result={mutation.data} />
          ) : (
            <EmptyState
              title="Ready to Analyze Screenshot"
              description="Upload a PNG, JPEG, or WebP screenshot on the left and click Analyze Screenshot to extract text and evaluate visual scam signals."
            />
          )}
        </DashboardCard>
      </div>
    </div>
  );
}
