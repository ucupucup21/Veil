export const CHAIN_ID = 11155111;

const VeilCoreABI = [
  {
    name: "createProfile",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "identityCommitment", type: "bytes32" }],
    outputs: [],
  },
  {
    name: "establishConnection",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "target", type: "address" },
      { name: "weight", type: "uint256" },
      { name: "isGhost", type: "bool" },
    ],
    outputs: [],
  },
  {
    name: "recordInteraction",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "target", type: "address" }],
    outputs: [],
  },
  {
    name: "profiles",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      { name: "identityCommitment", type: "bytes32" },
      { name: "createdAt", type: "uint256" },
      { name: "exists", type: "bool" },
    ],
  },
  {
    name: "getConnection",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "user1", type: "address" },
      { name: "user2", type: "address" },
    ],
    outputs: [
      { name: "weight", type: "uint256" },
      { name: "sharedCircles", type: "uint256" },
      { name: "isReciprocal", type: "uint256" },
      { name: "isGhost", type: "uint256" },
      { name: "connectedAt", type: "uint256" },
      { name: "lastInteraction", type: "uint256" },
      { name: "exists", type: "bool" },
    ],
  },
] as const;

const VeilCirclesABI = [
  {
    name: "createCircle",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "descriptionHash", type: "bytes32" },
      { name: "initialIsOpen", type: "bool" },
    ],
    outputs: [{ name: "circleId", type: "uint256" }],
  },
  {
    name: "joinCircle",
    type: "function",
    stateMutability: "payable",
    inputs: [{ name: "circleId", type: "uint256" }],
    outputs: [],
  },
  {
    name: "createProposal",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "circleId", type: "uint256" },
      { name: "proposalHash", type: "bytes32" },
      { name: "votingPeriod", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "vote",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "circleId", type: "uint256" },
      { name: "proposalIndex", type: "uint256" },
      { name: "voteYes", type: "bool" },
    ],
    outputs: [],
  },
  {
    name: "finalizeProposal",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "circleId", type: "uint256" },
      { name: "proposalIndex", type: "uint256" },
      { name: "yesVotes", type: "uint256" },
      { name: "noVotes", type: "uint256" },
      { name: "decryptionProof", type: "bytes" },
    ],
    outputs: [],
  },
  {
    name: "executeProposal",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "circleId", type: "uint256" },
      { name: "proposalIndex", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "circles",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "circleId", type: "uint256" }],
    outputs: [
      { name: "creator", type: "address" },
      { name: "descriptionHash", type: "bytes32" },
      { name: "memberCount", type: "uint256" },
      { name: "isOpen", type: "bool" },
      { name: "createdAt", type: "uint256" },
    ],
  },
] as const;

const VeilContentABI = [
  {
    name: "createPost",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "isEncrypted", type: "bool" },
      { name: "initialViewers", type: "address[]" },
      { name: "minReputation", type: "uint32" },
      { name: "requiresMutual", type: "bool" },
    ],
    outputs: [{ name: "postHash", type: "bytes32" }],
  },
  {
    name: "createTimeLockPost",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "revealTime", type: "uint32" },
      { name: "minReputation", type: "uint32" },
      { name: "requiresMutual", type: "bool" },
    ],
    outputs: [{ name: "postHash", type: "bytes32" }],
  },
  {
    name: "accessPost",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "postHash", type: "bytes32" }],
    outputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "ok", type: "bool" },
    ],
  },
  {
    name: "reactToPost",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "postHash", type: "bytes32" },
      { name: "weight", type: "uint32" },
    ],
    outputs: [],
  },
  {
    name: "burnPost",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "postHash", type: "bytes32" }],
    outputs: [],
  },
  {
    name: "setBlindPrice",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "postHash", type: "bytes32" },
      { name: "user", type: "address" },
      { name: "price", type: "uint32" },
    ],
    outputs: [],
  },
  {
    name: "getPost",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "postHash", type: "bytes32" }],
    outputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "author", type: "address" },
      { name: "timestamp", type: "uint256" },
      { name: "engagementScore", type: "bytes32" },
      { name: "reactionCount", type: "bytes32" },
      { name: "isEncrypted", type: "bool" },
      { name: "isBurned", type: "bool" },
    ],
  },
  {
    name: "getUserPosts",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "postHashes", type: "bytes32[]" }],
  },
  {
    name: "getUserPostCount",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "count", type: "uint256" }],
  },
  {
    name: "hasViewAccess",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "postHash", type: "bytes32" },
      { name: "viewer", type: "address" },
    ],
    outputs: [{ name: "hasAccess", type: "bool" }],
  },
  {
    name: "totalPosts",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "count", type: "uint256" }],
  },
  {
    name: "checkAccess",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "postHash", type: "bytes32" },
      { name: "user", type: "address" },
    ],
    outputs: [{ name: "hasAccess", type: "bytes32" }],
  },
] as const;

const VeilMessagingABI = [
  {
    name: "sendMessage",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "contentHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    name: "getMessages",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "user1", type: "address" },
      { name: "user2", type: "address" },
    ],
    outputs: [
      {
        name: "messages",
        type: "tuple[]",
        components: [
          { name: "sender", type: "address" },
          { name: "contentHash", type: "bytes32" },
          { name: "timestamp", type: "uint256" },
        ],
      },
    ],
  },
] as const;

const VeilPostsABI = [
  {
    name: "createPost",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "isEncrypted", type: "bool" },
    ],
    outputs: [],
  },
  {
    name: "getPosts",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "author", type: "address" }],
    outputs: [
      {
        name: "posts",
        type: "tuple[]",
        components: [
          { name: "contentHash", type: "bytes32" },
          { name: "isEncrypted", type: "bool" },
          { name: "createdAt", type: "uint256" },
        ],
      },
    ],
  },
] as const;

export const CONTRACTS = {
  VeilCore: {
    address: "0x08F54cd5E5B72D8a783A4FbA9aAFC592a3DEbA55" as const,
    abi: VeilCoreABI,
  },
  VeilCircles: {
    address: "0x9691c81755205BcA7e8e7FAb64AfFf7722bdAB74" as const,
    abi: VeilCirclesABI,
  },
  VeilContent: {
    address: "0xE12948AC0150bFB9BF2Fcc078636086e212D0701" as const,
    abi: VeilContentABI,
  },
  VeilMessaging: {
    address: "0x8456cc49087c9A4C6D92c6328654E245d5F7f41B" as const,
    abi: VeilMessagingABI,
  },
  VeilPosts: {
    address: "0x0dd5819BBBBDdE21f26402b2f53BE37aE5e1Ccd8" as const,
    abi: VeilPostsABI,
  },
} as const;

export type ContractName = keyof typeof CONTRACTS;
