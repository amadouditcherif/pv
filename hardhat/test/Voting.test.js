const { expect } = require("chai");
const { ethers }  = require("hardhat");

/**
 * Tests — ProjectVoting
 * Scénario : 3 projets, 10 étudiants
 * Chaque étudiant vote pour LE MEILLEUR projet (un seul choix par session)
 *
 * Couvre les exigences PDF :
 *   ✅ Test d'une write-function  (vote)
 *   ✅ Test d'un event            (VoteCast, SessionOpened, SessionClosed)
 *   ✅ Test d'un require (erreur) (double vote, non-whitelisté, session fermée)
 */
describe("ProjectVoting — 3 projets, 10 étudiants", function () {

  let voting;
  let owner;
  let students; // 10 signataires

  // ── Setup ──────────────────────────────────────────────────────────────────
  beforeEach(async function () {
    const signers = await ethers.getSigners();
    owner    = signers[0];
    students = signers.slice(1, 11); // 10 étudiants

    const Voting = await ethers.getContractFactory("ProjectVoting");
    voting = await Voting.deploy();
    await voting.waitForDeployment();

    // Ajouter 3 projets
    await voting.connect(owner).addProject(
      "UniVer – VK Mini App",
      "Умный студенческий ассистент на VK Mini Apps"
    );
    await voting.connect(owner).addProject(
      "BlockVote – DApp голосования",
      "Децентрализованная система голосования на Ethereum"
    );
    await voting.connect(owner).addProject(
      "StudyTracker",
      "Отслеживание заданий и геймификация для студентов"
    );

    // Enregistrer 10 étudiants comme voters
    for (const student of students) {
      await voting.connect(owner).addVoter(student.address);
    }
  });

  // ══════════════════════════════════════════════════════════════════════════
  // BLOC 1 — Gestion des projets (Admin)
  // ══════════════════════════════════════════════════════════════════════════

  describe("Gestion des projets (Admin)", function () {

    it("L'owner peut ajouter des projets et les lire", async function () {
      expect(await voting.getProjectsCount()).to.equal(3);
      const [name, desc, active] = await voting.getProject(0);
      expect(name).to.equal("UniVer – VK Mini App");
      expect(active).to.be.true;
    });

    it("Un non-admin ne peut PAS ajouter de projet (require)", async function () {
      await expect(
        voting.connect(students[0]).addProject("Hack", "Unauthorized")
      ).to.be.revertedWith("Only admin can perform this action");
    });

    it("Un nom de projet vide est rejeté (require)", async function () {
      await expect(
        voting.connect(owner).addProject("", "desc")
      ).to.be.revertedWith("Project name cannot be empty");
    });

    it("L'owner peut désactiver / réactiver un projet", async function () {
      await voting.connect(owner).toggleProject(1);
      const [,, active] = await voting.getProject(1);
      expect(active).to.be.false;

      await voting.connect(owner).toggleProject(1);
      const [,, active2] = await voting.getProject(1);
      expect(active2).to.be.true;
    });

  });

  // ══════════════════════════════════════════════════════════════════════════
  // BLOC 2 — Gestion des voters (Admin)
  // ══════════════════════════════════════════════════════════════════════════

  describe("Gestion des voters (Admin)", function () {

    it("10 étudiants sont bien enregistrés", async function () {
      expect(await voting.getVotersCount()).to.equal(10);
      for (const s of students) {
        expect(await voting.isVoter(s.address)).to.be.true;
      }
    });

    it("L'owner peut retirer un voter", async function () {
      await voting.connect(owner).removeVoter(students[0].address);
      expect(await voting.isVoter(students[0].address)).to.be.false;
      expect(await voting.getVotersCount()).to.equal(9);
    });

    it("Un adresse déjà voter ne peut pas être ajoutée deux fois (require)", async function () {
      await expect(
        voting.connect(owner).addVoter(students[0].address)
      ).to.be.revertedWith("Already a registered voter");
    });

    it("Un non-admin ne peut pas ajouter de voter (require)", async function () {
      const newAddr = ethers.Wallet.createRandom().address;
      await expect(
        voting.connect(students[0]).addVoter(newAddr)
      ).to.be.revertedWith("Only admin can perform this action");
    });

  });

  // ══════════════════════════════════════════════════════════════════════════
  // BLOC 3 — Gestion des sessions (Admin)
  // ══════════════════════════════════════════════════════════════════════════

  describe("Gestion des sessions (Admin)", function () {

    it("L'owner peut créer une session avec délai 24h", async function () {
      await voting.connect(owner).createSession("Vote S6 – 24h", 86400, [0, 1, 2]);
      expect(await voting.getSessionsCount()).to.equal(1);
      const [title,,, isOpen] = await voting.getSession(0);
      expect(title).to.equal("Vote S6 – 24h");
      expect(isOpen).to.be.false;
    });

    it("L'owner peut créer une session avec délai 48h", async function () {
      await voting.connect(owner).createSession("Vote S6 – 48h", 172800, [0, 1, 2]);
      const [,, endTimeStored] = await voting.getSession(0);
      // Avant ouverture, endTime stocke la durée en secondes
      expect(endTimeStored).to.equal(172800);
    });

    it("Une session avec moins de 2 projets est rejetée (require)", async function () {
      await expect(
        voting.connect(owner).createSession("Bad", 3600, [0])
      ).to.be.revertedWith("At least 2 projects required");
    });

    it("L'owner peut ouvrir une session — le timer démarre", async function () {
      await voting.connect(owner).createSession("Session", 3600, [0, 1, 2]);
      await voting.connect(owner).openSession(0);
      const [,, endTime, isOpen] = await voting.getSession(0);
      expect(isOpen).to.be.true;
      expect(endTime).to.be.gt(0n);
    });

    it("L'owner peut fermer une session manuellement", async function () {
      await voting.connect(owner).createSession("Session", 3600, [0, 1, 2]);
      await voting.connect(owner).openSession(0);
      await voting.connect(owner).closeSession(0);
      const [,,, isOpen] = await voting.getSession(0);
      expect(isOpen).to.be.false;
    });

    it("On ne peut pas ouvrir deux fois la même session (require)", async function () {
      await voting.connect(owner).createSession("Session", 3600, [0, 1, 2]);
      await voting.connect(owner).openSession(0);
      await expect(
        voting.connect(owner).openSession(0)
      ).to.be.revertedWith("Session already open");
    });

  });

  // ══════════════════════════════════════════════════════════════════════════
  // BLOC 4 — Vote des étudiants : write-function + events + requires
  // ══════════════════════════════════════════════════════════════════════════

  describe("Vote des étudiants (10 étudiants, 3 projets)", function () {

    const sessionId = 0;

    beforeEach(async function () {
      await voting.connect(owner).createSession("Vote Promo 2024", 86400, [0, 1, 2]);
      await voting.connect(owner).openSession(sessionId);
    });

    // ── PDF REQUIS : Test d'une write-function ──────────────────────────────

    it("[WRITE] 10 étudiants votent pour le meilleur projet", async function () {
      // Distribution : 4 votes projet 0, 3 votes projet 1, 3 votes projet 2
      await voting.connect(students[0]).vote(sessionId, 0);
      await voting.connect(students[1]).vote(sessionId, 0);
      await voting.connect(students[2]).vote(sessionId, 0);
      await voting.connect(students[3]).vote(sessionId, 0);
      await voting.connect(students[4]).vote(sessionId, 1);
      await voting.connect(students[5]).vote(sessionId, 1);
      await voting.connect(students[6]).vote(sessionId, 1);
      await voting.connect(students[7]).vote(sessionId, 2);
      await voting.connect(students[8]).vote(sessionId, 2);
      await voting.connect(students[9]).vote(sessionId, 2);

      // Vérifier le nombre de votes par projet
      expect(await voting.getVoteCount(sessionId, 0)).to.equal(4);
      expect(await voting.getVoteCount(sessionId, 1)).to.equal(3);
      expect(await voting.getVoteCount(sessionId, 2)).to.equal(3);

      // Total = 10 votes
      expect(await voting.getTotalVotes(sessionId)).to.equal(10);

      // Gagnant = projet 0 (4 votes)
      const [winnerName, winnerVotes, winnerId] = await voting.getWinner(sessionId);
      expect(winnerName).to.equal("UniVer – VK Mini App");
      expect(winnerVotes).to.equal(4);
      expect(winnerId).to.equal(0);
    });

    // ── PDF REQUIS : Test d'un EVENT ──────────────────────────────────────

    it("[EVENT] VoteCast est émis avec les bons paramètres", async function () {
      await expect(
        voting.connect(students[0]).vote(sessionId, 1)
      )
        .to.emit(voting, "VoteCast")
        .withArgs(sessionId, students[0].address, 1);
    });

    it("[EVENT] SessionOpened est émis à l'ouverture", async function () {
      await voting.connect(owner).createSession("Session 2", 3600, [0, 1, 2]);
      const tx = await voting.connect(owner).openSession(1);
      const receipt = await tx.wait();
      // Vérifier que l'event SessionOpened a bien été émis avec sessionId=1
      const event = receipt.logs.find(log => {
        try { return voting.interface.parseLog(log)?.name === "SessionOpened"; }
        catch { return false; }
      });
      expect(event).to.not.be.undefined;
      const parsed = voting.interface.parseLog(event);
      expect(parsed.args[0]).to.equal(1n); // sessionId = 1
      expect(parsed.args[1]).to.be.gt(0n); // endTime > 0
    });

    it("[EVENT] SessionClosed est émis à la fermeture", async function () {
      await expect(voting.connect(owner).closeSession(sessionId))
        .to.emit(voting, "SessionClosed")
        .withArgs(sessionId);
    });

    // ── PDF REQUIS : Tests REQUIRE (scénarios d'erreur) ───────────────────

    it("[REQUIRE] Un non-voter ne peut PAS voter", async function () {
      const stranger = (await ethers.getSigners())[11]; // hors whitelist
      await expect(
        voting.connect(stranger).vote(sessionId, 0)
      ).to.be.revertedWith("You are not a registered voter");
    });

    it("[REQUIRE] Un voter ne peut PAS voter deux fois", async function () {
      await voting.connect(students[0]).vote(sessionId, 0);
      await expect(
        voting.connect(students[0]).vote(sessionId, 1)
      ).to.be.revertedWith("You have already voted in this session");
    });

    it("[REQUIRE] On ne peut PAS voter dans une session fermée", async function () {
      await voting.connect(owner).closeSession(sessionId);
      await expect(
        voting.connect(students[0]).vote(sessionId, 0)
      ).to.be.revertedWith("Voting session is not open");
    });

    it("[REQUIRE] On ne peut PAS voter pour un projet hors session", async function () {
      // La session contient projets [0,1,2] — projet 3 n'est pas dedans
      await voting.connect(owner).addProject("Extra", "not in session");
      await expect(
        voting.connect(students[0]).vote(sessionId, 3)
      ).to.be.revertedWith("Project not part of this session");
    });

    // ── Tests supplémentaires ─────────────────────────────────────────────

    it("checkVoted retourne true après vote", async function () {
      await voting.connect(students[0]).vote(sessionId, 0);
      expect(await voting.checkVoted(sessionId, students[0].address)).to.be.true;
    });

    it("checkVoted retourne false avant vote", async function () {
      expect(await voting.checkVoted(sessionId, students[0].address)).to.be.false;
    });

    it("getVoterChoice retourne le bon projet après vote", async function () {
      await voting.connect(students[0]).vote(sessionId, 2);
      expect(await voting.getVoterChoice(sessionId, students[0].address)).to.equal(2);
    });

    it("getWinner retourne 0 votes si personne n'a voté", async function () {
      const [name, votes] = await voting.getWinner(sessionId);
      expect(votes).to.equal(0);
    });

    it("un seul vote suffit pour avoir un gagnant", async function () {
      await voting.connect(students[0]).vote(sessionId, 2);
      const [winnerName, winnerVotes, winnerId] = await voting.getWinner(sessionId);
      expect(winnerName).to.equal("StudyTracker");
      expect(winnerVotes).to.equal(1);
      expect(winnerId).to.equal(2);
    });

  });

});
