"use client";
import { useEffect, useMemo, useState } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI, type ProjectData } from "@/contracts/deployedContracts";

export type Project = ProjectData & { id: number };

// ─── useAllProjects ───────────────────────────────────────────────────────────
// Fetches count, then batch-fetches all projects with useReadContracts.
// FIX: BigInt serialization error — args use plain numbers (viem auto-converts).

export function useAllProjects(watch = false) {
  const { data: rawCount, isLoading: loadingCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getProjectsCount",
    query: { refetchInterval: watch ? 5000 : false },
  });

  const count = rawCount ? Number(rawCount) : 0;

  // useMemo prevents rebuilding the array on every render.
  // IMPORTANT: args use plain `number` — NOT BigInt — to avoid Next.js
  // "Do not know how to serialize a BigInt" error during SSR/hydration.
  const contracts = useMemo(
    () =>
      Array.from({ length: Math.min(count, 50) }, (_, i) => ({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: CONTRACT_ABI,
        functionName: "getProject" as const,
        args: [i] as const,          // plain number — viem handles the conversion
      })),
    [count]
  );

  const { data: rawProjects, isLoading: loadingProjects, refetch } = useReadContracts({
    contracts,
    query: {
      enabled: count > 0,
      refetchInterval: watch ? 5000 : false,
    },
  });

  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!rawProjects) return;
    const parsed: Project[] = [];
    rawProjects.forEach((result, i) => {
      if (result.status === "success" && result.result) {
        const [name, description, author, voteCount] = result.result as [
          string,
          string,
          `0x${string}`,
          bigint,
        ];
        parsed.push({ id: i, name, description, author, voteCount });
      }
    });
    setProjects(parsed);
  }, [rawProjects]);

  return {
    projects,
    count,
    isLoading: loadingCount || (count > 0 && loadingProjects),
    refetch,
  };
}
