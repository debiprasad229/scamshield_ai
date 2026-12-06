import type {
  CreateScamReportRequest,
  ReportCategory,
  ReportStatus,
  ScamReportRecord,
} from "@scamshield/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ReportsConsole } from "@/components/reports/ReportsConsole";
import { createScamReport, deleteMyReportById, getMyReports } from "@/lib/api-client";

export function ReportsPage() {
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState<"all" | ReportCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ReportStatus>("all");
  const [lastCreatedReport, setLastCreatedReport] = useState<ScamReportRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const reportsQuery = useQuery({
    queryKey: ["reports", page, categoryFilter, statusFilter],
    queryFn: () =>
      getMyReports({
        page,
        limit: 10,
        category: categoryFilter === "all" ? undefined : categoryFilter,
        status: statusFilter === "all" ? undefined : statusFilter,
      }),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateScamReportRequest) => createScamReport(payload),
    onSuccess: (created) => {
      setLastCreatedReport(created);
      setPage(1);
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMyReportById(id),
    onMutate: (id) => {
      setDeletingId(id);
    },
    onSettled: () => {
      setDeletingId(null);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  return (
    <ReportsConsole
      reports={reportsQuery.data?.items ?? []}
      pagination={reportsQuery.data?.pagination}
      isLoading={reportsQuery.isLoading}
      isError={reportsQuery.isError}
      errorMessage={reportsQuery.error instanceof Error ? reportsQuery.error.message : undefined}
      isSubmitting={createMutation.isPending}
      submitError={createMutation.error instanceof Error ? createMutation.error.message : undefined}
      lastCreatedReport={lastCreatedReport}
      deletingId={deletingId}
      categoryFilter={categoryFilter}
      statusFilter={statusFilter}
      onCategoryFilterChange={(value) => {
        setCategoryFilter(value);
        setPage(1);
      }}
      onStatusFilterChange={(value) => {
        setStatusFilter(value);
        setPage(1);
      }}
      onPageChange={setPage}
      onSubmitReport={(payload) => createMutation.mutate(payload)}
      onDeleteReport={(id) => deleteMutation.mutate(id)}
      onRetry={() => void reportsQuery.refetch()}
    />
  );
}
