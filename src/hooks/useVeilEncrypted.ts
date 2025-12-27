import { useCallback } from "react";
import { useFhevm, hashContent } from "@/hooks/useFhevm";
import { useVeilContent } from "@/hooks/useVeilContent";
import { CONTRACTS } from "@/config/contracts";

export function useVeilEncrypted() {
  const fhevm = useFhevm();
  const content = useVeilContent();

  const createEncryptedPost = useCallback(
    async (
      plainContent: string,
      initialViewers: `0x${string}`[] = [],
      minReputation: bigint = 0n,
      requiresMutual: boolean = false
    ) => {
      const contentHash = await hashContent(plainContent);
      return content.createPost(contentHash, true, initialViewers, minReputation, requiresMutual);
    },
    [content]
  );

  const encryptForContract = useCallback(
    async (
      value: number | bigint,
      type: "4" | "8" | "16" | "32" | "64" | "128" | "256" = "64"
    ) => {
      if (!fhevm.isReady) {
        throw new Error("fhEVM not ready");
      }
      return fhevm.encryptValue(CONTRACTS.VeilContent.address, value, type);
    },
    [fhevm]
  );

  const decryptFromContract = useCallback(
    async (handle: bigint) => {
      if (!fhevm.isReady) {
        throw new Error("fhEVM not ready");
      }
      return fhevm.reencrypt(handle, CONTRACTS.VeilContent.address);
    },
    [fhevm]
  );

  return {
    fhevmReady: fhevm.isReady,
    fhevmInitializing: fhevm.isInitializing,
    fhevmError: fhevm.error,
    retryFhevm: fhevm.retryInit,

    createEncryptedPost,
    encryptForContract,
    decryptFromContract,
    hashContent,

    accessPost: content.accessPost,
    reactToPost: content.reactToPost,
    burnPost: content.burnPost,
    setBlindPrice: content.setBlindPrice,
    isPending: content.isPending,
    isConfirming: content.isConfirming,
    isSuccess: content.isSuccess,
    hash: content.hash,
  };
}
