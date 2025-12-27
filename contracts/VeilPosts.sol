// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, euint8, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IVeilCore {
    function profiles(address) external view returns (bytes32, uint256, bool);
    function recordInteraction(address target) external;
}

contract VeilPosts is ZamaEthereumConfig {

struct Post {
    bytes32 contentHash;
    address author;
    uint256 timestamp;
    euint32 encUpvotes;
    euint32 encDownvotes;
    euint32 encCommentCount;
    bool isEncrypted;
    bool exists;
}

struct Comment {
    bytes32 contentHash;
    address author;
    bytes32 parentPostHash;
    uint256 timestamp;
    euint32 encUpvotes;
    euint32 encDownvotes;
    bool exists;
}

IVeilCore public veilCore;
uint256 public totalPosts;
uint256 public totalComments;

mapping(bytes32 => Post) public posts;
mapping(bytes32 => Comment) public comments;
mapping(bytes32 => bytes32[]) private postComments;
mapping(bytes32 => mapping(address => bool)) public canView;
mapping(bytes32 => mapping(address => bool)) public hasUpvoted;
mapping(bytes32 => mapping(address => bool)) public hasDownvoted;
mapping(bytes32 => mapping(address => bool)) public hasUpvotedComment;
mapping(bytes32 => mapping(address => bool)) public hasDownvotedComment;
mapping(address => bytes32[]) private userPosts;

event PostCreated(bytes32 indexed postHash, address indexed author, bool isEncrypted, uint256 timestamp);
event CommentCreated(bytes32 indexed commentHash, bytes32 indexed postHash, address indexed author, uint256 timestamp);
event PostVoted(bytes32 indexed postHash, address indexed voter, bool isUpvote, uint256 timestamp);
event CommentVoted(bytes32 indexed commentHash, address indexed voter, bool isUpvote, uint256 timestamp);
event ViewerGranted(bytes32 indexed postHash, address indexed viewer);
event ViewerRevoked(bytes32 indexed postHash, address indexed viewer);

error PostNotFound();
error CommentNotFound();
error Unauthorized();
error PostExists();
error AlreadyVoted();
error NoAccess();

modifier postExists(bytes32 postHash) {
    if (!posts[postHash].exists) revert PostNotFound();
    _;
}

modifier commentExists(bytes32 commentHash) {
    if (!comments[commentHash].exists) revert CommentNotFound();
    _;
}

constructor(address _veilCore) {
    veilCore = IVeilCore(_veilCore);
}

function createPost(
    bytes32 contentHash,
    bool isEncrypted,
    address[] calldata initialViewers
) external returns (bytes32 postHash) {
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    postHash = keccak256(abi.encodePacked(contentHash, msg.sender, block.timestamp));
    
    if (posts[postHash].exists) revert PostExists();
    
    Post storage post = posts[postHash];
    post.contentHash = contentHash;
    post.author = msg.sender;
    post.timestamp = block.timestamp;
    post.encUpvotes = FHE.asEuint32(0);
    post.encDownvotes = FHE.asEuint32(0);
    post.encCommentCount = FHE.asEuint32(0);
    post.isEncrypted = isEncrypted;
    post.exists = true;
    
    FHE.allowThis(post.encUpvotes);
    FHE.allowThis(post.encDownvotes);
    FHE.allowThis(post.encCommentCount);
    
    FHE.allow(post.encUpvotes, msg.sender);
    FHE.allow(post.encDownvotes, msg.sender);
    FHE.allow(post.encCommentCount, msg.sender);
    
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

function createComment(
    bytes32 postHash,
    bytes32 contentHash
) external postExists(postHash) returns (bytes32 commentHash) {
    Post storage post = posts[postHash];
    
    if (post.isEncrypted && !canView[postHash][msg.sender]) revert NoAccess();
    
    (,, bool exists) = veilCore.profiles(msg.sender);
    if (!exists) revert Unauthorized();
    
    commentHash = keccak256(abi.encodePacked(contentHash, msg.sender, postHash, block.timestamp));
    
    Comment storage comment = comments[commentHash];
    comment.contentHash = contentHash;
    comment.author = msg.sender;
    comment.parentPostHash = postHash;
    comment.timestamp = block.timestamp;
    comment.encUpvotes = FHE.asEuint32(0);
    comment.encDownvotes = FHE.asEuint32(0);
    comment.exists = true;
    
    FHE.allowThis(comment.encUpvotes);
    FHE.allowThis(comment.encDownvotes);
    
    FHE.allow(comment.encUpvotes, msg.sender);
    FHE.allow(comment.encDownvotes, msg.sender);
    
    postComments[postHash].push(commentHash);
    
    post.encCommentCount = FHE.add(post.encCommentCount, FHE.asEuint32(1));
    FHE.allowThis(post.encCommentCount);
    
    totalComments++;
    
    veilCore.recordInteraction(post.author);
    
    emit CommentCreated(commentHash, postHash, msg.sender, block.timestamp);
    
    return commentHash;
}

function upvotePost(bytes32 postHash) external postExists(postHash) {
    Post storage post = posts[postHash];
    
    if (post.isEncrypted && !canView[postHash][msg.sender]) revert NoAccess();
    if (hasUpvoted[postHash][msg.sender]) revert AlreadyVoted();
    
    if (hasDownvoted[postHash][msg.sender]) {
        post.encDownvotes = FHE.sub(post.encDownvotes, FHE.asEuint32(1));
        hasDownvoted[postHash][msg.sender] = false;
        FHE.allowThis(post.encDownvotes);
    }
    
    post.encUpvotes = FHE.add(post.encUpvotes, FHE.asEuint32(1));
    hasUpvoted[postHash][msg.sender] = true;
    
    FHE.allowThis(post.encUpvotes);
    
    veilCore.recordInteraction(post.author);
    
    emit PostVoted(postHash, msg.sender, true, block.timestamp);
}

function downvotePost(bytes32 postHash) external postExists(postHash) {
    Post storage post = posts[postHash];
    
    if (post.isEncrypted && !canView[postHash][msg.sender]) revert NoAccess();
    if (hasDownvoted[postHash][msg.sender]) revert AlreadyVoted();
    
    if (hasUpvoted[postHash][msg.sender]) {
        post.encUpvotes = FHE.sub(post.encUpvotes, FHE.asEuint32(1));
        hasUpvoted[postHash][msg.sender] = false;
        FHE.allowThis(post.encUpvotes);
    }
    
    post.encDownvotes = FHE.add(post.encDownvotes, FHE.asEuint32(1));
    hasDownvoted[postHash][msg.sender] = true;
    
    FHE.allowThis(post.encDownvotes);
    
    emit PostVoted(postHash, msg.sender, false, block.timestamp);
}

function upvoteComment(bytes32 commentHash) external commentExists(commentHash) {
    Comment storage comment = comments[commentHash];
    
    Post storage post = posts[comment.parentPostHash];
    if (post.isEncrypted && !canView[comment.parentPostHash][msg.sender]) revert NoAccess();
    
    if (hasUpvotedComment[commentHash][msg.sender]) revert AlreadyVoted();
    
    if (hasDownvotedComment[commentHash][msg.sender]) {
        comment.encDownvotes = FHE.sub(comment.encDownvotes, FHE.asEuint32(1));
        hasDownvotedComment[commentHash][msg.sender] = false;
        FHE.allowThis(comment.encDownvotes);
    }
    
    comment.encUpvotes = FHE.add(comment.encUpvotes, FHE.asEuint32(1));
    hasUpvotedComment[commentHash][msg.sender] = true;
    
    FHE.allowThis(comment.encUpvotes);
    
    veilCore.recordInteraction(comment.author);
    
    emit CommentVoted(commentHash, msg.sender, true, block.timestamp);
}

function downvoteComment(bytes32 commentHash) external commentExists(commentHash) {
    Comment storage comment = comments[commentHash];
    
    Post storage post = posts[comment.parentPostHash];
    if (post.isEncrypted && !canView[comment.parentPostHash][msg.sender]) revert NoAccess();
    
    if (hasDownvotedComment[commentHash][msg.sender]) revert AlreadyVoted();
    
    if (hasUpvotedComment[commentHash][msg.sender]) {
        comment.encUpvotes = FHE.sub(comment.encUpvotes, FHE.asEuint32(1));
        hasUpvotedComment[commentHash][msg.sender] = false;
        FHE.allowThis(comment.encUpvotes);
    }
    
    comment.encDownvotes = FHE.add(comment.encDownvotes, FHE.asEuint32(1));
    hasDownvotedComment[commentHash][msg.sender] = true;
    
    FHE.allowThis(comment.encDownvotes);
    
    emit CommentVoted(commentHash, msg.sender, false, block.timestamp);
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

function getPost(bytes32 postHash) external postExists(postHash) returns (
    bytes32 contentHash,
    address author,
    uint256 timestamp,
    euint32 upvotes,
    euint32 downvotes,
    euint32 commentCount,
    bool isEncrypted,
    bool hasAccess
) {
    Post storage post = posts[postHash];
    
    bool access = !post.isEncrypted || canView[postHash][msg.sender];
    
    if (!access) {
        return (
            bytes32(0),
            address(0),
            0,
            post.encUpvotes,
            post.encDownvotes,
            post.encCommentCount,
            post.isEncrypted,
            false
        );
    }
    
    return (
        post.contentHash,
        post.author,
        post.timestamp,
        post.encUpvotes,
        post.encDownvotes,
        post.encCommentCount,
        post.isEncrypted,
        true
    );
}

function getComment(bytes32 commentHash) external view commentExists(commentHash) returns (
    bytes32 contentHash,
    address author,
    bytes32 parentPostHash,
    uint256 timestamp,
    euint32 upvotes,
    euint32 downvotes
) {
    Comment storage comment = comments[commentHash];
    
    Post storage post = posts[comment.parentPostHash];
    if (post.isEncrypted && !canView[comment.parentPostHash][msg.sender]) revert NoAccess();
    
    return (
        comment.contentHash,
        comment.author,
        comment.parentPostHash,
        comment.timestamp,
        comment.encUpvotes,
        comment.encDownvotes
    );
}

function getPostComments(bytes32 postHash) external view postExists(postHash) returns (bytes32[] memory) {
    Post storage post = posts[postHash];
    
    if (post.isEncrypted && !canView[postHash][msg.sender]) revert NoAccess();
    
    return postComments[postHash];
}

function getUserPosts(address user) external view returns (bytes32[] memory) {
    return userPosts[user];
}

function hasViewAccess(bytes32 postHash, address viewer) external view postExists(postHash) returns (bool) {
    Post storage post = posts[postHash];
    return !post.isEncrypted || canView[postHash][viewer];
}

}
