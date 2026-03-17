"use client";

import { useState, useMemo, useEffect } from "react";
import { useAccount } from "wagmi";
import { useReadContracts } from "wagmi";
import { useScaffoldReadContract } from "@/hooks/useScaffoldReadContract";
import { useScaffoldWriteContract } from "@/hooks/useScaffoldWriteContract";
import { TxStatus } from "@/components/scaffold-eth/TxStatus";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/contracts/deployedContracts";

type TxState = { status: "idle"|"loading"|"success"|"error"; message: string };

function Countdown({ endTime }: { endTime: bigint }) {
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const rem = Number(endTime) - now;
  if (rem <= 0) return <span className="text-error font-mono font-bold">Истекло!</span>;
  const h = Math.floor(rem/3600), m = Math.floor((rem%3600)/60), s = rem%60;
  const color = rem < 300 ? "text-error" : rem < 1800 ? "text-warning" : "text-success";
  return <span className={`font-mono font-bold tabular-nums ${color}`}>{h>0?`${h}ч `:""}{String(m).padStart(2,"0")}м {String(s).padStart(2,"0")}с</span>;
}

function ProjectCard({
  project, selected, onSelect, disabled, votes, totalVotes, isMyVote, rank,
}: {
  project: { id: number; name: string; description: string };
  selected: boolean;
  onSelect: (pid: number) => void;
  disabled: boolean;
  votes: number;
  totalVotes: number;
  isMyVote: boolean;
  rank: number;
}) {
  const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div
      onClick={() => !disabled && onSelect(project.id)}
      className={`card border-2 transition-all shadow-md cursor-pointer select-none
        ${selected
          ? "border-primary ring-2 ring-primary bg-primary/10 scale-[1.01]"
          : isMyVote
          ? "border-success bg-success/5"
          : disabled
          ? "border-base-300 bg-base-200 opacity-70 cursor-default"
          : "border-base-300 bg-base-200 hover:border-primary/50 hover:bg-base-300 hover:scale-[1.005]"
        }
      `}
    >
      <div className="card-body p-5 gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {totalVotes > 0 && <span className="text-xl">{medals[rank] ?? ""}</span>}
              <p className="font-bold text-lg leading-tight">{project.name}</p>
              {isMyVote && (
                <span className="badge badge-success badge-sm gap-1">✅ Мой голос</span>
              )}
            </div>
            {project.description && (
              <p className="text-sm text-base-content/60 mt-1">{project.description}</p>
            )}
          </div>
          {/* Selection circle */}
          {!disabled && (
            <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all
              ${selected ? "border-primary bg-primary text-white" : "border-base-300 bg-base-100"}`}>
              {selected && <span className="text-sm font-bold">✓</span>}
            </div>
          )}
        </div>

        {/* Vote progress bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-base-content/50">
            <span>{votes} голос{votes === 1 ? "" : votes >= 2 && votes <= 4 ? "а" : "ов"}</span>
            <span className="font-bold">{pct}%</span>
          </div>
          <div className="w-full bg-base-300 rounded-full h-2.5">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isMyVote ? "bg-success" : selected ? "bg-primary" : "bg-base-content/30"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VotePage() {
  const { address, isConnected } = useAccount();
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [tx, setTx] = useState<TxState>({ status: "idle", message: "" });
  const { writeAsync, isPending } = useScaffoldWriteContract();

  const { data: sessionCount } = useScaffoldReadContract<bigint>({ functionName: "getSessionsCount", watch: true });
  const sCount = Number(sessionCount ?? 0n);

  const sContracts = useMemo(() => Array.from({ length: Math.min(sCount, 20) }, (_, i) => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getSession" as const, args: [i] as const,
  })), [sCount]);
  const { data: rawSessions } = useReadContracts({ contracts: sContracts, query: { enabled: sCount > 0, refetchInterval: 4000 } });
  const sessions = useMemo(() => {
    if (!rawSessions) return [];
    return rawSessions.map((r, i) => {
      if (r.status !== "success" || !r.result) return null;
      const [title, startTime, endTime, isOpen, projectIds] = r.result as [string, bigint, bigint, boolean, readonly bigint[]];
      return { id: i, title, startTime, endTime, isOpen, projectIds };
    }).filter(Boolean) as { id:number;title:string;startTime:bigint;endTime:bigint;isOpen:boolean;projectIds:readonly bigint[] }[];
  }, [rawSessions]);

  // Auto-select the open session
  useEffect(() => {
    if (selectedSessionId === null && sessions.length > 0) {
      const now = Math.floor(Date.now() / 1000);
      const open = sessions.find(s => s.isOpen && Number(s.endTime) > now);
      setSelectedSessionId(open?.id ?? sessions[sessions.length - 1].id);
    }
  }, [sessions, selectedSessionId]);

  const currentSession = sessions.find(s => s.id === selectedSessionId) ?? null;
  const projectIds = useMemo(() => currentSession?.projectIds.map(Number) ?? [], [currentSession]);

  const pContracts = useMemo(() => projectIds.map(pid => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getProject" as const, args: [pid] as const,
  })), [projectIds]);
  const { data: rawProjects } = useReadContracts({ contracts: pContracts, query: { enabled: projectIds.length > 0, refetchInterval: 6000 } });

  const vContracts = useMemo(() => projectIds.map(pid => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getVoteCount" as const, args: [selectedSessionId ?? 0, pid] as const,
  })), [projectIds, selectedSessionId]);
  const { data: rawVotes, refetch: refetchVotes } = useReadContracts({
    contracts: vContracts, query: { enabled: projectIds.length > 0 && selectedSessionId !== null, refetchInterval: 4000 },
  });

  const sessionProjects = useMemo(() => {
    if (!rawProjects) return [];
    return rawProjects.map((r, i) => {
      if (r.status !== "success" || !r.result) return null;
      const [name, description] = r.result as [string, string, boolean];
      const votes = rawVotes?.[i]?.status === "success" ? Number(rawVotes[i].result as bigint) : 0;
      return { id: projectIds[i], name, description, votes };
    }).filter(Boolean) as { id:number; name:string; description:string; votes:number }[];
  }, [rawProjects, rawVotes, projectIds]);

  // Sort by votes descending for rank medals
  const sortedProjects = useMemo(() =>
    [...sessionProjects].sort((a, b) => b.votes - a.votes),
    [sessionProjects]
  );

  const totalVotes = useMemo(() => sessionProjects.reduce((s, p) => s + p.votes, 0), [sessionProjects]);

  const { data: isVoterStatus } = useScaffoldReadContract<boolean>({
    functionName: "isVoter", args: address ? [address] : undefined, watch: true,
  });
  const { data: alreadyVoted, refetch: refetchVoted } = useScaffoldReadContract<boolean>({
    functionName: "checkVoted",
    args: selectedSessionId !== null && address ? [selectedSessionId, address] : undefined,
    watch: true,
  });
  const { data: myChoiceRaw } = useScaffoldReadContract<bigint>({
    functionName: "getVoterChoice",
    args: selectedSessionId !== null && address ? [selectedSessionId, address] : undefined,
    watch: true,
  });
  const myChoice = alreadyVoted ? Number(myChoiceRaw ?? 0n) : null;

  const now = Math.floor(Date.now() / 1000);
  const isExpired = currentSession
    ? currentSession.startTime > 0n && Number(currentSession.endTime) < now
    : false;
  const canVote = isConnected && isVoterStatus && !alreadyVoted && currentSession?.isOpen && !isExpired;

  async function handleVote() {
    if (selectedProjectId === null || selectedSessionId === null) return;
    const pName = sessionProjects.find(p => p.id === selectedProjectId)?.name ?? "";
    setTx({ status: "loading", message: "Отправка транзакции в блокчейн..." });
    try {
      await writeAsync({ functionName: "vote", args: [selectedSessionId, selectedProjectId] });
      setTx({ status: "success", message: `✅ Ваш голос за «${pName}» записан в блокчейн!` });
      setSelectedProjectId(null);
      refetchVoted();
      refetchVotes();
    } catch (e: unknown) {
      const msg = (e as { shortMessage?: string })?.shortMessage ?? (e as { message?: string })?.message ?? "Ошибка";
      setTx({ status: "error", message:
        msg.includes("already voted")          ? "Вы уже проголосовали в этой сессии." :
        msg.includes("not a registered voter") ? "Вы не зарегистрированы как студент. Обратитесь к преподавателю." :
        msg.includes("not open")               ? "Сессия голосования закрыта." :
        msg.includes("deadline")               ? "Срок голосования истёк." :
        msg.slice(0, 150)
      });
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  if (sessions.length === 0) return (
    <div className="text-center py-20 text-base-content/30 space-y-3">
      <p className="text-5xl">📅</p>
      <p className="text-lg font-semibold">Сессий голосования пока нет</p>
      <p className="text-sm">Преподаватель создаст сессию в разделе «Управление».</p>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold">🗳️ Голосование за лучший проект</h1>
        <p className="text-base-content/50 text-sm mt-1">Нажмите на проект и подтвердите голос. Один голос на сессию.</p>
      </div>

      {/* Not registered warning */}
      {isVoterStatus === false && (
        <div className="alert alert-warning shadow">
          <span>⚠️</span>
          <div>
            <p className="font-semibold">Вы не зарегистрированы как студент.</p>
            <p className="text-sm opacity-80">Обратитесь к преподавателю, чтобы он добавил ваш адрес.</p>
          </div>
        </div>
      )}

      {/* Session tabs (if multiple) */}
      {sessions.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {sessions.map(s => {
            const n = Math.floor(Date.now() / 1000);
            const open = s.isOpen && Number(s.endTime) > n;
            return (
              <button key={s.id}
                onClick={() => { setSelectedSessionId(s.id); setSelectedProjectId(null); }}
                className={`btn btn-sm ${selectedSessionId === s.id ? "btn-primary" : "btn-outline"}`}>
                {open && <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />}
                {s.title}
              </button>
            );
          })}
        </div>
      )}

      {/* Session status banner */}
      {currentSession && (
        <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border
          ${currentSession.isOpen && !isExpired
            ? "border-success/40 bg-success/5"
            : "border-base-300 bg-base-200"
          }`}>
          <div className="flex items-center gap-2">
            <span className="text-xl">{currentSession.isOpen && !isExpired ? "⏱️" : "🔒"}</span>
            <div>
              <p className="font-bold text-sm">{currentSession.title}</p>
              <p className="text-xs text-base-content/50">
                {currentSession.startTime === 0n
                  ? "Ожидание открытия преподавателем"
                  : currentSession.isOpen && !isExpired
                  ? <>Осталось: <Countdown endTime={currentSession.endTime} /></>
                  : "Голосование завершено"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-mono font-bold text-xl">{totalVotes}</p>
            <p className="text-xs text-base-content/40">голос(ов)</p>
          </div>
        </div>
      )}

      {/* Already voted banner */}
      {alreadyVoted && myChoice !== null && (
        <div className="alert alert-success shadow-md">
          <span className="text-2xl">✅</span>
          <div>
            <p className="font-bold">Ваш голос записан в блокчейн!</p>
            <p className="text-sm opacity-80">
              Вы проголосовали за: <strong>{sessionProjects.find(p => p.id === myChoice)?.name ?? `Проект #${myChoice}`}</strong>
            </p>
          </div>
        </div>
      )}

      {/* Projects */}
      {sessionProjects.length === 0 ? (
        <div className="text-center py-10 text-base-content/30">
          <p className="text-4xl mb-2">📋</p>
          <p>Нет проектов в этой сессии.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedProjects.map((p, rank) => (
            <ProjectCard
              key={p.id}
              project={p}
              selected={selectedProjectId === p.id}
              onSelect={setSelectedProjectId}
              disabled={!canVote || alreadyVoted === true}
              votes={p.votes}
              totalVotes={totalVotes}
              isMyVote={alreadyVoted === true && myChoice === p.id}
              rank={rank}
            />
          ))}
        </div>
      )}

      {/* Sticky vote button */}
      {selectedProjectId !== null && canVote && (
        <div className="sticky bottom-4 pt-2">
          <button
            className="btn btn-primary w-full btn-lg shadow-2xl"
            disabled={isPending}
            onClick={handleVote}
          >
            {isPending
              ? <><span className="loading loading-spinner loading-md" /> Запись в блокчейн...</>
              : <>🗳️ Подтвердить голос за «{sessionProjects.find(p => p.id === selectedProjectId)?.name}»</>
            }
          </button>
        </div>
      )}

      <TxStatus status={tx.status} message={tx.message} />
    </div>
  );
}
