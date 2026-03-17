"use client";

type Status = "idle" | "loading" | "success" | "error";
interface TxStatusProps { status: Status; message: string; }

function isNonceError(msg: string) {
  return msg.toLowerCase().includes("nonce") || msg.toLowerCase().includes("nonce too low");
}

export function TxStatus({ status, message }: TxStatusProps) {
  if (status === "idle") return null;
  const cls = status === "success" ? "alert-success" : status === "error" ? "alert-error" : "alert-warning";
  const showNonceFix = status === "error" && isNonceError(message);
  return (
    <div className={`alert ${cls} shadow-sm flex-col items-start gap-2`}>
      <div className="flex items-center gap-2">
        {status === "loading" && <span className="loading loading-spinner loading-sm shrink-0" />}
        {status === "success" && <span>✅</span>}
        {status === "error" && <span>❌</span>}
        <span className="text-sm">{message}</span>
      </div>
      {showNonceFix && (
        <div className="text-xs bg-black/20 rounded p-2 w-full space-y-1">
          <p className="font-bold">🦊 Сброс MetaMask :</p>
          <p>1. MetaMask → иконка аккаунта → <b>Настройки</b></p>
          <p>2. → <b>Дополнительно</b> → <b>Сбросить аккаунт</b></p>
          <p>3. Подтвердить и повторить транзакцию.</p>
          <p className="text-base-content/60 mt-1">
            Эта ошибка возникает когда <code>hardhat node</code> перезапускается без сброса MetaMask.
          </p>
        </div>
      )}
    </div>
  );
}
