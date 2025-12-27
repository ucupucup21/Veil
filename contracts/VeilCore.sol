// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, euint8, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract VeilCore is ZamaEthereumConfig {

enum IdentityTier { Human, Contributor, Core }

struct Profile {
    bytes32 identityCommitment;
    uint256 createdAt;
    bool exists;
}

struct PrivateMetrics {
    euint32 encFollowerCount;
    euint32 encFollowingCount;
    euint32 encTotalInteractions;
    euint32 encActiveConnections;
    euint32 encReputationScore;
    euint32 encLastActivityTime;
    euint8 encIdentityTier;
}

struct Connection {
    euint32 encConnectionWeight;
    euint32 encSharedCircles;
    ebool encIsReciprocal;
    ebool encIsGhostFollow;
    uint256 connectedAt;
    uint256 lastInteractionTime;
    bool exists;
}

address public dao;
uint256 public totalProfiles;
uint256 public constant DECAY_THRESHOLD = 30 days;
uint256 public constant TIER_CONTRIBUTOR_THRESHOLD = 100;
uint256 public constant TIER_CORE_THRESHOLD = 500;

mapping(address => Profile) public profiles;
mapping(address => PrivateMetrics) private metrics;
mapping(bytes32 => mapping(bytes32 => Connection)) private connections;
mapping(address => bytes32) public addressToIdentity;
mapping(address => mapping(address => bool)) public hasBlocked;

event ProfileCreated(address indexed user, bytes32 identityCommitment, uint256 timestamp);
event ConnectionEstablished(bytes32 indexed identity1, bytes32 indexed identity2);
event ConnectionUpdated(bytes32 indexed identity1, bytes32 indexed identity2, uint256 timestamp);
event IdentityRevoked(address indexed user, uint256 timestamp);
event ReputationUpdated(address indexed user, uint256 timestamp);
event TierUpdated(address indexed user, uint8 newTier, uint256 timestamp);
event GhostFollowEstablished(bytes32 indexed identity1, bytes32 indexed identity2);

error ProfileExists();
error ProfileNotFound();
error Blocked();
error Unauthorized();
error InvalidCommitment();
error InvalidTier();

modifier onlyDAO() {
    if (msg.sender != dao) revert Unauthorized();
    _;
}

modifier profileExists() {
    if (!profiles[msg.sender].exists) revert ProfileNotFound();
    _;
}

constructor() {
    dao = msg.sender;
}

function createProfile(bytes32 identityCommitment) external {
    if (profiles[msg.sender].exists) revert ProfileExists();
    if (identityCommitment == bytes32(0)) revert InvalidCommitment();
    
    profiles[msg.sender] = Profile({
        identityCommitment: identityCommitment,
        createdAt: block.timestamp,
        exists: true
    });
    
    addressToIdentity[msg.sender] = identityCommitment;
    totalProfiles++;
    
    PrivateMetrics storage metric = metrics[msg.sender];
    metric.encFollowerCount = FHE.asEuint32(0);
    metric.encFollowingCount = FHE.asEuint32(0);
    metric.encTotalInteractions = FHE.asEuint32(0);
    metric.encActiveConnections = FHE.asEuint32(0);
    metric.encReputationScore = FHE.asEuint32(10);
    metric.encLastActivityTime = FHE.asEuint32(uint32(block.timestamp));
    metric.encIdentityTier = FHE.asEuint8(uint8(IdentityTier.Human));
    
    FHE.allowThis(metric.encFollowerCount);
    FHE.allowThis(metric.encFollowingCount);
    FHE.allowThis(metric.encTotalInteractions);
    FHE.allowThis(metric.encActiveConnections);
    FHE.allowThis(metric.encReputationScore);
    FHE.allowThis(metric.encLastActivityTime);
    FHE.allowThis(metric.encIdentityTier);
    
    FHE.allow(metric.encFollowerCount, msg.sender);
    FHE.allow(metric.encFollowingCount, msg.sender);
    FHE.allow(metric.encTotalInteractions, msg.sender);
    FHE.allow(metric.encActiveConnections, msg.sender);
    FHE.allow(metric.encReputationScore, msg.sender);
    FHE.allow(metric.encLastActivityTime, msg.sender);
    FHE.allow(metric.encIdentityTier, msg.sender);
    
    emit ProfileCreated(msg.sender, identityCommitment, block.timestamp);
}

function establishConnection(address target, uint32 weight, bool isGhost) external profileExists {
    if (!profiles[target].exists) revert ProfileNotFound();
    if (hasBlocked[target][msg.sender] || hasBlocked[msg.sender][target]) revert Blocked();
    if (target == msg.sender) revert Unauthorized();
    
    bytes32 identity1 = addressToIdentity[msg.sender];
    bytes32 identity2 = addressToIdentity[target];
    
    Connection storage conn = connections[identity1][identity2];
    
    bool isNew = !conn.exists;
    
    if (isNew) {
        conn.connectedAt = block.timestamp;
        conn.lastInteractionTime = block.timestamp;
        conn.exists = true;
        
        metrics[msg.sender].encFollowingCount = FHE.add(
            metrics[msg.sender].encFollowingCount,
            FHE.asEuint32(1)
        );
        metrics[target].encFollowerCount = FHE.add(
            metrics[target].encFollowerCount,
            FHE.asEuint32(1)
        );
        
        FHE.allowThis(metrics[msg.sender].encFollowingCount);
        FHE.allowThis(metrics[target].encFollowerCount);
        
        if (isGhost) {
            emit GhostFollowEstablished(identity1, identity2);
        } else {
            emit ConnectionEstablished(identity1, identity2);
        }
    }
    
    conn.encConnectionWeight = FHE.asEuint32(weight);
    conn.encIsGhostFollow = FHE.asEbool(isGhost);
    
    Connection storage reverseConn = connections[identity2][identity1];
    if (reverseConn.exists) {
        conn.encIsReciprocal = FHE.asEbool(true);
        reverseConn.encIsReciprocal = FHE.asEbool(true);
        FHE.allowThis(reverseConn.encIsReciprocal);
    } else {
        conn.encIsReciprocal = FHE.asEbool(false);
    }
    
    FHE.allowThis(conn.encConnectionWeight);
    FHE.allowThis(conn.encIsReciprocal);
    FHE.allowThis(conn.encIsGhostFollow);
    
    FHE.allow(conn.encConnectionWeight, msg.sender);
    FHE.allow(conn.encConnectionWeight, target);
    FHE.allow(conn.encIsReciprocal, msg.sender);
    FHE.allow(conn.encIsReciprocal, target);
    
    _updateActivity(msg.sender);
    _updateActivity(target);
    
    emit ConnectionUpdated(identity1, identity2, block.timestamp);
}

function recordInteraction(address target) external profileExists {
    if (!profiles[target].exists) revert ProfileNotFound();
    
    metrics[msg.sender].encTotalInteractions = FHE.add(
        metrics[msg.sender].encTotalInteractions,
        FHE.asEuint32(1)
    );
    
    FHE.allowThis(metrics[msg.sender].encTotalInteractions);
    
    bytes32 identity1 = addressToIdentity[msg.sender];
    bytes32 identity2 = addressToIdentity[target];
    
    Connection storage conn = connections[identity1][identity2];
    if (conn.exists) {
        conn.lastInteractionTime = block.timestamp;
        conn.encConnectionWeight = FHE.add(conn.encConnectionWeight, FHE.asEuint32(1));
        FHE.allowThis(conn.encConnectionWeight);
    }
    
    _updateActivity(msg.sender);
    _gainReputation(msg.sender, 1);
}

function applyDecay(address user) external {
    if (!profiles[user].exists) revert ProfileNotFound();
    
    PrivateMetrics storage metric = metrics[user];
    
    uint32 currentTime = uint32(block.timestamp);
    euint32 encCurrentTime = FHE.asEuint32(currentTime);
    
    euint32 timeSinceActivity = FHE.sub(encCurrentTime, metric.encLastActivityTime);
    euint32 decayThreshold = FHE.asEuint32(uint32(DECAY_THRESHOLD));
    
    ebool shouldDecay = FHE.gt(timeSinceActivity, decayThreshold);
    
    euint32 decayAmount = FHE.asEuint32(10);
    
    euint32 currentRep = metric.encReputationScore;
    ebool hasEnoughRep = FHE.gt(currentRep, decayAmount);
    
    euint32 newRep = FHE.select(
        FHE.and(shouldDecay, hasEnoughRep),
        FHE.sub(currentRep, decayAmount),
        currentRep
    );
    
    metric.encReputationScore = newRep;
    FHE.allowThis(metric.encReputationScore);
    
    emit ReputationUpdated(user, block.timestamp);
}

function checkMinReputation(address user, uint32 threshold) external returns (ebool) {
    if (!profiles[user].exists) revert ProfileNotFound();
    
    PrivateMetrics storage metric = metrics[user];
    return FHE.gt(metric.encReputationScore, FHE.asEuint32(threshold));
}

function checkMutualConnection(address user1, address user2) external view returns (ebool) {
    if (!profiles[user1].exists || !profiles[user2].exists) revert ProfileNotFound();
    
    bytes32 id1 = addressToIdentity[user1];
    bytes32 id2 = addressToIdentity[user2];
    
    Connection storage conn = connections[id1][id2];
    return conn.encIsReciprocal;
}

function checkMinConnections(address user, uint32 threshold) external returns (ebool) {
    if (!profiles[user].exists) revert ProfileNotFound();
    
    PrivateMetrics storage metric = metrics[user];
    return FHE.gt(metric.encActiveConnections, FHE.asEuint32(threshold));
}

function _updateActivity(address user) private {
    PrivateMetrics storage metric = metrics[user];
    metric.encLastActivityTime = FHE.asEuint32(uint32(block.timestamp));
    FHE.allowThis(metric.encLastActivityTime);
    
    _checkAndUpgradeTier(user);
}

function _gainReputation(address user, uint32 amount) private {
    PrivateMetrics storage metric = metrics[user];
    metric.encReputationScore = FHE.add(
        metric.encReputationScore,
        FHE.asEuint32(amount)
    );
    FHE.allowThis(metric.encReputationScore);
    
    emit ReputationUpdated(user, block.timestamp);
    
    _checkAndUpgradeTier(user);
}

function _checkAndUpgradeTier(address user) private {
    PrivateMetrics storage metric = metrics[user];
    
    ebool isContributor = FHE.gt(
        metric.encReputationScore,
        FHE.asEuint32(uint32(TIER_CONTRIBUTOR_THRESHOLD))
    );
    
    ebool isCore = FHE.gt(
        metric.encReputationScore,
        FHE.asEuint32(uint32(TIER_CORE_THRESHOLD))
    );
    
    euint8 newTier = FHE.select(
        isCore,
        FHE.asEuint8(uint8(IdentityTier.Core)),
        FHE.select(
            isContributor,
            FHE.asEuint8(uint8(IdentityTier.Contributor)),
            FHE.asEuint8(uint8(IdentityTier.Human))
        )
    );
    
    metric.encIdentityTier = newTier;
    FHE.allowThis(metric.encIdentityTier);
}

function blockAddress(address target) external profileExists {
    hasBlocked[msg.sender][target] = true;
}

function unblockAddress(address target) external profileExists {
    hasBlocked[msg.sender][target] = false;
}

function revokeIdentity() external profileExists {
    profiles[msg.sender].exists = false;
    delete addressToIdentity[msg.sender];
    
    emit IdentityRevoked(msg.sender, block.timestamp);
}

function updateDAO(address newDAO) external onlyDAO {
    dao = newDAO;
}

function getProfile(address user) external view returns (
    bytes32 identityCommitment,
    uint256 createdAt,
    bool exists
) {
    Profile storage profile = profiles[user];
    return (profile.identityCommitment, profile.createdAt, profile.exists);
}

function getPrivateMetrics(address user) external view returns (
    euint32 followers,
    euint32 following,
    euint32 interactions,
    euint32 activeConnections,
    euint32 reputation,
    euint32 lastActivity,
    euint8 tier
) {
    if (msg.sender != user && msg.sender != dao) revert Unauthorized();
    
    PrivateMetrics storage metric = metrics[user];
    return (
        metric.encFollowerCount,
        metric.encFollowingCount,
        metric.encTotalInteractions,
        metric.encActiveConnections,
        metric.encReputationScore,
        metric.encLastActivityTime,
        metric.encIdentityTier
    );
}

function getConnection(address user1, address user2) external view returns (
    euint32 weight,
    euint32 sharedCircles,
    ebool isReciprocal,
    ebool isGhost,
    uint256 connectedAt,
    uint256 lastInteraction,
    bool exists
) {
    if (msg.sender != user1 && msg.sender != user2 && msg.sender != dao) revert Unauthorized();
    
    bytes32 id1 = addressToIdentity[user1];
    bytes32 id2 = addressToIdentity[user2];
    
    Connection storage conn = connections[id1][id2];
    return (
        conn.encConnectionWeight,
        conn.encSharedCircles,
        conn.encIsReciprocal,
        conn.encIsGhostFollow,
        conn.connectedAt,
        conn.lastInteractionTime,
        conn.exists
    );
}

function isBlocked(address blocker, address target) external view returns (bool) {
    return hasBlocked[blocker][target];
}

}
