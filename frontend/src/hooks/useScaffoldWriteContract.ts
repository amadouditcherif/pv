"use client";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/contracts/deployedContracts";

// ─── SE2-style useScaffoldWriteContract ──────────────────────────────────────
// Wraps wagmi useWriteContract + useWaitForTransactionReceipt.
// Returns writeAsync({ functionName, args }) + status flags.

export function useScaffoldWriteContract() {
  const {
    writeContractAsync,
    data: txHash,
    isPending: isSending,
    error: writeError,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  async function writeAsync({
    functionName,
    args,
  }: {
    functionName: string;
    args?: readonly unknown[];
  }) {
    return writeContractAsync({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName,
      args,
    });
  }

  return {
    writeAsync,
    isPending: isSending || isConfirming,
    isSuccess,
    error: writeError,
    txHash,
  };
}
