"use client";

import { ConnectKitButton } from "connectkit";

// SE2 pattern: custom connect button using ConnectKit
export function ConnectButton() {
  return (
    <ConnectKitButton.Custom>
      {({ isConnected, isConnecting, show, address }) => (
        <button
          onClick={show}
          className={`btn btn-sm normal-case font-semibold gap-2 ${
            isConnected ? "btn-success" : "btn-primary"
          }`}
        >
          {isConnecting ? (
            <span className="loading loading-spinner loading-xs" />
          ) : isConnected ? (
            <>
              <span className="w-2 h-2 rounded-full bg-white/70 inline-block animate-pulse" />
              {`${address?.slice(0, 6)}...${address?.slice(-4)}`}
            </>
          ) : (
            <>🦊 Подключить кошелёк</>
          )}
        </button>
      )}
    </ConnectKitButton.Custom>
  );
}
