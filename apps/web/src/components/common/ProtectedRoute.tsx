import type * as React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "@/components/common/LoadingState";
import { useAuth } from "@/contexts/AuthContext";

export interface ProtectedRouteProps {
  children?: React.ReactNode;
}

/**
 * Enforces Firebase Authentication on protected workspace routes.
 * Preserves the intended destination in router state for post-login redirect.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <LoadingState
          label="Verifying session..."
          detail="Checking Firebase Authentication state."
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
