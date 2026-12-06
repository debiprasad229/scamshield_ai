import type { AwarenessCategory } from "@scamshield/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AwarenessCenterContent } from "@/components/awareness/AwarenessCenterContent";
import { useAuth } from "@/contexts/AuthContext";
import { getAwarenessGuides } from "@/lib/api-client";

export function PreventionCenterPage() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<"all" | AwarenessCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const guidesQuery = useQuery({
    queryKey: ["awareness", "guides", selectedCategory, searchQuery],
    queryFn: () =>
      getAwarenessGuides({
        category: selectedCategory === "all" ? undefined : selectedCategory,
        q: searchQuery.trim() || undefined,
      }),
  });

  return (
    <AwarenessCenterContent
      guides={guidesQuery.data?.guides ?? []}
      isLoading={guidesQuery.isLoading}
      isError={guidesQuery.isError}
      errorMessage={guidesQuery.error instanceof Error ? guidesQuery.error.message : undefined}
      selectedCategory={selectedCategory}
      searchQuery={searchQuery}
      isAuthenticated={Boolean(user)}
      onSelectCategory={setSelectedCategory}
      onSearchChange={setSearchQuery}
      onRetry={() => void guidesQuery.refetch()}
    />
  );
}
