import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACTS } from "@/config/contracts";

const DEFAULT_GAS_LIMIT = 2_000_000n;

export function useVeilCore() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createProfile = async (identityCommitment: `0x${string}`) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCore.address,
      abi: CONTRACTS.VeilCore.abi,
      functionName: "createProfile",
      args: [identityCommitment],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const establishConnection = async (target: `0x${string}`, weight: number, isGhost: boolean) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCore.address,
      abi: CONTRACTS.VeilCore.abi,
      functionName: "establishConnection",
      args: [target, BigInt(weight), isGhost],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  const recordInteraction = async (target: `0x${string}`) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCore.address,
      abi: CONTRACTS.VeilCore.abi,
      functionName: "recordInteraction",
      args: [target],
      gas: DEFAULT_GAS_LIMIT,
    } as any);
  };

  return {
    createProfile,
    establishConnection,
    recordInteraction,
    isPending,
    isConfirming,
    isSuccess,
    hash,
  };
}

export function useProfile(address?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilCore.address,
    abi: CONTRACTS.VeilCore.abi,
    functionName: "profiles",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
      refetchInterval: 10000,
    },
  });
}

export function useConnection(user1?: `0x${string}`, user2?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilCore.address,
    abi: CONTRACTS.VeilCore.abi,
    functionName: "getConnection",
    args: user1 && user2 ? [user1, user2] : undefined,
    query: { enabled: !!user1 && !!user2 },
  });
}
