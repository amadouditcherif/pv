"use client";
import { useEffect, useMemo, useState } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI, type SessionData } from "@/contracts/deployedContracts";

export function useAllSessions(watch = false) {
  const { data: rawCount, isLoading: loadingCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getSessionsCount",
    query: { refetchInterval: watch ? 4000 : false },
  });

  const count = rawCount ? Number(rawCount) : 0;

  const contracts = useMemo(
    () =>
      Array.from({ length: Math.min(count, 20) }, (_, i) => ({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: CONTRACT_ABI,
        functionName: "getSession" as const,
        args: [i] as const,
      })),
    [count]
  );

  const { data: rawSessions, isLoading: loadingSessions, refetch } = useReadContracts({
    contracts,
    query: {
      enabled: count > 0,
      refetchInterval: watch ? 4000 : false,
    },
  });

  const [sessions, setSessions] = useState<SessionData[]>([]);

  useEffect(() => {
    if (!rawSessions) return;
    const parsed: SessionData[] = [];
    rawSessions.forEach((result, i) => {
      if (result.status === "success" && result.result) {
        const [title, startTime, endTime, isOpen, projectIds] = result.result as [
          string, bigint, bigint, boolean, readonly bigint[]
        ];
        parsed.push({ id: i, title, startTime, endTime, isOpen, projectIds });
      }
    });
    setSessions(parsed);
  }, [rawSessions]);

  return {
    sessions,
    count,
    isLoading: loadingCount || (count > 0 && loadingSessions),
    refetch,
  };
}
