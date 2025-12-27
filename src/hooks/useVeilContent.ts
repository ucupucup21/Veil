import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACTS } from "@/config/contracts";

const DEFAULT_GAS_LIMIT = 2_000_000n;

export function useVeilContent() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createPost = async (
    contentHash: `0x${string}`,
    isEncrypted: boolean,
    initialViewers: `0x${string}`[],
    minReputation: bigint,
    requiresMutual: boolean
  ) => {
    return writeContractAsync({
      address: CONTRACTS.VeilContent.address,
      abi: CONTRACTS.VeilContent.abi,
      functionName: "createPost",
      args: [contentHash, isEncrypted, initialViewers, minReputation, requiresMutual],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const createTimeLockPost = async (
    contentHash: `0x${string}`,
    revealTime: bigint,
    minReputation: bigint,
    requiresMutual: boolean
  ) => {
    return writeContractAsync({
      address: CONTRACTS.VeilContent.address,
      abi: CONTRACTS.VeilContent.abi,
      functionName: "createTimeLockPost",
      args: [contentHash, revealTime, minReputation, requiresMutual],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const accessPost = async (postHash: `0x${string}`) => {
    return writeContractAsync({
      address: CONTRACTS.VeilContent.address,
      abi: CONTRACTS.VeilContent.abi,
      functionName: "accessPost",
      args: [postHash],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const reactToPost = async (postHash: `0x${string}`, weight: number) => {
    return writeContractAsync({
      address: CONTRACTS.VeilContent.address,
      abi: CONTRACTS.VeilContent.abi,
      functionName: "reactToPost",
      args: [postHash, BigInt(weight)],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const burnPost = async (postHash: `0x${string}`) => {
    return writeContractAsync({
      address: CONTRACTS.VeilContent.address,
      abi: CONTRACTS.VeilContent.abi,
      functionName: "burnPost",
      args: [postHash],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const setBlindPrice = async (postHash: `0x${string}`, user: `0x${string}`, price: bigint) => {
    return writeContractAsync({
      address: CONTRACTS.VeilContent.address,
      abi: CONTRACTS.VeilContent.abi,
      functionName: "setBlindPrice",
      args: [postHash, user, price],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  return {
    createPost,
    createTimeLockPost,
    accessPost,
    reactToPost,
    burnPost,
    setBlindPrice,
    isPending,
    isConfirming,
    isSuccess,
    hash,
  };
}

export function usePost(postHash?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilContent.address,
    abi: CONTRACTS.VeilContent.abi,
    functionName: "getPost",
    args: postHash ? [postHash] : undefined,
    query: { enabled: !!postHash },
  });
}

export function useUserPosts(userAddress?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilContent.address,
    abi: CONTRACTS.VeilContent.abi,
    functionName: "getUserPosts",
    args: userAddress ? [userAddress] : undefined,
    query: {
      enabled: !!userAddress,
      refetchInterval: 10000,
    },
  });
}

export function useUserPostCount(userAddress?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilContent.address,
    abi: CONTRACTS.VeilContent.abi,
    functionName: "getUserPostCount",
    args: userAddress ? [userAddress] : undefined,
    query: { 
      enabled: !!userAddress,
      refetchInterval: 10000,
    },
  });
}

export function useTotalPosts() {
  return useReadContract({
    address: CONTRACTS.VeilContent.address,
    abi: CONTRACTS.VeilContent.abi,
    functionName: "totalPosts",
    query: { refetchInterval: 10000 },
  });
}

export function useHasViewAccess(postHash?: `0x${string}`, viewer?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilContent.address,
    abi: CONTRACTS.VeilContent.abi,
    functionName: "hasViewAccess",
    args: postHash && viewer ? [postHash, viewer] : undefined,
    query: { enabled: !!postHash && !!viewer },
  });
}

export function useCheckAccess(postHash?: `0x${string}`, user?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilContent.address,
    abi: CONTRACTS.VeilContent.abi,
    functionName: "checkAccess",
    args: postHash && user ? [postHash, user] : undefined,
    query: { enabled: !!postHash && !!user },
  });
}
