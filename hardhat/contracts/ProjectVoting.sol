// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ProjectVoting
 * @author Ba Amadou Di Cherif — RI-420946
 * @notice DApp de vote décentralisé sur des projets étudiants.
 *
 * Règles :
 *  - Seul l'admin (teacher/owner) peut ajouter des projets, des voters et gérer les sessions.
 *  - Seuls les voters whitelistés (étudiants enregistrés) peuvent voter.
 *  - Chaque étudiant vote UNE SEULE FOIS par session, en choisissant LE MEILLEUR projet.
 *  - Une session a une deadline configurable (ex: 24h, 48h).
 *  - L'admin peut ouvrir et fermer une session manuellement.
 */
contract ProjectVoting {

    struct Project {
        string  name;
        string  description;
        bool    active;
    }

    struct VotingSession {
        string    title;
        uint256   startTime;
        uint256   endTime;
        bool      isOpen;
        uint256[] projectIds;
    }

    address public owner;
    Project[]       public projects;
    VotingSession[] public sessions;

    mapping(address => bool)                            public isVoter;
    address[]                                           private voterList;
    mapping(uint256 => mapping(address => bool))        public hasVoted;
    mapping(uint256 => mapping(address => uint256))     public voterChoice;
    mapping(uint256 => mapping(uint256 => uint256))     public voteCount;

    event ProjectAdded(uint256 indexed projectId, string name);
    event VoterAdded(address indexed voter);
    event VoterRemoved(address indexed voter);
    event SessionCreated(uint256 indexed sessionId, string title, uint256 durationSec);
    event SessionOpened(uint256 indexed sessionId, uint256 endTime);
    event SessionClosed(uint256 indexed sessionId);
    event VoteCast(uint256 indexed sessionId, address indexed voter, uint256 indexed projectId);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only admin can perform this action");
        _;
    }

    modifier onlyVoter() {
        require(isVoter[msg.sender], "You are not a registered voter");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    // ─── ADMIN : Projets ──────────────────────────────────────────────────────

    function addProject(string calldata name, string calldata description) external onlyOwner {
        require(bytes(name).length > 0, "Project name cannot be empty");
        uint256 id = projects.length;
        projects.push(Project({ name: name, description: description, active: true }));
        emit ProjectAdded(id, name);
    }

    function toggleProject(uint256 projectId) external onlyOwner {
        require(projectId < projects.length, "Invalid project ID");
        projects[projectId].active = !projects[projectId].active;
    }

    // ─── ADMIN : Voters ───────────────────────────────────────────────────────

    function addVoter(address voter) external onlyOwner {
        require(voter != address(0), "Invalid address");
        require(!isVoter[voter], "Already a registered voter");
        isVoter[voter] = true;
        voterList.push(voter);
        emit VoterAdded(voter);
    }

    function removeVoter(address voter) external onlyOwner {
        require(isVoter[voter], "Not a registered voter");
        isVoter[voter] = false;
        emit VoterRemoved(voter);
    }

    function getVotersCount() external view returns (uint256 count) {
        for (uint256 i = 0; i < voterList.length; i++) {
            if (isVoter[voterList[i]]) count++;
        }
    }

    function getVoterList() external view returns (address[] memory result) {
        uint256 count = 0;
        for (uint256 i = 0; i < voterList.length; i++) {
            if (isVoter[voterList[i]]) count++;
        }
        result = new address[](count);
        uint256 j = 0;
        for (uint256 i = 0; i < voterList.length; i++) {
            if (isVoter[voterList[i]]) { result[j] = voterList[i]; j++; }
        }
    }

    // ─── ADMIN : Sessions ─────────────────────────────────────────────────────

    function createSession(string calldata title, uint256 durationSec, uint256[] calldata projectIds) external onlyOwner {
        require(bytes(title).length > 0, "Session title cannot be empty");
        require(durationSec > 0, "Duration must be > 0");
        require(projectIds.length >= 2, "At least 2 projects required");
        for (uint256 i = 0; i < projectIds.length; i++) {
            require(projectIds[i] < projects.length, "Invalid project ID");
        }
        uint256 sid = sessions.length;
        sessions.push(VotingSession({ title: title, startTime: 0, endTime: durationSec, isOpen: false, projectIds: projectIds }));
        emit SessionCreated(sid, title, durationSec);
    }

    function openSession(uint256 sessionId) external onlyOwner {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        require(!s.isOpen, "Session already open");
        require(s.startTime == 0, "Session already started");
        uint256 duration = s.endTime;
        s.startTime = block.timestamp;
        s.endTime   = block.timestamp + duration;
        s.isOpen    = true;
        emit SessionOpened(sessionId, s.endTime);
    }

    function closeSession(uint256 sessionId) external onlyOwner {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        require(s.isOpen, "Session is not open");
        s.isOpen = false;
        emit SessionClosed(sessionId);
    }

    // ─── VOTER : Vote ─────────────────────────────────────────────────────────

    /// @notice Voter pour le meilleur projet (un seul vote par session)
    function vote(uint256 sessionId, uint256 projectId) external onlyVoter {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        require(s.isOpen, "Voting session is not open");
        require(block.timestamp <= s.endTime, "Voting deadline has passed");
        require(!hasVoted[sessionId][msg.sender], "You have already voted in this session");

        bool found = false;
        for (uint256 i = 0; i < s.projectIds.length; i++) {
            if (s.projectIds[i] == projectId) { found = true; break; }
        }
        require(found, "Project not part of this session");
        require(projectId < projects.length && projects[projectId].active, "Project inactive or invalid");

        hasVoted[sessionId][msg.sender]    = true;
        voterChoice[sessionId][msg.sender] = projectId;
        voteCount[sessionId][projectId]++;

        emit VoteCast(sessionId, msg.sender, projectId);
    }

    // ─── VIEW ─────────────────────────────────────────────────────────────────

    function getProjectsCount() external view returns (uint256) { return projects.length; }

    function getProject(uint256 projectId) external view returns (string memory name, string memory description, bool active) {
        require(projectId < projects.length, "Invalid project ID");
        Project storage p = projects[projectId];
        return (p.name, p.description, p.active);
    }

    function getSessionsCount() external view returns (uint256) { return sessions.length; }

    function getSession(uint256 sessionId) external view returns (string memory title, uint256 startTime, uint256 endTime, bool isOpen, uint256[] memory projectIds) {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        return (s.title, s.startTime, s.endTime, s.isOpen, s.projectIds);
    }

    function isSessionExpired(uint256 sessionId) external view returns (bool) {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        if (s.startTime == 0) return false;
        return block.timestamp > s.endTime;
    }

    function getVoteCount(uint256 sessionId, uint256 projectId) external view returns (uint256) {
        return voteCount[sessionId][projectId];
    }

    function getTotalVotes(uint256 sessionId) external view returns (uint256 total) {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        for (uint256 i = 0; i < s.projectIds.length; i++) {
            total += voteCount[sessionId][s.projectIds[i]];
        }
    }

    function getWinner(uint256 sessionId) external view returns (string memory winnerName, uint256 votes, uint256 winnerId) {
        require(sessionId < sessions.length, "Invalid session ID");
        VotingSession storage s = sessions[sessionId];
        require(s.projectIds.length > 0, "No projects in session");
        uint256 best = 0;
        uint256 idx  = s.projectIds[0];
        for (uint256 i = 0; i < s.projectIds.length; i++) {
            uint256 pid = s.projectIds[i];
            uint256 cnt = voteCount[sessionId][pid];
            if (cnt > best) { best = cnt; idx = pid; }
        }
        return (projects[idx].name, best, idx);
    }

    function checkVoted(uint256 sessionId, address voter) external view returns (bool) {
        return hasVoted[sessionId][voter];
    }

    function getVoterChoice(uint256 sessionId, address voter) external view returns (uint256) {
        return voterChoice[sessionId][voter];
    }
}
