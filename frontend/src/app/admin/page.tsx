"use client";

import { useState, useMemo, useEffect } from "react";
import { useAccount } from "wagmi";
import { useReadContracts } from "wagmi";
import { useScaffoldReadContract } from "@/hooks/useScaffoldReadContract";
import { useScaffoldWriteContract } from "@/hooks/useScaffoldWriteContract";
import { Address } from "@/components/scaffold-eth/Address";
import { TxStatus } from "@/components/scaffold-eth/TxStatus";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/contracts/deployedContracts";

type TxState = { status: "idle" | "loading" | "success" | "error"; message: string };
type Tab = "overview" | "projects" | "students" | "sessions";

function Countdown({ endTime }: { endTime: bigint }) {
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const rem = Number(endTime) - now;
  if (rem <= 0) return <span className="text-error font-mono text-xs font-bold">Истекло</span>;
  const h = Math.floor(rem / 3600), m = Math.floor((rem % 3600) / 60), s = rem % 60;
  const color = rem < 300 ? "text-error" : rem < 1800 ? "text-warning" : "text-success";
  return (
    <span className={`font-mono text-xs font-bold tabular-nums ${color}`}>
      {h > 0 ? `${h}ч ` : ""}{String(m).padStart(2, "0")}м {String(s).padStart(2, "0")}с
    </span>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-base-100 p-5 shadow-sm transition-all hover:shadow-md">
      <div className="absolute right-3 top-3 text-3xl opacity-10 select-none">{icon}</div>
      <p className="text-xs font-semibold uppercase tracking-widest text-base-content/40">{label}</p>
      <p className={`mt-1 text-4xl font-black tabular-nums ${color}`}>{value}</p>
      <div className={`mt-3 h-1 w-8 rounded-full ${color.replace("text-", "bg-")}`} />
    </div>
  );
}

function TabBtn({ id, label, icon, active, onClick, badge }: {
  id: Tab; label: string; icon: string; active: boolean; onClick: (t: Tab) => void; badge?: number;
}) {
  return (
    <button
      onClick={() => onClick(id)}
      className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all
        ${active ? "bg-primary text-primary-content shadow-md" : "text-base-content/50 hover:bg-base-200 hover:text-base-content"}`}
    >
      <span>{icon}</span>
      <span className="hidden sm:inline">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className={`ml-1 rounded-full px-1.5 py-0.5 text-xs font-bold
          ${active ? "bg-primary-content/20 text-primary-content" : "bg-primary/10 text-primary"}`}>
          {badge}
        </span>
      )}
    </button>
  );
}

function InputField({ label, sublabel, children }: { label: string; sublabel?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <label className="text-sm font-semibold text-base-content">{label}</label>
        {sublabel && <span className="text-xs text-base-content/40">{sublabel}</span>}
      </div>
      {children}
    </div>
  );
}

function Toast({ tx, onDismiss }: { tx: TxState; onDismiss: () => void }) {
  useEffect(() => {
    if (tx.status === "success" || tx.status === "error") {
      const t = setTimeout(onDismiss, 4000);
      return () => clearTimeout(t);
    }
  }, [tx.status, onDismiss]);
  if (tx.status === "idle") return null;
  const cfg = {
    loading: { bg: "bg-info", icon: <span className="loading loading-spinner loading-sm" />, text: "text-info-content" },
    success: { bg: "bg-success", icon: <span>✓</span>, text: "text-success-content" },
    error:   { bg: "bg-error",   icon: <span>✕</span>, text: "text-error-content" },
  }[tx.status] ?? { bg: "bg-info", icon: null, text: "text-info-content" };
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl px-5 py-3.5 shadow-2xl ${cfg.bg} ${cfg.text} max-w-sm`}>
      <span className="text-lg font-bold">{cfg.icon}</span>
      <p className="text-sm font-medium leading-snug">{tx.message}</p>
      <button onClick={onDismiss} className="ml-2 opacity-60 hover:opacity-100 text-lg font-bold">×</button>
    </div>
  );
}

export default function AdminPage() {
  const { address, isConnected } = useAccount();
  const [tx, setTx] = useState<TxState>({ status: "idle", message: "" });
  const [tab, setTab] = useState<Tab>("overview");
  const { writeAsync, isPending } = useScaffoldWriteContract();

  const { data: ownerAddr }    = useScaffoldReadContract<`0x${string}`>({ functionName: "owner", watch: true });
  const { data: projectCount } = useScaffoldReadContract<bigint>({ functionName: "getProjectsCount", watch: true });
  const { data: sessionCount } = useScaffoldReadContract<bigint>({ functionName: "getSessionsCount", watch: true });
  const { data: voterCount }   = useScaffoldReadContract<bigint>({ functionName: "getVotersCount", watch: true });

  const pCount = Number(projectCount ?? 0n);
  const sCount = Number(sessionCount ?? 0n);
  const vCount = Number(voterCount ?? 0n);
  const isOwner = address && ownerAddr ? address.toLowerCase() === ownerAddr.toLowerCase() : false;

  const pContracts = useMemo(() => Array.from({ length: Math.min(pCount, 50) }, (_, i) => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getProject" as const, args: [i] as const,
  })), [pCount]);
  const { data: rawProjects, refetch: refetchProjects } = useReadContracts({
    contracts: pContracts, query: { enabled: pCount > 0, refetchInterval: 5000 },
  });
  const projects = useMemo(() => {
    if (!rawProjects) return [];
    return rawProjects.map((r, i) => {
      if (r.status !== "success" || !r.result) return null;
      const [name, description, active] = r.result as [string, string, boolean];
      return { id: i, name, description, active };
    }).filter(Boolean) as { id: number; name: string; description: string; active: boolean }[];
  }, [rawProjects]);

  const sContracts = useMemo(() => Array.from({ length: Math.min(sCount, 20) }, (_, i) => ({
    address: CONTRACT_ADDRESS as `0x${string}`, abi: CONTRACT_ABI,
    functionName: "getSession" as const, args: [i] as const,
  })), [sCount]);
  const { data: rawSessions, refetch: refetchSessions } = useReadContracts({
    contracts: sContracts, query: { enabled: sCount > 0, refetchInterval: 4000 },
  });
  const sessions = useMemo(() => {
    if (!rawSessions) return [];
    return rawSessions.map((r, i) => {
      if (r.status !== "success" || !r.result) return null;
      const [title, startTime, endTime, isOpen, projectIds] = r.result as [string, bigint, bigint, boolean, readonly bigint[]];
      return { id: i, title, startTime, endTime, isOpen, projectIds };
    }).filter(Boolean) as { id: number; title: string; startTime: bigint; endTime: bigint; isOpen: boolean; projectIds: readonly bigint[] }[];
  }, [rawSessions]);

  const now = Math.floor(Date.now() / 1000);
  const activeSessions = sessions.filter(s => s.isOpen && Number(s.endTime) > now);

  async function run(fn: () => Promise<void>, successMsg: string) {
    setTx({ status: "loading", message: "Транзакция выполняется..." });
    try {
      await fn();
      setTx({ status: "success", message: successMsg });
      refetchProjects(); refetchSessions();
    } catch (e: unknown) {
      const msg = (e as { shortMessage?: string })?.shortMessage ?? (e as { message?: string })?.message ?? "Ошибка";
      setTx({ status: "error", message: msg.slice(0, 180) });
    }
  }

  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [voterAddr, setVoterAddr] = useState("");
  const [sessTitle, setSessTitle] = useState("");
  const [sessDuration, setSessDuration] = useState("86400");
  const [sessProjIds, setSessProjIds] = useState<number[]>([]);

  const durationOptions = [
    { label: "30 минут",  value: "1800"   },
    { label: "1 час",     value: "3600"   },
    { label: "6 часов",   value: "21600"  },
    { label: "24 часа",   value: "86400"  },
    { label: "48 часов",  value: "172800" },
    { label: "7 дней",    value: "604800" },
  ];

  function toggleProjInSession(id: number) {
    setSessProjIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  if (!isConnected) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
      <div className="rounded-full bg-base-200 p-6 text-5xl">🔗</div>
      <div>
        <p className="text-xl font-bold">Подключите кошелёк</p>
        <p className="mt-1 text-sm text-base-content/50">Панель управления доступна только администратору.</p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* Заголовок */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Панель преподавателя</h1>
          <p className="mt-0.5 text-sm text-base-content/40">Управление проектами, студентами и сессиями голосования</p>
        </div>
        {isOwner
          ? <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-bold text-success">👨‍🏫 Преподаватель</span>
          : <span className="rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-xs font-bold text-warning">⚠️ Доступ ограничен</span>
        }
      </div>

      {!isOwner && (
        <div className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/5 p-4">
          <span className="text-xl">⚠️</span>
          <div>
            <p className="font-semibold text-sm">Доступ ограничен — требуется кошелёк владельца контракта</p>
            <div className="mt-1 flex items-center gap-1 text-xs text-base-content/50">
              <span>Владелец:</span>
              <Address address={ownerAddr} />
            </div>
          </div>
        </div>
      )}

      {/* Статистика */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Проекты"  value={pCount}                icon="📁" color="text-primary" />
        <StatCard label="Студенты" value={vCount}                icon="🎓" color="text-secondary" />
        <StatCard label="Сессии"   value={sCount}                icon="📅" color="text-accent" />
        <StatCard label="Активные" value={activeSessions.length} icon="✅" color="text-success" />
      </div>

      {/* Активные сессии */}
      {activeSessions.length > 0 && (
        <div className="rounded-2xl border border-success/30 bg-success/5 p-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-success">
            <span className="inline-block w-2 h-2 rounded-full bg-success animate-pulse mr-2 align-middle" />
            {activeSessions.length === 1 ? "1 сессия открыта" : `${activeSessions.length} сессии открыты`}
          </p>
          {activeSessions.map(s => (
            <div key={s.id} className="flex items-center justify-between text-sm">
              <span className="font-medium">{s.title}</span>
              <div className="flex items-center gap-3">
                <Countdown endTime={s.endTime} />
                <button
                  className="btn btn-error btn-outline btn-xs"
                  disabled={!isOwner || isPending}
                  onClick={() => { if (window.confirm(`Закрыть сессию «${s.title}»?`)) run(() => writeAsync({ functionName: "closeSession", args: [s.id] }), `✓ Сессия «${s.title}» закрыта.`); }}
                >
                  Закрыть
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Вкладки */}
      <div className="flex items-center gap-1 rounded-2xl bg-base-200 p-1.5">
        <TabBtn id="overview"  label="Обзор"    icon="📊" active={tab === "overview"}  onClick={setTab} />
        <TabBtn id="projects"  label="Проекты"  icon="📁" active={tab === "projects"}  onClick={setTab} badge={pCount} />
        <TabBtn id="students"  label="Студенты" icon="🎓" active={tab === "students"}  onClick={setTab} badge={vCount} />
        <TabBtn id="sessions"  label="Сессии"   icon="🗳️" active={tab === "sessions"}  onClick={setTab} badge={sCount} />
      </div>

      {/* ── Обзор ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-base-content/40">Информация о контракте</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-base-content/50">Адрес контракта</span>
                <Address address={CONTRACT_ADDRESS} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base-content/50">Владелец (администратор)</span>
                <Address address={ownerAddr} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base-content/50">Сеть</span>
                <span className="font-mono text-xs bg-base-200 rounded px-2 py-0.5">Hardhat Local (31337)</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "Добавить проекты",      desc: "Создайте студенческие проекты для голосования",        tab: "projects" as Tab, icon: "📁", color: "border-primary/20 hover:border-primary/40" },
              { label: "Управление студентами", desc: "Добавьте адреса студентов, допущенных к голосованию",  tab: "students" as Tab, icon: "🎓", color: "border-secondary/20 hover:border-secondary/40" },
              { label: "Создать сессию",        desc: "Запустите сессию голосования с заданной длительностью", tab: "sessions" as Tab, icon: "🗳️", color: "border-accent/20 hover:border-accent/40" },
            ].map(item => (
              <button key={item.tab} onClick={() => setTab(item.tab)}
                className={`rounded-2xl border-2 bg-base-100 p-4 text-left transition-all hover:shadow-md ${item.color}`}>
                <span className="text-2xl">{item.icon}</span>
                <p className="mt-2 font-bold text-sm">{item.label}</p>
                <p className="mt-1 text-xs text-base-content/40 leading-relaxed">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Проекты ── */}
      {tab === "projects" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-4">
            <h3 className="font-bold">➕ Добавить проект</h3>
            <InputField label="Название проекта *">
              <input type="text" placeholder="Пример: DApp для голосования"
                maxLength={100} value={projName} onChange={e => setProjName(e.target.value)}
                className="input input-bordered w-full bg-base-200 focus:input-primary transition-all" />
            </InputField>
            <InputField label="Описание" sublabel="Необязательно">
              <textarea placeholder="Краткое описание проекта..." rows={2} value={projDesc} onChange={e => setProjDesc(e.target.value)}
                className="textarea textarea-bordered w-full bg-base-200 focus:textarea-primary resize-none transition-all" />
            </InputField>
            <button className="btn btn-primary w-full"
              disabled={!projName.trim() || !isOwner || isPending}
              onClick={() => run(async () => { await writeAsync({ functionName: "addProject", args: [projName.trim(), projDesc.trim()] }); setProjName(""); setProjDesc(""); }, `✓ Проект «${projName.trim()}» добавлен!`)}>
              {isPending ? <><span className="loading loading-spinner loading-sm" /> Обработка...</> : "Добавить проект"}
            </button>
          </div>

          {projects.length > 0 && (
            <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">📋 Список проектов ({pCount})</h3>
                <span className="text-xs text-base-content/40">{projects.filter(p => p.active).length} активных · {projects.filter(p => !p.active).length} неактивных</span>
              </div>
              <div className="space-y-2">
                {projects.map(p => (
                  <div key={p.id} className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${p.active ? "border-base-300 bg-base-50" : "border-base-300 bg-base-200 opacity-50"}`}>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-base-200 font-mono text-xs font-bold text-base-content/40">{p.id}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{p.name}</p>
                        <span className={`badge badge-xs ${p.active ? "badge-success" : "badge-ghost"}`}>{p.active ? "Активен" : "Неактивен"}</span>
                      </div>
                      {p.description && <p className="text-xs text-base-content/40 truncate mt-0.5">{p.description}</p>}
                    </div>
                    <button className={`btn btn-xs shrink-0 ${p.active ? "btn-warning btn-outline" : "btn-success btn-outline"}`}
                      disabled={!isOwner || isPending}
                      onClick={() => run(async () => writeAsync({ functionName: "toggleProject", args: [p.id] }), `✓ Проект «${p.name}» ${p.active ? "деактивирован" : "активирован"}.`)}>
                      {p.active ? "Деактив." : "Активир."}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {projects.length === 0 && (
            <div className="rounded-2xl border border-dashed border-base-300 p-10 text-center text-base-content/30">
              <p className="text-4xl mb-2">📁</p>
              <p className="font-semibold">Проектов пока нет</p>
              <p className="text-sm mt-1">Добавьте первый проект выше.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Студенты ── */}
      {tab === "students" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-4">
            <div>
              <h3 className="font-bold">🎓 Зарегистрировать студента</h3>
              <p className="text-xs text-base-content/40 mt-1">Только зарегистрированные студенты могут голосовать. Добавьте их Ethereum-адрес (MetaMask).</p>
            </div>
            <InputField label="Ethereum-адрес *">
              <div className="flex gap-2">
                <input type="text" placeholder="0x... адрес студента"
                  value={voterAddr} onChange={e => setVoterAddr(e.target.value)}
                  className="input input-bordered bg-base-200 focus:input-primary flex-1 font-mono text-sm transition-all" />
                <button className="btn btn-secondary shrink-0"
                  disabled={!voterAddr.startsWith("0x") || voterAddr.length !== 42 || !isOwner || isPending}
                  onClick={() => run(async () => { await writeAsync({ functionName: "addVoter", args: [voterAddr as `0x${string}`] }); setVoterAddr(""); }, `✓ Студент ${voterAddr.slice(0, 8)}... зарегистрирован!`)}>
                  {isPending ? <span className="loading loading-spinner loading-sm" /> : "Добавить"}
                </button>
              </div>
              {voterAddr.length > 0 && voterAddr.length !== 42 && (
                <p className="text-xs text-error mt-1">⚠️ Ethereum-адрес должен содержать ровно 42 символа.</p>
              )}
            </InputField>
            <div className="flex items-center justify-between rounded-xl bg-base-200 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">👥</span>
                <span className="text-sm text-base-content/60">Зарегистрировано студентов</span>
              </div>
              <span className="text-xl font-black text-secondary">{vCount}</span>
            </div>
            <a href="/voters" className="btn btn-ghost btn-sm w-full border border-base-300">Посмотреть полный список студентов →</a>
          </div>
        </div>
      )}

      {/* ── Сессии ── */}
      {tab === "sessions" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-4">
            <div>
              <h3 className="font-bold">🗳️ Создать сессию голосования</h3>
              <p className="text-xs text-base-content/40 mt-1">Студенты проголосуют за <strong>лучший проект</strong> из включённых в сессию.</p>
            </div>
            <InputField label="Название сессии *">
              <input type="text" placeholder="Пример: Голосование — семестр 6, 2025"
                value={sessTitle} onChange={e => setSessTitle(e.target.value)}
                className="input input-bordered w-full bg-base-200 focus:input-primary transition-all" />
            </InputField>
            <InputField label="Длительность голосования *">
              <div className="grid grid-cols-3 gap-2">
                {durationOptions.map(o => (
                  <button key={o.value} onClick={() => setSessDuration(o.value)}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium transition-all ${sessDuration === o.value ? "border-primary bg-primary/10 text-primary font-bold" : "border-base-300 bg-base-200 hover:border-primary/40 text-base-content/60"}`}>
                    {o.label}
                  </button>
                ))}
              </div>
            </InputField>
            <InputField label="Проекты для голосования *" sublabel={`${sessProjIds.length} выбрано (мин. 2)`}>
              {projects.filter(p => p.active).length === 0 ? (
                <div className="rounded-xl border border-dashed border-base-300 p-4 text-center text-sm text-base-content/40">Нет активных проектов. Добавьте проекты во вкладке «Проекты».</div>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto rounded-xl border border-base-300 bg-base-200 p-2">
                  {projects.filter(p => p.active).map(p => (
                    <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition-all ${sessProjIds.includes(p.id) ? "bg-primary/10 border border-primary/20" : "hover:bg-base-300 border border-transparent"}`}>
                      <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={sessProjIds.includes(p.id)} onChange={() => toggleProjInSession(p.id)} />
                      <span className="flex-1 text-sm font-medium">{p.name}</span>
                      <span className="font-mono text-xs text-base-content/30">#{p.id}</span>
                    </label>
                  ))}
                </div>
              )}
              {sessProjIds.length === 1 && <p className="text-xs text-warning mt-1">⚠️ Выберите минимум 2 проекта.</p>}
            </InputField>
            <button className="btn btn-accent w-full"
              disabled={!sessTitle.trim() || sessProjIds.length < 2 || !isOwner || isPending}
              onClick={() => run(async () => { await writeAsync({ functionName: "createSession", args: [sessTitle.trim(), BigInt(sessDuration), sessProjIds.map(BigInt)] }); setSessTitle(""); setSessProjIds([]); }, `✓ Сессия «${sessTitle.trim()}» создана!`)}>
              {isPending ? <><span className="loading loading-spinner loading-sm" /> Обработка...</> : "Создать сессию"}
            </button>
          </div>

          {sessions.length > 0 && (
            <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-3">
              <h3 className="font-bold">📅 Сессии голосования ({sCount})</h3>
              <div className="space-y-3">
                {[...sessions].reverse().map(s => {
                  const started  = s.startTime > 0n;
                  const expired  = started && Number(s.endTime) < now;
                  const isActive = s.isOpen && !expired;
                  const canOpen  = !s.isOpen && !started;
                  const canClose = s.isOpen && !expired;
                  return (
                    <div key={s.id} className={`rounded-xl border p-4 space-y-3 transition-all ${isActive ? "border-success/40 bg-success/5" : "border-base-300 bg-base-50"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {isActive && <span className="w-2 h-2 rounded-full bg-success animate-pulse shrink-0" />}
                          <p className="font-bold text-sm truncate">{s.title}</p>
                        </div>
                        <div className="shrink-0">
                          {!started ? <span className="badge badge-ghost text-xs">Ожидание</span>
                            : isActive ? <span className="badge badge-success text-xs">Открыта</span>
                            : <span className="badge badge-neutral text-xs">Закрыта</span>}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/50">
                        <span>📁 {s.projectIds.length} проект{s.projectIds.length > 1 ? "а" : ""}</span>
                        <span className="font-mono text-base-content/30">#{s.id}</span>
                        {isActive && <span>⏱️ Осталось: <Countdown endTime={s.endTime} /></span>}
                        {started && !isActive && <span>🕐 Конец: {new Date(Number(s.endTime) * 1000).toLocaleString("ru-RU")}</span>}
                        {!started && <span>⏳ Длительность: {Number(s.endTime) >= 3600 ? `${Math.round(Number(s.endTime) / 3600)}ч` : `${Math.round(Number(s.endTime) / 60)} мин`}</span>}
                      </div>
                      {(canOpen || canClose) && (
                        <div className="flex gap-2 pt-1">
                          {canOpen && (
                            <button className="btn btn-success btn-sm flex-1 gap-2" disabled={!isOwner || isPending}
                              onClick={() => run(() => writeAsync({ functionName: "openSession", args: [s.id] }), `✓ Сессия «${s.title}» открыта!`)}>
                              ▶ Открыть голосование
                            </button>
                          )}
                          {canClose && (
                            <button className="btn btn-error btn-outline btn-sm flex-1 gap-2" disabled={!isOwner || isPending}
                              onClick={() => { if (window.confirm(`Закрыть сессию «${s.title}» сейчас?`)) run(() => writeAsync({ functionName: "closeSession", args: [s.id] }), `✓ Сессия «${s.title}» закрыта.`); }}>
                              ⏹ Закрыть голосование
                            </button>
                          )}
                        </div>
                      )}
                      {!canOpen && !canClose && started && (
                        <p className="text-xs text-base-content/30 italic">{expired ? "Истекло автоматически" : "Закрыто вручную"}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {sessions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-base-300 p-10 text-center text-base-content/30">
              <p className="text-4xl mb-2">📅</p>
              <p className="font-semibold">Сессий пока нет</p>
              <p className="text-sm mt-1">Создайте первую сессию голосования выше.</p>
            </div>
          )}
        </div>
      )}

      <Toast tx={tx} onDismiss={() => setTx({ status: "idle", message: "" })} />
    </div>
  );
}
