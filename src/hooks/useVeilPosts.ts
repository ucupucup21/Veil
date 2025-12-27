import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACTS } from "@/config/contracts";

export function useVeilPosts() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createPost = async (contentHash: `0x${string}`, isEncrypted: boolean) => {
    return writeContractAsync({
      address: CONTRACTS.VeilPosts.address,
      abi: CONTRACTS.VeilPosts.abi,
      functionName: "createPost",
      args: [contentHash, isEncrypted],
    } as any);
  };

  return {
    createPost,
    isPending,
    isConfirming,
    isSuccess,
    hash,
  };
}

export function useGetPosts(author?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.VeilPosts.address,
    abi: CONTRACTS.VeilPosts.abi,
    functionName: "getPosts",
    args: author ? [author] : undefined,
    query: { enabled: !!author },
  });
}
