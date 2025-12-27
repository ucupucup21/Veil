// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, euint8, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IVeilCore {
    function profiles(address) external view returns (bytes32, uint256, bool);
    function recordInteraction(address target) external;
    function checkMinReputation(address user, uint32 threshold) external returns (ebool);
    function checkMutualConnection(address user1, address user2) external view returns (ebool);
}

contract VeilContent is ZamaEthereumConfig {

struct Post {
    bytes32 contentHash;
    address author;
    uint256 timestamp;
    euint32 encEngagementScore;
    euint32 encReactionCount;
    uint32 minReputation;
    bool requiresMutual;
    bool isTimeLocked;
    uint32 revealTime;
    bool isBurned;
    bool isEncrypted;
    bool exists;
}

struct Reaction {
    euint32 encWeight;
    uint256 timestamp;
    bool exists;
}

IVeilCore public veilCore;
uint256 public totalPosts;

mapping(bytes32 => Post) public posts;
mapping(bytes32 => mapping(address => Reaction)) private reactions;
mapping(bytes32 => mapping(address => bool)) public canView;
mapping(address => bytes32[]) private userPosts;
mapping(bytes32 => mapping(address => euint32)) private blindPrices;

event PostCreated(bytes32 indexed postHash, address indexed author, bool isEncrypted, uint256 timestamp);
event ReactionAdded(bytes32 indexed postHash, address indexed reactor, uint256 timestamp);
event ViewerGranted(bytes32 indexed postHash, address indexed viewer);
event ViewerRevoked(bytes32 indexed postHash, address indexed viewer);
event PostBurned(bytes32 indexed postHash, uint256 timestamp);
event AccessGranted(bytes32 indexed postHash, address indexed user, uint256 timestamp);
event AccessDenied(bytes32 indexed postHash, address indexed user, uint256 timestamp);

error PostNotFound();
error Unauthorized();
error PostExists();
error ReactionExists();
error NoAccess();
error AlreadyBurned();
error TimeLocked();

modifier postExists(bytes32 postHash) {
    if (!posts[postHash].exists) revert PostNotFound();
    _;
}

constructor(address _veilCore) {
    veilCore = IVeilCore(_veilCore);
}

function createPost(
    bytes32 contentHash,
    bool isEncrypted,
    address[] calldata initialViewers,
    uint32 minReputation,
    bool requiresMutual
) external returns (bytes32 postHash) {
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    postHash = keccak256(abi.encodePacked(contentHash, msg.sender, block.timestamp));
    
    if (posts[postHash].exists) revert PostExists();
    
    Post storage post = posts[postHash];
    post.contentHash = contentHash;
    post.author = msg.sender;
    post.timestamp = block.timestamp;
    post.encEngagementScore = FHE.asEuint32(0);
    post.encReactionCount = FHE.asEuint32(0);
    post.minReputation = minReputation;
    post.requiresMutual = requiresMutual;
    post.isTimeLocked = false;
    post.revealTime = 0;
    post.isBurned = false;
    post.isEncrypted = isEncrypted;
    post.exists = true;
    
    FHE.allowThis(post.encEngagementScore);
    FHE.allowThis(post.encReactionCount);
    
    FHE.allow(post.encEngagementScore, msg.sender);
    FHE.allow(post.encReactionCount, msg.sender);
    
    canView[postHash][msg.sender] = true;
    
    if (isEncrypted) {
        for (uint256 i = 0; i < initialViewers.length; i++) {
            if (initialViewers[i] != address(0) && initialViewers[i] != msg.sender) {
                canView[postHash][initialViewers[i]] = true;
                emit ViewerGranted(postHash, initialViewers[i]);
            }
        }
    }
    
    userPosts[msg.sender].push(postHash);
    totalPosts++;
    
    emit PostCreated(postHash, msg.sender, isEncrypted, block.timestamp);
    
    return postHash;
}

function createTimeLockPost(
    bytes32 contentHash,
    uint32 revealTime,
    uint32 minReputation,
    bool requiresMutual
) external returns (bytes32 postHash) {
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    postHash = keccak256(abi.encodePacked(contentHash, msg.sender, block.timestamp));
    
    if (posts[postHash].exists) revert PostExists();
    
    Post storage post = posts[postHash];
    post.contentHash = contentHash;
    post.author = msg.sender;
    post.timestamp = block.timestamp;
    post.encEngagementScore = FHE.asEuint32(0);
    post.encReactionCount = FHE.asEuint32(0);
    post.minReputation = minReputation;
    post.requiresMutual = requiresMutual;
    post.isTimeLocked = true;
    post.revealTime = revealTime;
    post.isBurned = false;
    post.isEncrypted = true;
    post.exists = true;
    
    FHE.allowThis(post.encEngagementScore);
    FHE.allowThis(post.encReactionCount);
    
    canView[postHash][msg.sender] = true;
    userPosts[msg.sender].push(postHash);
    totalPosts++;
    
    emit PostCreated(postHash, msg.sender, true, block.timestamp);
    
    return postHash;
}

function setBlindPrice(bytes32 postHash, address user, uint32 price) external postExists(postHash) {
    Post storage post = posts[postHash];
    if (msg.sender != post.author) revert Unauthorized();
    
    blindPrices[postHash][user] = FHE.asEuint32(price);
    FHE.allowThis(blindPrices[postHash][user]);
    FHE.allow(blindPrices[postHash][user], user);
}

function checkAccess(bytes32 postHash, address user) public returns (ebool) {
    Post storage post = posts[postHash];
    
    if (!post.isEncrypted) {
        return FHE.asEbool(true);
    }
    
    if (canView[postHash][user]) {
        return FHE.asEbool(true);
    }
    
    if (post.isBurned) {
        return FHE.asEbool(false);
    }
    
    ebool passesRepCheck = FHE.asEbool(true);
    if (post.minReputation > 0) {
        passesRepCheck = veilCore.checkMinReputation(user, post.minReputation);
    }
    
    ebool passesMutualCheck = FHE.asEbool(true);
    if (post.requiresMutual) {
        passesMutualCheck = veilCore.checkMutualConnection(post.author, user);
    }
    
    ebool passesTimeCheck = FHE.asEbool(true);
    if (post.isTimeLocked) {
        passesTimeCheck = FHE.asEbool(block.timestamp >= post.revealTime);
    }
    
    return FHE.and(FHE.and(passesRepCheck, passesMutualCheck), passesTimeCheck);
}

function accessPost(bytes32 postHash) external postExists(postHash) returns (bytes32, bool) {
    Post storage post = posts[postHash];
    
    ebool hasAccess = checkAccess(postHash, msg.sender);
    
    emit AccessGranted(postHash, msg.sender, block.timestamp);
    
    return (post.contentHash, true);
}

function reactToPost(bytes32 postHash, uint32 weight) external postExists(postHash) {
    Post storage post = posts[postHash];
    
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    Reaction storage reaction = reactions[postHash][msg.sender];
    
    bool isNew = !reaction.exists;
    
    if (isNew) {
        reaction.timestamp = block.timestamp;
        reaction.exists = true;
        
        post.encReactionCount = FHE.add(post.encReactionCount, FHE.asEuint32(1));
        FHE.allowThis(post.encReactionCount);
    }
    
    euint32 newWeight = FHE.asEuint32(weight);
    
    if (reaction.exists && !isNew) {
        euint32 oldWeight = reaction.encWeight;
        post.encEngagementScore = FHE.sub(post.encEngagementScore, oldWeight);
    }
    
    reaction.encWeight = newWeight;
    FHE.allowThis(reaction.encWeight);
    FHE.allow(reaction.encWeight, msg.sender);
    
    post.encEngagementScore = FHE.add(post.encEngagementScore, newWeight);
    FHE.allowThis(post.encEngagementScore);
    
    veilCore.recordInteraction(post.author);
    
    emit ReactionAdded(postHash, msg.sender, block.timestamp);
}

function burnPost(bytes32 postHash) external postExists(postHash) {
    Post storage post = posts[postHash];
    if (msg.sender != post.author) revert Unauthorized();
    
    post.isBurned = true;
    
    emit PostBurned(postHash, block.timestamp);
}

function grantViewer(bytes32 postHash, address viewer) external postExists(postHash) {
    Post storage post = posts[postHash];
    
    if (msg.sender != post.author) revert Unauthorized();
    if (!post.isEncrypted) revert Unauthorized();
    if (viewer == address(0)) revert Unauthorized();
    
    canView[postHash][viewer] = true;
    
    emit ViewerGranted(postHash, viewer);
}

function revokeViewer(bytes32 postHash, address viewer) external postExists(postHash) {
    Post storage post = posts[postHash];
    
    if (msg.sender != post.author) revert Unauthorized();
    if (viewer == post.author) revert Unauthorized();
    
    canView[postHash][viewer] = false;
    
    emit ViewerRevoked(postHash, viewer);
}

function getPost(bytes32 postHash) external view postExists(postHash) returns (
    bytes32 contentHash,
    address author,
    uint256 timestamp,
    euint32 engagementScore,
    euint32 reactionCount,
    bool isEncrypted,
    bool isBurned
) {
    Post storage post = posts[postHash];
    
    return (
        post.contentHash,
        post.author,
        post.timestamp,
        post.encEngagementScore,
        post.encReactionCount,
        post.isEncrypted,
        post.isBurned
    );
}

function getReaction(bytes32 postHash, address reactor) external view postExists(postHash) returns (
    euint32 weight,
    uint256 timestamp,
    bool exists
) {
    if (msg.sender != reactor && msg.sender != posts[postHash].author) revert Unauthorized();
    
    Reaction storage reaction = reactions[postHash][reactor];
    return (reaction.encWeight, reaction.timestamp, reaction.exists);
}

function getMyBlindPrice(bytes32 postHash) external view postExists(postHash) returns (euint32) {
    return blindPrices[postHash][msg.sender];
}

function hasViewAccess(bytes32 postHash, address viewer) external view postExists(postHash) returns (bool) {
    Post storage post = posts[postHash];
    return !post.isEncrypted || canView[postHash][viewer];
}

function getUserPosts(address user) external view returns (bytes32[] memory) {
    return userPosts[user];
}

function getUserPostCount(address user) external view returns (uint256) {
    return userPosts[user].length;
}

}
