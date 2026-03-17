"use client";

// SE2-style Address component: shows truncated address, copies on click
export function Address({ address }: { address?: string }) {
  if (!address) {
    return <span className="font-mono text-xs text-base-content/30">—</span>;
  }
  const short = `${address.slice(0, 6)}...${address.slice(-4)}`;
  return (
    <button
      className="font-mono text-xs text-accent hover:text-accent/80 hover:underline transition-colors cursor-pointer"
      title={`${address} (click to copy)`}
      onClick={() => navigator.clipboard?.writeText(address)}
    >
      {short}
    </button>
  );
}
