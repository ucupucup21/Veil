import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACTS } from "@/config/contracts";

export function useVeilMessaging() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const sendMessage = async (recipient: `0x${string}`, contentHash: `0x${string}`) => {
    return writeContractAsync({
      address: CONTRACTS.VeilMessaging.address,
      abi: CONTRACTS.VeilMessaging.abi,
      functionName: "sendMessage",
      args: [recipient, contentHash],
    } as any);
  };

  return {
    sendMessage,
    isPending,
    isConfirming,
    isSuccess,
    hash,
  };
}

export function useGetMessages(user1?: `0x${string}`, user2?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilMessaging.address,
    abi: CONTRACTS.VeilMessaging.abi,
    functionName: "getMessages",
    args: user1 && user2 ? [user1, user2] : undefined,
    query: { enabled: !!user1 && !!user2 },
  });
}
