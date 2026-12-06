import { useQuery } from "@tanstack/react-query";
import { getApiHealth, getApiIndex } from "@/lib/api-client";

export function useApiHealth() {
  return useQuery({
    queryKey: ["api", "health"],
    queryFn: getApiHealth,
    retry: 1,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}

export function useApiIndex() {
  return useQuery({
    queryKey: ["api", "index"],
    queryFn: getApiIndex,
    retry: 1,
    staleTime: 30_000,
  });
}
