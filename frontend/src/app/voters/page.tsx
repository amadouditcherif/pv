"use client";

import { useAccount } from "wagmi";
import { useScaffoldReadContract } from "@/hooks/useScaffoldReadContract";
import { useScaffoldWriteContract } from "@/hooks/useScaffoldWriteContract";
import { Address } from "@/components/scaffold-eth/Address";
import { TxStatus } from "@/components/scaffold-eth/TxStatus";
import { useState } from "react";

type TxState = { status: "idle"|"loading"|"success"|"error"; message: string };

export default function VotersPage() {
  const { address: myAddress, isConnected } = useAccount();
  const [tx, setTx] = useState<TxState>({ status: "idle", message: "" });
  const { writeAsync, isPending } = useScaffoldWriteContract();

  const { data: ownerAddr }    = useScaffoldReadContract<`0x${string}`>({ functionName: "owner", watch: true });
  const { data: voterCount }   = useScaffoldReadContract<bigint>({ functionName: "getVotersCount", watch: true });
  const { data: voterListRaw, refetch } = useScaffoldReadContract<readonly `0x${string}`[]>({ functionName: "getVoterList", watch: true });
  const { data: isMe }         = useScaffoldReadContract<boolean>({ functionName: "isVoter", args: myAddress ? [myAddress] : undefined, watch: true });

  const isOwner   = myAddress && ownerAddr ? myAddress.toLowerCase() === ownerAddr.toLowerCase() : false;
  const voterList = (voterListRaw ?? []) as `0x${string}`[];

  async function handleRemove(voter: `0x${string}`) {
    if (!window.confirm(`Удалить студента ${voter.slice(0,10)}...?`)) return;
    setTx({ status: "loading", message: "Удаление студента..." });
    try {
      await writeAsync({ functionName: "removeVoter", args: [voter] });
      setTx({ status: "success", message: `✓ Студент ${voter.slice(0,10)}... удалён.` });
      refetch();
    } catch (e: unknown) {
      const msg = (e as { shortMessage?: string })?.shortMessage ?? (e as { message?: string })?.message ?? "Ошибка";
      setTx({ status: "error", message: msg.slice(0, 180) });
    }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">🎓 Студенты — участники голосования</h1>
        <p className="text-base-content/50 text-sm mt-1">Список адресов, зарегистрированных для голосования.</p>
      </div>

      <div className="stats stats-horizontal shadow w-full bg-base-200 border border-base-300">
        <div className="stat">
          <div className="stat-title">Студентов</div>
          <div className="stat-value text-primary text-3xl">{Number(voterCount ?? 0n)}</div>
        </div>
        <div className="stat">
          <div className="stat-title">Ваш статус</div>
          <div className="stat-value text-xl mt-1">
            {!isConnected
              ? <span className="text-base-content/30 text-sm">Не подключён</span>
              : isMe
              ? <span className="text-success text-sm">✅ Участник</span>
              : <span className="text-warning text-sm">❌ Не участник</span>}
          </div>
        </div>
      </div>

      {isConnected && myAddress && (
        <div className={`alert border shadow ${isMe ? "alert-success border-success/30" : "alert-warning border-warning/30"}`}>
          <span className="text-xl">{isMe ? "✅" : "⚠️"}</span>
          <div>
            <p className="font-semibold text-sm">
              {isMe
                ? "Ваш адрес зарегистрирован — вы можете голосовать."
                : "Ваш адрес не зарегистрирован. Обратитесь к преподавателю."}
            </p>
            <p className="font-mono text-xs opacity-60 mt-0.5 break-all">{myAddress}</p>
          </div>
        </div>
      )}

      <div className="card bg-base-200 border border-base-300 shadow">
        <div className="card-body p-0">
          {voterList.length === 0 ? (
            <div className="text-center py-16 text-base-content/30">
              <p className="text-4xl mb-3">🎓</p>
              <p className="font-semibold">Студентов пока нет.</p>
              <p className="text-sm mt-1">Преподаватель добавит студентов в разделе <a href="/admin" className="link link-primary">Управление</a>.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra w-full">
                <thead>
                  <tr className="bg-base-300">
                    <th className="text-xs w-10">#</th>
                    <th className="text-xs">Ethereum-адрес</th>
                    <th className="text-xs text-center w-24">Статус</th>
                    {isOwner && <th className="text-xs text-right w-24">Действие</th>}
                  </tr>
                </thead>
                <tbody>
                  {voterList.map((voter, i) => {
                    const isMine = myAddress?.toLowerCase() === voter.toLowerCase();
                    return (
                      <tr key={voter} className={isMine ? "bg-primary/10" : ""}>
                        <td className="font-mono text-xs text-base-content/30">{i + 1}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            {isMine && <span className="badge badge-primary badge-xs shrink-0">Вы</span>}
                            <Address address={voter} />
                          </div>
                        </td>
                        <td className="text-center">
                          <span className="badge badge-success badge-sm gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white"/>Активен
                          </span>
                        </td>
                        {isOwner && (
                          <td className="text-right">
                            <button className="btn btn-error btn-outline btn-xs" disabled={isPending}
                              onClick={() => handleRemove(voter)}>
                              Удалить
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {voterList.length > 0 && (
            <div className="px-4 py-2 border-t border-base-300 text-xs text-base-content/40 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-success"/>
              Данные из блокчейна в реальном времени · {voterList.length} студент(ов)
            </div>
          )}
        </div>
      </div>

      <TxStatus status={tx.status} message={tx.message} />
    </div>
  );
}
