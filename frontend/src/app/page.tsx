"use client";

import { useMemo, useState, useEffect } from "react";
import { useReadContracts } from "wagmi";
import { useScaffoldReadContract } from "@/hooks/useScaffoldReadContract";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/contracts/deployedContracts";
import { Address } from "@/components/scaffold-eth/Address";

function Countdown({ endTime }: { endTime: bigint }) {
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const rem = Number(endTime) - now;
  if (rem <= 0) return <span className="text-error font-mono text-xs">Истекло</span>;
  const h = Math.floor(rem/3600), m = Math.floor((rem%3600)/60), s = rem%60;
  return <span className="font-mono text-xs text-warning">{h>0?`${h}ч `:""}{String(m).padStart(2,"0")}м {String(s).padStart(2,"0")}с</span>;
}

function ProjectResultBar({ sessionId, projectId, name, totalVotes }: {
  sessionId: number; projectId: number; name: string; totalVotes: number;
}) {
  const { data } = useScaffoldReadContract<bigint>({
    functionName: "getVoteCount",
    args: [sessionId, projectId],
    watch: true,
  });
  const votes = data ? Number(data) : 0;
  const pct = totalVotes > 0 ? Math.round(votes / totalVotes * 100) : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold truncate flex-1">{name}</p>
        <span className="text-xs text-base-content/40 ml-2 font-mono">{votes} гол. · {pct}%</span>
      </div>
      <div className="flex h-3 rounded-full overflow-hidden bg-base-300">
        <div className="bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function SessionResultCard({ session }: {
  session: { id: number; title: string; startTime: bigint; endTime: bigint; isOpen: boolean; projectIds: readonly bigint[] };
}) {
  const { data: totalData } = useScaffoldReadContract<bigint>({ functionName: "getTotalVotes", args: [session.id], watch: true });
  const { data: winnerData } = useScaffoldReadContract<[string, bigint, bigint]>({ functionName: "getWinner", args: [session.id], watch: true });
  const { data: voterCount } = useScaffoldReadContract<bigint>({ functionName: "getVotersCount", watch: true });

  const pContracts = useMemo(() => session.projectIds.map(pid => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getProject" as const, args: [Number(pid)] as const,
  })), [session.projectIds]);
  const { data: rawProjects } = useReadContracts({ contracts: pContracts, query: { enabled: session.projectIds.length > 0, refetchInterval: 6000 } });
  const projectNames = useMemo(() => {
    if (!rawProjects) return {} as Record<number, string>;
    const map: Record<number, string> = {};
    rawProjects.forEach((r, i) => {
      if (r.status === "success" && r.result) map[Number(session.projectIds[i])] = (r.result as [string,string,boolean])[0];
    });
    return map;
  }, [rawProjects, session.projectIds]);

  const totalVotes = Number(totalData ?? 0n);
  const now = Math.floor(Date.now()/1000);
  const isOpen = session.isOpen && Number(session.endTime) > now;
  const started = session.startTime > 0n;

  return (
    <div className={`card bg-base-200 border shadow ${isOpen ? "border-success/40" : "border-base-300"}`}>
      <div className="card-body p-4 gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {isOpen && <span className="w-2 h-2 rounded-full bg-success animate-pulse" />}
            <h3 className="font-bold">{session.title}</h3>
          </div>
          {isOpen
            ? <span className="badge badge-success text-xs gap-1">Открыта · <Countdown endTime={session.endTime} /></span>
            : started
            ? <span className="badge badge-ghost text-xs">Закрыта</span>
            : <span className="badge badge-warning text-xs">Ожидание</span>}
        </div>

        <div className="flex gap-4 text-xs text-base-content/50 flex-wrap">
          <span>🗳️ {totalVotes} голос(ов)</span>
          <span>👥 {Number(voterCount ?? 0n)} студент(ов) зарегистрировано</span>
          <span>📁 {session.projectIds.length} проект(а)</span>
        </div>

        {winnerData && Number(winnerData[1]) > 0 && (
          <div className={`flex items-center gap-3 p-3 rounded-lg border ${isOpen ? "bg-warning/10 border-warning/30" : "bg-success/10 border-success/30"}`}>
            <span className="text-2xl">{isOpen ? "📊" : "🏆"}</span>
            <div>
              <p className="text-xs text-base-content/50">{isOpen ? "Лидер на данный момент" : "Победитель"}</p>
              <p className="font-bold">{winnerData[0]}</p>
              <p className="text-xs text-base-content/50">{Number(winnerData[1])} голос(ов)</p>
            </div>
          </div>
        )}

        {started && totalVotes > 0 && (
          <div className="space-y-3 mt-1">
            <p className="text-xs font-semibold text-base-content/50 uppercase tracking-wide">Результаты по проектам</p>
            {session.projectIds.map(pid => (
              <ProjectResultBar
                key={Number(pid)}
                sessionId={session.id}
                projectId={Number(pid)}
                name={projectNames[Number(pid)] ?? `#${pid}`}
                totalVotes={totalVotes}
              />
            ))}
          </div>
        )}

        {!started && <p className="text-sm text-base-content/40 italic text-center py-2">Голосование ещё не открыто преподавателем.</p>}
        {started && totalVotes === 0 && <p className="text-sm text-base-content/40 italic text-center py-2">Голосов пока нет.</p>}
      </div>
    </div>
  );
}

export default function ResultsPage() {
  const { data: sessionCount } = useScaffoldReadContract<bigint>({ functionName: "getSessionsCount", watch: true });
  const { data: projectCount } = useScaffoldReadContract<bigint>({ functionName: "getProjectsCount", watch: true });
  const { data: voterCount }   = useScaffoldReadContract<bigint>({ functionName: "getVotersCount",   watch: true });
  const { data: ownerAddr }    = useScaffoldReadContract<`0x${string}`>({ functionName: "owner" });

  const sCount = Number(sessionCount ?? 0n);

  const sContracts = useMemo(() => Array.from({ length: Math.min(sCount,20) }, (_,i) => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getSession" as const, args: [i] as const,
  })), [sCount]);
  const { data: rawSessions } = useReadContracts({ contracts: sContracts, query: { enabled: sCount>0, refetchInterval: 5000 } });
  const sessions = useMemo(() => {
    if (!rawSessions) return [];
    return rawSessions.map((r,i) => {
      if (r.status!=="success"||!r.result) return null;
      const [title,startTime,endTime,isOpen,projectIds] = r.result as [string,bigint,bigint,boolean,readonly bigint[]];
      return { id:i,title,startTime,endTime,isOpen,projectIds };
    }).filter(Boolean) as { id:number;title:string;startTime:bigint;endTime:bigint;isOpen:boolean;projectIds:readonly bigint[] }[];
  }, [rawSessions]);

  const now = Math.floor(Date.now()/1000);
  const openSessions   = sessions.filter(s => s.isOpen && Number(s.endTime) > now);
  const closedSessions = sessions.filter(s => !s.isOpen || Number(s.endTime) <= now);

  return (
    <div className="space-y-6">
      <div className="stats stats-horizontal shadow w-full bg-base-200 border border-base-300">
        <div className="stat"><div className="stat-title">Проекты</div><div className="stat-value text-primary text-3xl">{Number(projectCount??0n)}</div></div>
        <div className="stat"><div className="stat-title">Студенты</div><div className="stat-value text-secondary text-3xl">{Number(voterCount??0n)}</div></div>
        <div className="stat"><div className="stat-title">Сессии</div><div className="stat-value text-accent text-3xl">{sCount}</div></div>
        <div className="stat"><div className="stat-title">Активные</div><div className="stat-value text-success text-3xl">{openSessions.length}</div></div>
      </div>

      {openSessions.length > 0 && (
        <div>
          <h2 className="font-bold text-base mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse"/>Активные сессии
          </h2>
          <div className="space-y-4">{openSessions.map(s => <SessionResultCard key={s.id} session={s} />)}</div>
        </div>
      )}

      {closedSessions.length > 0 && (
        <div>
          <h2 className="font-bold text-base mb-3 text-base-content/60">Завершённые сессии</h2>
          <div className="space-y-4">{closedSessions.map(s => <SessionResultCard key={s.id} session={s} />)}</div>
        </div>
      )}

      {sCount === 0 && (
        <div className="text-center py-16 text-base-content/30">
          <p className="text-5xl mb-3">🗳️</p>
          <p className="font-semibold">Сессий пока нет.</p>
          <p className="text-sm mt-1">Преподаватель создаст сессии в разделе «Управление».</p>
        </div>
      )}

      <div className="collapse collapse-arrow bg-base-200 border border-base-300">
        <input type="checkbox" />
        <div className="collapse-title font-semibold text-sm">📋 Информация о контракте</div>
        <div className="collapse-content space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-base-content/50">Контракт</span><Address address={CONTRACT_ADDRESS} /></div>
          <div className="flex justify-between"><span className="text-base-content/50">Преподаватель (admin)</span><Address address={ownerAddr} /></div>
          <div className="flex justify-between"><span className="text-base-content/50">Сеть</span><span className="font-mono text-xs">Hardhat Local (31337)</span></div>
        </div>
      </div>
    </div>
  );
}
