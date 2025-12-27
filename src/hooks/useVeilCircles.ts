import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACTS } from "@/config/contracts";

export function useVeilCircles() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createCircle = async (descriptionHash: `0x${string}`, initialIsOpen: boolean) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCircles.address,
      abi: CONTRACTS.VeilCircles.abi,
      functionName: "createCircle",
      args: [descriptionHash, initialIsOpen],
    } as any);
  };

  const joinCircle = async (circleId: bigint, value?: bigint) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCircles.address,
      abi: CONTRACTS.VeilCircles.abi,
      functionName: "joinCircle",
      args: [circleId],
      value,
    } as any);
  };

  const createProposal = async (circleId: bigint, proposalHash: `0x${string}`, votingPeriod: bigint) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCircles.address,
      abi: CONTRACTS.VeilCircles.abi,
      functionName: "createProposal",
      args: [circleId, proposalHash, votingPeriod],
    } as any);
  };

  const vote = async (circleId: bigint, proposalIndex: bigint, voteYes: boolean) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCircles.address,
      abi: CONTRACTS.VeilCircles.abi,
      functionName: "vote",
      args: [circleId, proposalIndex, voteYes],
    } as any);
  };

  const finalizeProposal = async (
    circleId: bigint,
    proposalIndex: bigint,
    yesVotes: bigint,
    noVotes: bigint,
    decryptionProof: `0x${string}`
  ) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCircles.address,
      abi: CONTRACTS.VeilCircles.abi,
      functionName: "finalizeProposal",
      args: [circleId, proposalIndex, yesVotes, noVotes, decryptionProof],
    } as any);
  };

  const executeProposal = async (circleId: bigint, proposalIndex: bigint) => {
    return writeContractAsync({
      address: CONTRACTS.VeilCircles.address,
      abi: CONTRACTS.VeilCircles.abi,
      functionName: "executeProposal",
      args: [circleId, proposalIndex],
    } as any);
  };

  return {
    createCircle,
    joinCircle,
    createProposal,
    vote,
    finalizeProposal,
    executeProposal,
    isPending,
    isConfirming,
    isSuccess,
    hash,
  };
}

export function useCircle(circleId?: bigint) {
  return useReadContract({
    address: CONTRACTS.VeilCircles.address,
    abi: CONTRACTS.VeilCircles.abi,
    functionName: "circles",
    args: circleId !== undefined ? [circleId] : undefined,
    query: { enabled: circleId !== undefined },
  });
}
