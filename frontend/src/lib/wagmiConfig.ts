import { createConfig, http } from "wagmi";
import { defineChain } from "viem";

// Hardhat local chain
export const hardhatLocal = defineChain({
  id: 31337,
  name: "Hardhat",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["http://127.0.0.1:8545"] },
  },
});

export const wagmiConfig = createConfig({
  chains: [hardhatLocal],
  transports: {
    [hardhatLocal.id]: http("http://127.0.0.1:8545"),
  },
  ssr: true,
});
