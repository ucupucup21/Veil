import { useCallback, useMemo, useState } from "react";
import { useAccount, useWalletClient } from "wagmi";
import {
  bigIntToHex,
  generateIdentityCommitment,
  hashContent,
} from "@/lib/fhevm";
import { useFhevmContext } from "@/contexts/FhevmContext";
import type { HandleContractPair } from "@zama-fhe/relayer-sdk/web";

export interface EncryptedInput {
  handles: Uint8Array[];
  inputProof: Uint8Array;
}

export interface Keypair {
  publicKey: string;
  privateKey: string;
}

export function useFhevm() {
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const { instance, isInitialized, isInitializing, error, retry, lastInitMs } =
    useFhevmContext();

  const [keypair, setKeypair] = useState<Keypair | null>(null);

  const isReady = isInitialized && !!instance;

  const generateOrGetKeypair = useCallback((): Keypair | null => {
    if (!instance) return null;
    if (keypair) return keypair;

    try {
      const newKeypair = instance.generateKeypair();
      setKeypair(newKeypair);
      return newKeypair;
    } catch (err) {
      console.error("[useFhevm] Failed to generate keypair:", err);
      return null;
    }
  }, [instance, keypair]);

  const createEncryptedInput = useCallback(
    (contractAddress: string) => {
      if (!instance || !address) {
        throw new Error("fhEVM not ready or wallet not connected");
      }

      return instance.createEncryptedInput(contractAddress, address);
    },
    [instance, address]
  );

  const encryptValue = useCallback(
    async (
      contractAddress: string,
      value: number | bigint,
      type: "4" | "8" | "16" | "32" | "64" | "128" | "256" = "64"
    ): Promise<EncryptedInput> => {
      if (!instance || !address) {
        throw new Error("fhEVM not ready or wallet not connected");
      }

      const input = instance.createEncryptedInput(contractAddress, address);

      switch (type) {
        case "4":
          input.add8(value);
          break;
        case "8":
          input.add8(value);
          break;
        case "16":
          input.add16(value);
          break;
        case "32":
          input.add32(value);
          break;
        case "64":
          input.add64(value);
          break;
        case "128":
          input.add128(value);
          break;
        case "256":
          input.add256(value);
          break;
      }

      return await input.encrypt();
    },
    [instance, address]
  );

  const encryptBool = useCallback(
    async (contractAddress: string, value: boolean): Promise<EncryptedInput> => {
      if (!instance || !address) {
        throw new Error("fhEVM not ready or wallet not connected");
      }

      const input = instance.createEncryptedInput(contractAddress, address);
      input.addBool(value);
      return await input.encrypt();
    },
    [instance, address]
  );

  const encryptAddress = useCallback(
    async (contractAddress: string, addressValue: string): Promise<EncryptedInput> => {
      if (!instance || !address) {
        throw new Error("fhEVM not ready or wallet not connected");
      }

      const input = instance.createEncryptedInput(contractAddress, address);
      input.addAddress(addressValue);
      return await input.encrypt();
    },
    [instance, address]
  );

  const reencrypt = useCallback(
    async (handle: bigint, contractAddress: string): Promise<bigint> => {
      if (!instance) {
        throw new Error("fhEVM not ready");
      }
      if (!address) {
        throw new Error("Wallet not connected");
      }
      if (!walletClient) {
        throw new Error(
          "Wallet client belum siap (Privy/Wagmi). Coba disconnect lalu connect lagi."
        );
      }

      const kp = generateOrGetKeypair();
      if (!kp) {
        throw new Error("Failed to generate keypair");
      }

      const startTimestamp = Math.floor(Date.now() / 1000);
      const durationDays = 1;
      const contractAddresses = [contractAddress];

      const eip712 = instance.createEIP712(
        kp.publicKey,
        contractAddresses,
        startTimestamp,
        durationDays
      );

      const signature = await walletClient.signTypedData({
        account: address,
        domain: eip712.domain as any,
        types: eip712.types as any,
        primaryType: eip712.primaryType as any,
        message: eip712.message as any,
      });

      const handleHex = bigIntToHex(handle);
      const pairs: HandleContractPair[] = [{ handle: handleHex, contractAddress }];

      const clearValues = await instance.userDecrypt(
        pairs,
        kp.privateKey,
        kp.publicKey,
        signature,
        contractAddresses,
        address,
        startTimestamp,
        durationDays
      );

      const decrypted =
        clearValues[handleHex as `0x${string}`] ?? (Object.values(clearValues)[0] as unknown);

      if (typeof decrypted !== "bigint") {
        throw new Error("Decrypted value is not bigint");
      }

      return decrypted;
    },
    [instance, address, walletClient, generateOrGetKeypair]
  );

  const status = useMemo(
    () => ({
      isReady,
      isInitializing,
      isInitialized,
      error,
      lastInitMs,
    }),
    [isReady, isInitializing, isInitialized, error, lastInitMs]
  );

  return {
    instance,
    isReady,
    isInitializing,
    isInitialized,
    error,
    isConnected,
    address,
    keypair,

    retryInit: retry,
    lastInitMs,

    createEncryptedInput,
    encryptValue,
    encryptBool,
    encryptAddress,
    reencrypt,

    generateKeypair: generateOrGetKeypair,
    generateIdentityCommitment,
    hashContent,

    status,
  };
}

export { generateIdentityCommitment, hashContent } from "@/lib/fhevm";

