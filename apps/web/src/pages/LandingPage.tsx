import { APP_NAME, APP_TAGLINE } from "@scamshield/shared";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  Eye,
  Image,
  Link2,
  Mail,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useApiHealth } from "@/hooks/use-api-health";

const DETECTION_PILLARS = [
  {
    title: "Message Scanner",
    description:
      "Inspect SMS, messaging app texts, and impersonation lures for urgency and fraud signals.",
    route: "/scanner/message",
    icon: MessageSquareWarning,
  },
  {
    title: "URL Scanner",
    description: "Evaluate suspicious links, lookalike domains, and deceptive redirect chains.",
    route: "/scanner/url",
    icon: Link2,
  },
  {
    title: "Email Analyzer",
    description: "Examine sender identity, phishing language, and social-engineering payloads.",
    route: "/scanner/email",
    icon: Mail,
  },
  {
    title: "Screenshot Analyzer",
    description: "Analyze captured chats, fake payment confirmations, and malicious QR screenshots.",
    route: "/scanner/screenshot",
    icon: Image,
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Detect",
    detail:
      "Submit messages, URLs, emails, or screenshots through dedicated validation-first channels.",
    icon: Eye,
  },
  {
    step: "02",
    title: "Explain",
    detail:
      "Surface clear social-engineering indicators, domain anomalies, and urgency tactics in plain language.",
    icon: ShieldAlert,
  },
  {
    step: "03",
    title: "Prevent",
    detail:
      "Deliver actionable next steps and awareness playbooks so users stop fraud before loss occurs.",
    icon: ShieldCheck,
  },
] as const;

export function LandingPage() {
  const { data: health, isLoading, isError } = useApiHealth();

  return (
    <div className="min-h-screen bg-canvas text-foreground cyber-grid-bg">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyber-cyan/40 bg-cyber-cyan/10 text-cyber-cyan">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
              <span className="ml-2 hidden font-mono text-xs text-cyber-cyan sm:inline">
                {APP_TAGLINE}
              </span>
            </div>
          </div>

          <nav aria-label="Landing navigation" className="flex items-center gap-3">
            <Link
              to="/prevention"
              className="hidden text-xs font-medium text-foreground-secondary hover:text-foreground sm:inline"
            >
              Prevention Center
            </Link>
            <Link
              to="/history"
              className="hidden text-xs font-medium text-foreground-secondary hover:text-foreground sm:inline"
            >
              Scan History
            </Link>

            {isLoading ? (
              <Badge variant="warning" className="font-mono">
                <Activity className="h-3 w-3 animate-pulse" aria-hidden="true" />
                Checking API
              </Badge>
            ) : isError || !health?.success ? (
              <Badge variant="danger" className="font-mono">
                <Activity className="h-3 w-3" aria-hidden="true" />
                API Offline
              </Badge>
            ) : (
              <Badge variant="success" className="font-mono">
                <Activity className="h-3 w-3" aria-hidden="true" />
                API Connected
              </Badge>
            )}

            <Button asChild size="sm">
              <Link to="/dashboard">
                Open Console
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/login">Sign In</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="mx-auto max-w-3xl text-center"
        >
          <Badge variant="default" className="mb-5 font-mono">
            AI DIGITAL SCAM DEFENSE PLATFORM
          </Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {APP_NAME}
          </h1>
          <p className="mt-3 font-mono text-lg text-cyber-cyan">{APP_TAGLINE}</p>
          <p className="mt-5 text-base leading-relaxed text-foreground-secondary sm:text-lg">
            A futuristic cybersecurity operations console built to help individuals and teams
            inspect suspicious messages, URLs, emails, and screenshots with transparent risk
            explanations and practical prevention guidance.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/dashboard">
                Enter Operations Console
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/prevention">
                <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                Prevention Center
              </Link>
            </Button>
          </div>
        </motion.section>

        <section aria-labelledby="workflow-heading" className="mt-16">
          <h2 id="workflow-heading" className="sr-only">
            How ScamShield AI Works
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-cyber-cyan">{item.step}</span>
                      <Icon className="h-4 w-4 text-cyber-blue" aria-hidden="true" />
                    </div>
                    <CardTitle className="pt-1">{item.title}</CardTitle>
                    <CardDescription className="leading-relaxed">{item.detail}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="pillars-heading" className="mt-16">
          <div className="mb-6 flex items-center justify-between">
            <h2 id="pillars-heading" className="text-lg font-semibold text-foreground">
              Detection Surface Workspaces
            </h2>
            <span className="font-mono text-xs text-foreground-muted">4 PRIMARY CHANNELS</span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DETECTION_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card
                  key={pillar.title}
                  className="flex flex-col justify-between hover:border-border-accent"
                >
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface-elevated text-cyber-cyan">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle>{pillar.title}</CardTitle>
                    <CardDescription>{pillar.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link
                      to={pillar.route}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-cyber-cyan hover:underline"
                    >
                      Open Scanner
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
