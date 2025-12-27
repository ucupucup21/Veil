// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, euint8, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IVeilCore {
    function profiles(address) external view returns (bytes32, uint256, bool);
    function recordInteraction(address target) external;
}

contract VeilMessaging is ZamaEthereumConfig {

struct Message {
    bytes32 contentHash;
    address sender;
    address recipient;
    uint256 timestamp;
    ebool encIsRead;
    bool exists;
}

struct Thread {
    address participant1;
    address participant2;
    uint256 messageCount;
    uint256 lastMessageTime;
    bool exists;
}

IVeilCore public veilCore;
uint256 public totalMessages;

mapping(bytes32 => Message) public messages;
mapping(bytes32 => Thread) public threads;
mapping(address => bytes32[]) private userThreads;
mapping(bytes32 => bytes32[]) private threadMessages;

event MessageSent(bytes32 indexed messageHash, bytes32 indexed threadId, address indexed sender, address recipient, uint256 timestamp);
event MessageRead(bytes32 indexed messageHash, address indexed reader, uint256 timestamp);
event ThreadCreated(bytes32 indexed threadId, address indexed participant1, address indexed participant2, uint256 timestamp);

error MessageNotFound();
error Unauthorized();
error InvalidRecipient();
error ProfileNotFound();

modifier messageExists(bytes32 messageHash) {
    if (!messages[messageHash].exists) revert MessageNotFound();
    _;
}

constructor(address _veilCore) {
    veilCore = IVeilCore(_veilCore);
}

function getThreadId(address user1, address user2) public pure returns (bytes32) {
    if (user1 < user2) {
        return keccak256(abi.encodePacked(user1, user2));
    } else {
        return keccak256(abi.encodePacked(user2, user1));
    }
}

function sendMessage(
    address recipient,
    bytes32 contentHash
) external returns (bytes32 messageHash, bytes32 threadId) {
    if (recipient == address(0) || recipient == msg.sender) revert InvalidRecipient();
    
    (,, bool senderExists) = veilCore.profiles(msg.sender);
    (,, bool recipientExists) = veilCore.profiles(recipient);
    
    if (!senderExists || !recipientExists) revert ProfileNotFound();
    
    threadId = getThreadId(msg.sender, recipient);
    
    if (!threads[threadId].exists) {
        Thread storage newThread = threads[threadId];
        newThread.participant1 = msg.sender < recipient ? msg.sender : recipient;
        newThread.participant2 = msg.sender < recipient ? recipient : msg.sender;
        newThread.messageCount = 0;
        newThread.lastMessageTime = block.timestamp;
        newThread.exists = true;
        
        userThreads[msg.sender].push(threadId);
        userThreads[recipient].push(threadId);
        
        emit ThreadCreated(threadId, newThread.participant1, newThread.participant2, block.timestamp);
    }
    
    messageHash = keccak256(abi.encodePacked(contentHash, msg.sender, recipient, block.timestamp));
    
    Message storage message = messages[messageHash];
    message.contentHash = contentHash;
    message.sender = msg.sender;
    message.recipient = recipient;
    message.timestamp = block.timestamp;
    message.encIsRead = FHE.asEbool(false);
    message.exists = true;
    
    FHE.allowThis(message.encIsRead);
    FHE.allow(message.encIsRead, msg.sender);
    FHE.allow(message.encIsRead, recipient);
    
    threadMessages[threadId].push(messageHash);
    
    Thread storage thread = threads[threadId];
    thread.messageCount++;
    thread.lastMessageTime = block.timestamp;
    
    totalMessages++;
    
    veilCore.recordInteraction(recipient);
    
    emit MessageSent(messageHash, threadId, msg.sender, recipient, block.timestamp);
    
    return (messageHash, threadId);
}

function markAsRead(bytes32 messageHash) external messageExists(messageHash) {
    Message storage message = messages[messageHash];
    
    if (msg.sender != message.recipient) revert Unauthorized();
    
    message.encIsRead = FHE.asEbool(true);
    FHE.allowThis(message.encIsRead);
    
    emit MessageRead(messageHash, msg.sender, block.timestamp);
}

function getMessage(bytes32 messageHash) external view messageExists(messageHash) returns (
    bytes32 contentHash,
    address sender,
    address recipient,
    uint256 timestamp,
    ebool isRead
) {
    Message storage message = messages[messageHash];
    
    if (msg.sender != message.sender && msg.sender != message.recipient) revert Unauthorized();
    
    return (
        message.contentHash,
        message.sender,
        message.recipient,
        message.timestamp,
        message.encIsRead
    );
}

function getThread(bytes32 threadId) external view returns (
    address participant1,
    address participant2,
    uint256 messageCount,
    uint256 lastMessageTime,
    bool exists
) {
    Thread storage thread = threads[threadId];
    
    if (msg.sender != thread.participant1 && msg.sender != thread.participant2) revert Unauthorized();
    
    return (
        thread.participant1,
        thread.participant2,
        thread.messageCount,
        thread.lastMessageTime,
        thread.exists
    );
}

function getThreadMessages(bytes32 threadId) external view returns (bytes32[] memory) {
    Thread storage thread = threads[threadId];
    
    if (!thread.exists) revert MessageNotFound();
    if (msg.sender != thread.participant1 && msg.sender != thread.participant2) revert Unauthorized();
    
    return threadMessages[threadId];
}

function getUserThreads(address user) external view returns (bytes32[] memory) {
    if (msg.sender != user) revert Unauthorized();
    
    return userThreads[user];
}

function getThreadCount(address user) external view returns (uint256) {
    if (msg.sender != user) revert Unauthorized();
    
    return userThreads[user].length;
}

function isParticipant(bytes32 threadId, address user) external view returns (bool) {
    Thread storage thread = threads[threadId];
    return thread.participant1 == user || thread.participant2 == user;
}

}
