"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount } from "wagmi";
import { ConnectButton } from "./scaffold-eth/ConnectButton";
import { useScaffoldReadContract } from "@/hooks/useScaffoldReadContract";

export function Header() {
  const path = usePathname();
  const { address, isConnected } = useAccount();

  const { data: ownerAddr } = useScaffoldReadContract<`0x${string}`>({
    functionName: "owner",
    watch: true,
  });
  const { data: isVoter } = useScaffoldReadContract<boolean>({
    functionName: "isVoter",
    args: address ? [address] : undefined,
    watch: true,
  });

  const isOwner = address && ownerAddr
    ? address.toLowerCase() === ownerAddr.toLowerCase()
    : false;

  const NAV = isOwner
    ? [
        { href: "/",       label: "📊 Результаты" },
        { href: "/voters", label: "🎓 Студенты"   },
        { href: "/admin",  label: "⚙️ Управление" },
      ]
    : [
        { href: "/",       label: "📊 Результаты" },
        { href: "/vote",   label: "🗳️ Голосовать" },
        { href: "/voters", label: "🎓 Студенты"   },
      ];

  return (
    <header className="sticky top-0 z-30 bg-base-100 border-b border-base-300 shadow-sm">
      <div className="container mx-auto max-w-5xl px-4 h-16 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-2xl">🗳️</span>
          <div className="hidden sm:block leading-tight">
            <p className="font-bold text-sm text-base-content">ProjectVoting</p>
            <p className="text-xs text-base-content/50">DApp · Голосование за проекты</p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 flex-1 overflow-x-auto scrollbar-none">
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href}
              className={`btn btn-xs whitespace-nowrap normal-case ${path === href ? "btn-primary" : "btn-ghost"}`}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isConnected && ownerAddr && (
            isOwner
              ? <span className="badge badge-secondary badge-sm hidden sm:flex">👨‍🏫 Преподаватель</span>
              : isVoter
              ? <span className="badge badge-success badge-sm hidden sm:flex">🎓 Студент</span>
              : <span className="badge badge-warning badge-sm hidden sm:flex">⚠️ Не зарегистрирован</span>
          )}
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
