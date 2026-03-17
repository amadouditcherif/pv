"use client";

import { useAccount } from "wagmi";
import { useScaffoldReadContract } from "@/hooks/useScaffoldReadContract";
import { useModal } from "connectkit";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function RoleGate({ children }: { children: React.ReactNode }) {
  const { address, isConnected } = useAccount();
  const { setOpen } = useModal();
  const pathname = usePathname();
  const router = useRouter();

  const { data: ownerAddr } = useScaffoldReadContract<`0x${string}`>({
    functionName: "owner",
    watch: true,
  });

  const { data: isVoter } = useScaffoldReadContract<boolean>({
    functionName: "isVoter",
    args: address ? [address] : undefined,
    watch: true,
  });

  const roleLoaded = ownerAddr !== undefined;

  const isOwner = address && ownerAddr
    ? address.toLowerCase() === ownerAddr.toLowerCase()
    : false;

  useEffect(() => {
    if (!isConnected || !roleLoaded) return;
    if (isOwner && (pathname === "/" || pathname === "/vote")) {
      router.replace("/admin");
    }
    if (!isOwner && (pathname === "/" || pathname === "/admin")) {
      router.replace("/vote");
    }
  }, [isConnected, isOwner, roleLoaded, pathname, router]);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-8 px-4">
        <div className="text-center space-y-2">
          <p className="text-5xl">🗳️</p>
          <h1 className="text-3xl font-bold">ProjectVoting</h1>
          <p className="text-base-content/50 text-sm">
            Децентрализованное голосование за лучший студенческий проект
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
          <button
            onClick={() => setOpen(true)}
            className="card bg-base-200 border-2 border-base-300 hover:border-primary hover:bg-primary/5 transition-all cursor-pointer group text-left"
          >
            <div className="card-body gap-3 p-6">
              <div className="text-4xl">🎓</div>
              <div>
                <p className="font-bold text-lg">Студент</p>
                <p className="text-sm text-base-content/50 mt-1">
                  Просмотр проектов и голосование за лучший
                </p>
              </div>
              <div className="flex items-center gap-2 text-primary text-sm font-semibold group-hover:gap-3 transition-all">
                Подключиться <span>→</span>
              </div>
            </div>
          </button>

          <button
            onClick={() => setOpen(true)}
            className="card bg-base-200 border-2 border-base-300 hover:border-secondary hover:bg-secondary/5 transition-all cursor-pointer group text-left"
          >
            <div className="card-body gap-3 p-6">
              <div className="text-4xl">👨‍🏫</div>
              <div>
                <p className="font-bold text-lg">Преподаватель</p>
                <p className="text-sm text-base-content/50 mt-1">
                  Управление проектами, студентами и сессиями
                </p>
              </div>
              <div className="flex items-center gap-2 text-secondary text-sm font-semibold group-hover:gap-3 transition-all">
                Подключиться <span>→</span>
              </div>
            </div>
          </button>
        </div>

        <p className="text-xs text-base-content/30 text-center max-w-xs">
          Подключите кошелёк MetaMask. Роль определяется автоматически по адресу.
        </p>

        <div className="collapse collapse-arrow bg-base-200 border border-base-300 w-full max-w-lg text-left">
          <input type="checkbox" />
          <div className="collapse-title text-sm font-semibold text-base-content/60 py-3 min-h-0">
            👨‍🏫 Как войти как преподаватель?
          </div>
          <div className="collapse-content space-y-3 text-sm">
            <p className="text-base-content/70">
              Импортируйте этот аккаунт в MetaMask (<span className="font-semibold">Account #0 — Hardhat</span>):
            </p>
            <div className="space-y-2">
              <div>
                <p className="text-xs text-base-content/40 mb-1">Адрес</p>
                <code className="block bg-base-300 rounded px-3 py-2 text-xs break-all text-success">
                  0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
                </code>
              </div>
              <div>
                <p className="text-xs text-base-content/40 mb-1">Приватный ключ (только для локальной разработки)</p>
                <code className="block bg-base-300 rounded px-3 py-2 text-xs break-all text-warning">
                  0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
                </code>
              </div>
            </div>
            <div className="alert alert-warning py-2 text-xs">
              <span>⚠️</span>
              <span>Этот ключ только для тестов на localhost. Никогда не используйте его в основной сети!</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-base-content/60 text-xs">
              <li>Откройте MetaMask → нажмите на аватар (вверху справа)</li>
              <li>«Add account or hardware wallet» → «Import account»</li>
              <li>Вставьте приватный ключ → «Import»</li>
              <li>Выберите этот аккаунт и нажмите «Преподаватель» выше</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  if (!roleLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  if (pathname === "/admin" && !isOwner) {
    return (
      <div className="text-center py-24 space-y-4">
        <p className="text-5xl">🔒</p>
        <p className="text-xl font-bold">Доступ запрещён</p>
        <p className="text-base-content/50 text-sm">Эта страница только для преподавателя.</p>
        <button className="btn btn-primary btn-sm" onClick={() => router.push("/vote")}>
          Перейти к голосованию
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
