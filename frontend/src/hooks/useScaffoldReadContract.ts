"use client";
import { useReadContract } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/contracts/deployedContracts";

type AbiFunction = (typeof CONTRACT_ABI)[number] & { type: "function" };
type FunctionName = Extract<AbiFunction, { stateMutability: "view" | "pure" }>["name"];

// ─── SE2-style useScaffoldReadContract ───────────────────────────────────────
// Wraps wagmi useReadContract with auto contract config.
// watch: true  → re-fetches every 5 s automatically.

export function useScaffoldReadContract<TData = unknown>({
  functionName,
  args,
  watch = false,
}: {
  functionName: FunctionName;
  args?: readonly unknown[];
  watch?: boolean;
}) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName,
    args,
    query: {
      refetchInterval: watch ? 5000 : false,
    },
  }) as {
    data: TData | undefined;
    isLoading: boolean;
    isError: boolean;
    refetch: () => void;
  };
}
