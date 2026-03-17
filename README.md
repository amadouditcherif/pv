# 🗳️ ProjectVoting DApp — Ba Amadou Di Cherif (RI-420946)

Decentralized voting DApp for student projects — Blockchain course final project.

## Quick Start in VS Code

### Prerequisites
- Node.js v18+
- MetaMask browser extension

---

### Step 1 — Start Hardhat local node
```bash
cd hardhat
npm install
npx hardhat node
```
> Leave this terminal open — it runs the local blockchain on port 8545.

---

### Step 2 — Deploy the contract (new terminal)
```bash
cd hardhat
npx hardhat run scripts/deploy.js --network localhost
```
> Copy the printed contract address.

---

### Step 3 — Update contract address in frontend
Open `frontend/src/contracts/deployedContracts.ts` and replace:
```ts
export const CONTRACT_ADDRESS = "0x<YOUR_DEPLOYED_ADDRESS>" as const;
```

---

### Step 4 — Start frontend
```bash
cd frontend
npm install
npm run dev
```
> Open http://localhost:3000

---

### Step 5 — Configure MetaMask
1. Add network: **Hardhat Local** — RPC `http://127.0.0.1:8545` — Chain ID `31337`
2. Import **Teacher account** (Account #0):
   - Address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
   - Private key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
3. Import any other Hardhat account as a student voter.

---

### Run tests
```bash
cd hardhat
npx hardhat test
```

---

## Project structure
```
voting-dapp-v5/
├── hardhat/
│   ├── contracts/ProjectVoting.sol   ← Smart contract (Solidity ^0.8.20)
│   ├── scripts/deploy.js             ← Deploy + seed data
│   ├── test/Voting.test.js           ← 18 unit tests
│   └── package.json
├── frontend/
│   ├── src/app/
│   │   ├── page.tsx                  ← Results page (all users)
│   │   ├── vote/page.tsx             ← Voting page (students)
│   │   ├── admin/page.tsx            ← Admin dashboard (teacher) ← IMPROVED
│   │   └── voters/page.tsx           ← Voters list
│   ├── src/components/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── RoleGate.tsx              ← Auto role detection + redirect
│   │   └── Providers.tsx
│   ├── src/hooks/
│   │   ├── useScaffoldReadContract.ts
│   │   └── useScaffoldWriteContract.ts
│   ├── src/contracts/deployedContracts.ts  ← ⚠️ Update CONTRACT_ADDRESS here
│   └── package.json
└── RAPPORT_ProjectVoting.pdf         ← Project report (fill screenshots)
```

## PDF Requirements Checklist
- ✅ Smart contract: 9 write + 8 view functions, 7 events, 2 modifiers, 12 require checks
- ✅ Tests: 18 tests — write function, events, require errors
- ✅ Frontend: read page (/), write page (/vote), MetaMask auth, tx status display
- ✅ Manual testing: 3 screenshots to add in RAPPORT_ProjectVoting.pdf
