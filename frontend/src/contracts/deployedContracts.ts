// ─────────────────────────────────────────────────────────────────────────────
// Après: cd hardhat && npm run deploy
// Copiez l'adresse imprimée ici ↓
// ─────────────────────────────────────────────────────────────────────────────

export const CONTRACT_ADDRESS =
  "0x5FbDB2315678afecb367f032d93F642f64180aa3" as const;

export const CONTRACT_ABI = [
  // ── ADMIN : Projets ────────────────────────────────────────────────────────
  {
    inputs: [{ name: "name", type: "string" }, { name: "description", type: "string" }],
    name: "addProject", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  {
    inputs: [{ name: "projectId", type: "uint256" }],
    name: "toggleProject", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  // ── ADMIN : Voters ─────────────────────────────────────────────────────────
  {
    inputs: [{ name: "voter", type: "address" }],
    name: "addVoter", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  {
    inputs: [{ name: "voter", type: "address" }],
    name: "removeVoter", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  // ── ADMIN : Sessions ───────────────────────────────────────────────────────
  {
    inputs: [
      { name: "title",      type: "string"    },
      { name: "durationSec",type: "uint256"   },
      { name: "projectIds", type: "uint256[]" },
    ],
    name: "createSession", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  {
    inputs: [{ name: "sessionId", type: "uint256" }],
    name: "openSession", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  {
    inputs: [{ name: "sessionId", type: "uint256" }],
    name: "closeSession", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  // ── VOTER : Vote ───────────────────────────────────────────────────────────
  {
    inputs: [
      { name: "sessionId", type: "uint256" },
      { name: "projectId", type: "uint256" },
    ],
    name: "vote", outputs: [], stateMutability: "nonpayable", type: "function",
  },
  // ── VIEW : Projets ─────────────────────────────────────────────────────────
  {
    inputs: [], name: "getProjectsCount",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "projectId", type: "uint256" }], name: "getProject",
    outputs: [
      { name: "name",        type: "string"  },
      { name: "description", type: "string"  },
      { name: "active",      type: "bool"    },
    ],
    stateMutability: "view", type: "function",
  },
  // ── VIEW : Sessions ────────────────────────────────────────────────────────
  {
    inputs: [], name: "getSessionsCount",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "sessionId", type: "uint256" }], name: "getSession",
    outputs: [
      { name: "title",      type: "string"    },
      { name: "startTime",  type: "uint256"   },
      { name: "endTime",    type: "uint256"   },
      { name: "isOpen",     type: "bool"      },
      { name: "projectIds", type: "uint256[]" },
    ],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "sessionId", type: "uint256" }], name: "isSessionExpired",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view", type: "function",
  },
  // ── VIEW : Résultats ───────────────────────────────────────────────────────
  {
    inputs: [
      { name: "sessionId", type: "uint256" },
      { name: "projectId", type: "uint256" },
    ],
    name: "getVoteCount",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "sessionId", type: "uint256" }], name: "getTotalVotes",
    outputs: [{ name: "total", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "sessionId", type: "uint256" }], name: "getWinner",
    outputs: [
      { name: "winnerName", type: "string"  },
      { name: "votes",      type: "uint256" },
      { name: "winnerId",   type: "uint256" },
    ],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [
      { name: "sessionId", type: "uint256" },
      { name: "voter",     type: "address" },
    ],
    name: "checkVoted",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [
      { name: "sessionId", type: "uint256" },
      { name: "voter",     type: "address" },
    ],
    name: "getVoterChoice",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  // ── VIEW : Voters ──────────────────────────────────────────────────────────
  {
    inputs: [{ name: "voter", type: "address" }], name: "isVoter",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [], name: "getVotersCount",
    outputs: [{ name: "count", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [], name: "getVoterList",
    outputs: [{ name: "result", type: "address[]" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [], name: "owner",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view", type: "function",
  },
  // ── EVENTS ─────────────────────────────────────────────────────────────────
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "projectId", type: "uint256" },
      { indexed: false, name: "name", type: "string" },
    ],
    name: "ProjectAdded", type: "event",
  },
  {
    anonymous: false,
    inputs: [{ indexed: true, name: "voter", type: "address" }],
    name: "VoterAdded", type: "event",
  },
  {
    anonymous: false,
    inputs: [{ indexed: true, name: "voter", type: "address" }],
    name: "VoterRemoved", type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "sessionId", type: "uint256" },
      { indexed: false, name: "title", type: "string" },
      { indexed: false, name: "durationSec", type: "uint256" },
    ],
    name: "SessionCreated", type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "sessionId", type: "uint256" },
      { indexed: false, name: "endTime", type: "uint256" },
    ],
    name: "SessionOpened", type: "event",
  },
  {
    anonymous: false,
    inputs: [{ indexed: true, name: "sessionId", type: "uint256" }],
    name: "SessionClosed", type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "sessionId", type: "uint256" },
      { indexed: true, name: "voter",     type: "address" },
      { indexed: true, name: "projectId", type: "uint256" },
    ],
    name: "VoteCast", type: "event",
  },
] as const;
