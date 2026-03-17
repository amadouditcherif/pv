const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("📦 Deploying with:", deployer.address);

  const Voting = await hre.ethers.getContractFactory("ProjectVoting");
  const voting = await Voting.deploy();
  await voting.waitForDeployment();

  const address = await voting.getAddress();
  console.log("✅ ProjectVoting deployed to:", address);

  // ── 3 проекта на русском ──────────────────────────────────────────────────
  const projects = [
    [
      "UniVer – VK Mini App",
      "Умный студенческий ассистент на платформе VK Mini Apps (React 18 + VKUI 5 + VK Bridge 2)"
    ],
    [
      "BlockVote – DApp голосования",
      "Децентрализованная система голосования на Ethereum с Hardhat, Solidity и Next.js"
    ],
    [
      "StudyTracker",
      "Приложение для отслеживания заданий, оценок и геймификации для студентов"
    ],
  ];

  for (const [name, desc] of projects) {
    await voting.addProject(name, desc);
    console.log("  ➕ Проект добавлен:", name);
  }

  // ── 10 студентов (локальные аккаунты Hardhat #1–#10) ─────────────────────
  const signers = await hre.ethers.getSigners();
  const voters = signers.slice(1, 11);
  for (const voter of voters) {
    await voting.addVoter(voter.address);
    console.log("  🎓 Студент зарегистрирован:", voter.address);
  }

  // ── Демо-сессия (24ч, проекты 0-1-2) ─────────────────────────────────────
  await voting.createSession("Голосование — промо 2024 — Лучший проект", 86400, [0, 1, 2]);
  console.log("  📅 Сессия создана: 'Голосование — промо 2024' (24ч, проекты 0-1-2)");

  console.log("\n══════════════════════════════════════════════════════════════");
  console.log("🔗 Адрес контракта:", address);
  console.log("📝 Скопируйте адрес в:");
  console.log("   frontend/src/contracts/deployedContracts.ts → CONTRACT_ADDRESS");
  console.log("══════════════════════════════════════════════════════════════\n");
}

main().catch((e) => { console.error(e); process.exit(1); });
