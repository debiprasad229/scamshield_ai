import type { AwarenessCategory, AwarenessGuide } from "@scamshield/shared";
import { AWARENESS_CATEGORIES } from "@scamshield/shared";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckSquare,
  FileWarning,
  LifeBuoy,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SAFETY_HYGIENE_CHECKLIST } from "@/data/mock/prevention";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<AwarenessCategory, string> = {
  phishing: "Phishing",
  upi_payment_fraud: "UPI & Payment Fraud",
  job_scams: "Job Scams",
  investment_scams: "Investment Scams",
  impersonation: "Impersonation",
  otp_scams: "OTP Scams",
  fake_websites: "Fake Websites",
};

const SEVERITY_BADGE: Record<AwarenessGuide["severity"], "warning" | "danger"> = {
  medium: "warning",
  high: "warning",
  critical: "danger",
};

export interface AwarenessCenterContentProps {
  guides: AwarenessGuide[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  selectedCategory: "all" | AwarenessCategory;
  searchQuery: string;
  isAuthenticated: boolean;
  onSelectCategory: (category: "all" | AwarenessCategory) => void;
  onSearchChange: (value: string) => void;
  onRetry?: () => void;
}

export function AwarenessCenterContent({
  guides,
  isLoading,
  isError,
  errorMessage,
  selectedCategory,
  searchQuery,
  isAuthenticated,
  onSelectCategory,
  onSearchChange,
  onRetry,
}: AwarenessCenterContentProps) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>(["hygiene-mfa"]);

  const activeGuide =
    guides.find((g) => g.slug === selectedSlug) ?? (guides.length > 0 ? guides[0] : null);

  function toggleChecklistItem(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prevention & Awareness Center"
        description="Interactive scam categories, attacker techniques, practical prevention steps, and post-incident recovery guidance."
        badge="Public Awareness Playbooks"
        badgeVariant="secondary"
        actions={
          <Button asChild size="sm" variant="default">
            <Link to={isAuthenticated ? "/reports" : "/login"}>
              <FileWarning className="h-3.5 w-3.5" aria-hidden="true" />
              {isAuthenticated ? "Report an Incident" : "Sign In to Report"}
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard
          title="Browse Scam Categories"
          description="Filter playbooks across all 7 scam categories or search threat keywords."
          icon={<BookOpenCheck className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-2"
        >
          <div className="space-y-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Search prevention guides"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search phishing, UPI collect, OTP theft, fake storefronts..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Scam category filters">
              <Button
                type="button"
                size="sm"
                variant={selectedCategory === "all" ? "default" : "outline"}
                onClick={() => onSelectCategory("all")}
              >
                All Categories
              </Button>
              {AWARENESS_CATEGORIES.map((category) => (
                <Button
                  key={category}
                  type="button"
                  size="sm"
                  variant={selectedCategory === category ? "default" : "outline"}
                  onClick={() => onSelectCategory(category)}
                >
                  {CATEGORY_LABELS[category]}
                </Button>
              ))}
            </div>
          </div>
        </DashboardCard>

        <DashboardCard
          title="Personal Security Hygiene"
          description="Baseline defensive habits to reduce scam exposure."
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          headerAction={
            <Badge variant="success" className="font-mono">
              {checkedIds.length}/{SAFETY_HYGIENE_CHECKLIST.length}
            </Badge>
          }
        >
          <ul className="space-y-2 text-xs">
            {SAFETY_HYGIENE_CHECKLIST.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleChecklistItem(item.id)}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-md border px-3 py-2 text-left transition-colors",
                      checked
                        ? "border-cyber-emerald/35 bg-cyber-emerald/10 text-foreground"
                        : "border-border bg-surface text-foreground-secondary hover:border-border-accent/50",
                    )}
                  >
                    {checked ? (
                      <CheckSquare
                        className="mt-0.5 h-4 w-4 shrink-0 text-cyber-emerald"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="mt-0.5 h-4 w-4 shrink-0 text-foreground-muted"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </DashboardCard>
      </div>

      {isLoading ? (
        <LoadingState
          label="Loading Awareness Guides"
          detail="Fetching scam prevention playbooks..."
        />
      ) : isError ? (
        <ErrorState
          title="Unable to Load Awareness Guides"
          message={
            errorMessage ?? "Could not retrieve awareness playbooks from the ScamShield AI API."
          }
          onRetry={onRetry}
        />
      ) : guides.length === 0 ? (
        <EmptyState
          title="No Matching Prevention Guides"
          description="Try clearing your search keyword or selecting another scam category."
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onSelectCategory("all");
                onSearchChange("");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {guides.map((guide) => {
              const isSelected = activeGuide?.slug === guide.slug;
              return (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => setSelectedSlug(guide.slug)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition-colors",
                    isSelected
                      ? "border-cyber-cyan bg-cyber-cyan/10"
                      : "border-border bg-surface hover:border-border-accent/60",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral">{guide.categoryLabel}</Badge>
                    <Badge variant={SEVERITY_BADGE[guide.severity]} className="font-mono uppercase">
                      {guide.severity}
                    </Badge>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-foreground">{guide.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-foreground-secondary">
                    {guide.threatOverview}
                  </p>
                </button>
              );
            })}
          </div>

          {activeGuide ? (
            <DashboardCard
              title={activeGuide.title}
              description={activeGuide.threatOverview}
              icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              className="lg:col-span-7"
              headerAction={<Badge variant="default">{activeGuide.categoryLabel}</Badge>}
            >
              <div className="space-y-5 text-xs leading-relaxed">
                <section className="space-y-2">
                  <h4 className="flex items-center gap-1.5 font-semibold text-cyber-amber">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Warning Signs
                  </h4>
                  <ul className="list-disc space-y-1 pl-4 text-foreground-secondary">
                    {activeGuide.warningSigns.map((sign) => (
                      <li key={sign}>{sign}</li>
                    ))}
                  </ul>
                </section>

                <section className="space-y-2">
                  <h4 className="font-semibold text-foreground">Common Attacker Techniques</h4>
                  <ul className="list-disc space-y-1 pl-4 text-foreground-secondary">
                    {activeGuide.attackerTechniques.map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </section>

                <section className="space-y-2">
                  <h4 className="flex items-center gap-1.5 font-semibold text-cyber-emerald">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Practical Prevention Steps
                  </h4>
                  <ul className="list-disc space-y-1 pl-4 text-foreground-secondary">
                    {activeGuide.preventionSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/5 p-3.5 space-y-2">
                  <h4 className="flex items-center gap-1.5 font-semibold text-cyber-cyan">
                    <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                    What To Do If You Encountered or Fell Victim to This Scam
                  </h4>
                  <ul className="list-disc space-y-1 pl-4 text-foreground-secondary">
                    {activeGuide.recoverySteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <p className="text-[11px] text-foreground-muted">
                    Educational guidance only — ScamShield AI is not a government or law-enforcement
                    authority.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link to={activeGuide.relatedScannerPath}>
                        Open Scanner
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="secondary">
                      <Link to={isAuthenticated ? "/reports" : "/login"}>
                        {isAuthenticated ? "Log Incident Report" : "Sign In to Report"}
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </DashboardCard>
          ) : null}
        </div>
      )}
    </div>
  );
}
