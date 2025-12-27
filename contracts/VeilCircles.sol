// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, euint8, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IVeilCore {
    function profiles(address) external view returns (bytes32, uint256, bool);
    function recordInteraction(address target) external;
}

contract VeilCircles is ZamaEthereumConfig {

struct Circle {
    bytes32 circleId;
    address founder;
    bytes32 descriptionHash;
    uint256 createdAt;
    euint32 encMemberCount;
    euint32 encTreasuryBalance;
    ebool encIsOpen;
    bool exists;
    bool isActive;
}

struct Member {
    uint256 joinedAt;
    euint32 encContributionPoints;
    euint32 encVotingPower;
    ebool encIsActive;
    ebool encIsCore;
    bool plainExists;
}

struct Proposal {
    bytes32 proposalHash;
    uint256 createdAt;
    uint256 votingEnds;
    euint32 encYesVotes;
    euint32 encNoVotes;
    euint32 encTotalVoted;
    uint8 finalResult;
    bool executed;
    bool finalized;
}

IVeilCore public veilCore;
uint256 public totalCircles;

mapping(bytes32 => Circle) public circles;
mapping(bytes32 => mapping(address => Member)) private members;
mapping(bytes32 => Proposal[]) public proposals;
mapping(bytes32 => mapping(address => mapping(uint256 => ebool))) private hasVoted;
mapping(bytes32 => mapping(address => uint256)) private memberPayments;

event CircleCreated(bytes32 indexed circleId, address indexed founder, uint256 timestamp);
event MemberJoined(bytes32 indexed circleId, address indexed member);
event MemberContributed(bytes32 indexed circleId, address indexed member);
event ProposalCreated(bytes32 indexed circleId, uint256 indexed proposalIndex);
event VoteCast(bytes32 indexed circleId, uint256 indexed proposalIndex, address indexed voter);
event ProposalFinalized(bytes32 indexed circleId, uint256 indexed proposalIndex, uint8 result);
event ProposalExecuted(bytes32 indexed circleId, uint256 indexed proposalIndex);

error CircleNotFound();
error NotMember();
error Unauthorized();
error InvalidParameters();
error AlreadyVoted();
error VotingEnded();
error VotingActive();
error NotFinalized();

modifier circleExists(bytes32 circleId) {
    if (!circles[circleId].exists) revert CircleNotFound();
    _;
}

constructor(address _veilCore) {
    veilCore = IVeilCore(_veilCore);
}

function createCircle(
    bytes32 descriptionHash,
    bool initialIsOpen
) external returns (bytes32 circleId) {
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    circleId = keccak256(abi.encodePacked(msg.sender, descriptionHash, block.timestamp, totalCircles));
    
    Circle storage circle = circles[circleId];
    circle.circleId = circleId;
    circle.founder = msg.sender;
    circle.descriptionHash = descriptionHash;
    circle.createdAt = block.timestamp;
    circle.exists = true;
    circle.isActive = true;
    
    circle.encMemberCount = FHE.asEuint32(1);
    circle.encTreasuryBalance = FHE.asEuint32(0);
    circle.encIsOpen = FHE.asEbool(initialIsOpen);
    
    FHE.allowThis(circle.encMemberCount);
    FHE.allowThis(circle.encTreasuryBalance);
    FHE.allowThis(circle.encIsOpen);
    
    FHE.allow(circle.encMemberCount, msg.sender);
    FHE.allow(circle.encTreasuryBalance, msg.sender);
    FHE.allow(circle.encIsOpen, msg.sender);
    
    Member storage founder = members[circleId][msg.sender];
    founder.joinedAt = block.timestamp;
    founder.encContributionPoints = FHE.asEuint32(100);
    founder.encVotingPower = FHE.asEuint32(100);
    founder.encIsActive = FHE.asEbool(true);
    founder.encIsCore = FHE.asEbool(true);
    founder.plainExists = true;
    
    FHE.allowThis(founder.encContributionPoints);
    FHE.allowThis(founder.encVotingPower);
    FHE.allowThis(founder.encIsActive);
    FHE.allowThis(founder.encIsCore);
    
    FHE.allow(founder.encContributionPoints, msg.sender);
    FHE.allow(founder.encVotingPower, msg.sender);
    
    totalCircles++;
    
    emit CircleCreated(circleId, msg.sender, block.timestamp);
    
    return circleId;
}

function joinCircle(bytes32 circleId) external payable circleExists(circleId) {
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    Member storage member = members[circleId][msg.sender];
    if (member.plainExists) revert InvalidParameters();
    
    Circle storage circle = circles[circleId];
    
    uint256 payment = msg.value;
    
    member.joinedAt = block.timestamp;
    member.encContributionPoints = FHE.asEuint32(10);
    
    ebool hasPaid = FHE.asEbool(payment > 0);
    member.encVotingPower = FHE.select(hasPaid, FHE.asEuint32(50), FHE.asEuint32(10));
    
    member.encIsActive = FHE.asEbool(true);
    member.encIsCore = FHE.asEbool(false);
    member.plainExists = true;
    
    FHE.allowThis(member.encContributionPoints);
    FHE.allowThis(member.encVotingPower);
    FHE.allowThis(member.encIsActive);
    FHE.allowThis(member.encIsCore);
    
    FHE.allow(member.encContributionPoints, msg.sender);
    FHE.allow(member.encVotingPower, msg.sender);
    
    circle.encMemberCount = FHE.add(circle.encMemberCount, FHE.asEuint32(1));
    
    if (payment > 0 && payment <= type(uint32).max) {
        circle.encTreasuryBalance = FHE.add(
            circle.encTreasuryBalance,
            FHE.asEuint32(uint32(payment))
        );
    }
    
    FHE.allowThis(circle.encMemberCount);
    FHE.allowThis(circle.encTreasuryBalance);
    
    memberPayments[circleId][msg.sender] = payment;
    
    veilCore.recordInteraction(circle.founder);
    
    emit MemberJoined(circleId, msg.sender);
}

function contribute(bytes32 circleId, uint32 points) external circleExists(circleId) {
    Member storage member = members[circleId][msg.sender];
    if (!member.plainExists) revert NotMember();
    
    euint32 encPoints = FHE.asEuint32(points);
    member.encContributionPoints = FHE.add(member.encContributionPoints, encPoints);
    
    // Calculate voting power bonus: points / 10 in plaintext, then encrypt
    uint32 vpBonusPlain = points / 10;
    euint32 vpBonus = FHE.asEuint32(vpBonusPlain);
    member.encVotingPower = FHE.add(member.encVotingPower, vpBonus);
    
    FHE.allowThis(member.encContributionPoints);
    FHE.allowThis(member.encVotingPower);
    
    emit MemberContributed(circleId, msg.sender);
}

function createProposal(
    bytes32 circleId,
    bytes32 proposalHash,
    uint256 votingPeriod
) external circleExists(circleId) returns (uint256 proposalIndex) {
    Member storage member = members[circleId][msg.sender];
    if (!member.plainExists) revert NotMember();
    if (votingPeriod < 1 hours || votingPeriod > 30 days) revert InvalidParameters();
    
    Proposal memory proposal = Proposal({
        proposalHash: proposalHash,
        createdAt: block.timestamp,
        votingEnds: block.timestamp + votingPeriod,
        encYesVotes: FHE.asEuint32(0),
        encNoVotes: FHE.asEuint32(0),
        encTotalVoted: FHE.asEuint32(0),
        finalResult: 0,
        executed: false,
        finalized: false
    });
    
    FHE.allowThis(proposal.encYesVotes);
    FHE.allowThis(proposal.encNoVotes);
    FHE.allowThis(proposal.encTotalVoted);
    
    proposals[circleId].push(proposal);
    proposalIndex = proposals[circleId].length - 1;
    
    emit ProposalCreated(circleId, proposalIndex);
    
    return proposalIndex;
}

function vote(
    bytes32 circleId,
    uint256 proposalIndex,
    bool voteYes
) external circleExists(circleId) {
    if (proposalIndex >= proposals[circleId].length) revert InvalidParameters();
    
    Member storage member = members[circleId][msg.sender];
    if (!member.plainExists) revert NotMember();
    
    Proposal storage proposal = proposals[circleId][proposalIndex];
    
    if (block.timestamp >= proposal.votingEnds) revert VotingEnded();
    
    ebool alreadyVoted = hasVoted[circleId][msg.sender][proposalIndex];
    euint32 votingPower = member.encVotingPower;
    
    ebool isYes = FHE.asEbool(voteYes);
    
    euint32 yesIncrement = FHE.select(isYes, votingPower, FHE.asEuint32(0));
    euint32 noIncrement = FHE.select(isYes, FHE.asEuint32(0), votingPower);
    
    euint32 alreadyVotedPenalty = FHE.select(alreadyVoted, votingPower, FHE.asEuint32(0));
    
    proposal.encYesVotes = FHE.sub(FHE.add(proposal.encYesVotes, yesIncrement), alreadyVotedPenalty);
    proposal.encNoVotes = FHE.sub(FHE.add(proposal.encNoVotes, noIncrement), alreadyVotedPenalty);
    
    euint32 totalChange = FHE.select(alreadyVoted, FHE.asEuint32(0), votingPower);
    proposal.encTotalVoted = FHE.add(proposal.encTotalVoted, totalChange);
    
    hasVoted[circleId][msg.sender][proposalIndex] = FHE.asEbool(true);
    
    FHE.allowThis(proposal.encYesVotes);
    FHE.allowThis(proposal.encNoVotes);
    FHE.allowThis(proposal.encTotalVoted);
    FHE.allowThis(hasVoted[circleId][msg.sender][proposalIndex]);
    
    emit VoteCast(circleId, proposalIndex, msg.sender);
}

function finalizeProposal(
    bytes32 circleId,
    uint256 proposalIndex,
    uint32 yesVotes,
    uint32 noVotes,
    bytes memory decryptionProof
) external circleExists(circleId) {
    if (proposalIndex >= proposals[circleId].length) revert InvalidParameters();
    
    Proposal storage proposal = proposals[circleId][proposalIndex];
    
    if (block.timestamp < proposal.votingEnds) revert VotingActive();
    if (proposal.finalized) revert InvalidParameters();
    
    bytes32[] memory ciphertextHandles = new bytes32[](2);
    ciphertextHandles[0] = FHE.toBytes32(proposal.encYesVotes);
    ciphertextHandles[1] = FHE.toBytes32(proposal.encNoVotes);
    bytes memory abiEncodedCleartexts = abi.encode(yesVotes, noVotes);
    FHE.checkSignatures(ciphertextHandles, abiEncodedCleartexts, decryptionProof);
    
    uint8 result;
    if (yesVotes > noVotes) {
        result = 1;
    } else if (noVotes > yesVotes) {
        result = 2;
    } else {
        result = 3;
    }
    
    proposal.finalResult = result;
    proposal.finalized = true;
    
    emit ProposalFinalized(circleId, proposalIndex, result);
}

function executeProposal(bytes32 circleId, uint256 proposalIndex) external circleExists(circleId) {
    if (proposalIndex >= proposals[circleId].length) revert InvalidParameters();
    
    Proposal storage proposal = proposals[circleId][proposalIndex];
    
    if (!proposal.finalized) revert NotFinalized();
    if (proposal.executed) revert InvalidParameters();
    if (proposal.finalResult != 1) revert InvalidParameters();
    
    proposal.executed = true;
    
    emit ProposalExecuted(circleId, proposalIndex);
}

function promoteToCore(bytes32 circleId, address member) external circleExists(circleId) {
    if (circles[circleId].founder != msg.sender) revert Unauthorized();
    
    Member storage memberData = members[circleId][member];
    if (!memberData.plainExists) revert NotMember();
    
    memberData.encIsCore = FHE.asEbool(true);
    FHE.allowThis(memberData.encIsCore);
}

function leaveCircle(bytes32 circleId) external circleExists(circleId) {
    if (circles[circleId].founder == msg.sender) revert Unauthorized();
    
    Member storage member = members[circleId][msg.sender];
    if (!member.plainExists) revert NotMember();
    
    member.encIsActive = FHE.asEbool(false);
    
    circles[circleId].encMemberCount = FHE.sub(
        circles[circleId].encMemberCount,
        FHE.asEuint32(1)
    );
    
    FHE.allowThis(member.encIsActive);
    FHE.allowThis(circles[circleId].encMemberCount);
}

function getCircle(bytes32 circleId) external view circleExists(circleId) returns (
    address founder,
    bytes32 descriptionHash,
    uint256 createdAt,
    bool exists,
    bool isActive
) {
    Circle storage circle = circles[circleId];
    return (circle.founder, circle.descriptionHash, circle.createdAt, circle.exists, circle.isActive);
}

function getEncryptedCircleData(bytes32 circleId) external view circleExists(circleId) returns (
    euint32 memberCount,
    euint32 treasuryBalance,
    ebool isOpen
) {
    if (circles[circleId].founder != msg.sender && !members[circleId][msg.sender].plainExists) {
        revert Unauthorized();
    }
    
    Circle storage circle = circles[circleId];
    return (circle.encMemberCount, circle.encTreasuryBalance, circle.encIsOpen);
}

function getMemberData(bytes32 circleId, address member) external view circleExists(circleId) returns (
    uint256 joinedAt,
    euint32 contributionPoints,
    euint32 votingPower,
    ebool isActive,
    ebool isCore,
    bool exists
) {
    if (msg.sender != member && circles[circleId].founder != msg.sender) revert Unauthorized();
    
    Member storage m = members[circleId][member];
    return (m.joinedAt, m.encContributionPoints, m.encVotingPower, m.encIsActive, m.encIsCore, m.plainExists);
}

function getProposal(bytes32 circleId, uint256 proposalIndex) external view circleExists(circleId) returns (
    bytes32 proposalHash,
    uint256 createdAt,
    uint256 votingEnds,
    euint32 yesVotes,
    euint32 noVotes,
    euint32 totalVoted,
    uint8 finalResult,
    bool executed,
    bool finalized
) {
    if (proposalIndex >= proposals[circleId].length) revert InvalidParameters();
    
    if (!members[circleId][msg.sender].plainExists) revert NotMember();
    
    Proposal storage p = proposals[circleId][proposalIndex];
    return (p.proposalHash, p.createdAt, p.votingEnds, p.encYesVotes, p.encNoVotes, p.encTotalVoted, p.finalResult, p.executed, p.finalized);
}

function getProposalCount(bytes32 circleId) external view circleExists(circleId) returns (uint256) {
    return proposals[circleId].length;
}

function hasVotedOnProposal(bytes32 circleId, address voter, uint256 proposalIndex) external view returns (ebool) {
    if (msg.sender != voter && circles[circleId].founder != msg.sender) revert Unauthorized();
    return hasVoted[circleId][voter][proposalIndex];
}

function isMember(bytes32 circleId, address user) external view returns (bool) {
    return members[circleId][user].plainExists;
}

}
