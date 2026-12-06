import { ArrowLeft, ShieldOff } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-foreground cyber-grid-bg">
      <div className="glass-panel max-w-md rounded-xl p-8 shadow-glass">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-cyber-red/40 bg-cyber-red/10 text-cyber-red">
          <ShieldOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-widest text-cyber-cyan">
          HTTP 404 // ROUTE NOT FOUND
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Target Route Does Not Exist
        </h1>
        <p className="mt-2 text-sm text-foreground-secondary">
          The requested ScamShield AI endpoint or console view could not be located.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link to="/dashboard">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Dashboard
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
