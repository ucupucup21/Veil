import {
  createInstance,
  initSDK,
  SepoliaConfig,
  type FhevmInstance,
} from "@zama-fhe/relayer-sdk/web";
import { keccak256, stringToHex, toHex } from "viem";

const SNARK_FIELD = BigInt(
  "21888242871839275222246405745257275088548364400416034343698204186575808495617"
);

export const FHEVM_CONFIG = SepoliaConfig;

let fhevmInstance: FhevmInstance | null = null;
let initializationPromise: Promise<FhevmInstance> | null = null;
let sdkInitialized = false;

export async function initializeFhevm(): Promise<boolean> {
  if (sdkInitialized && fhevmInstance) return true;

  try {
    await getFhevmInstance();
    return true;
  } catch (error) {
    console.error("[fhEVM] Initialization failed:", error);
    throw error;
  }
}

export async function getFhevmInstance(): Promise<FhevmInstance> {
  if (fhevmInstance) return fhevmInstance;
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    if (!sdkInitialized) {
      console.log("[fhEVM] Initializing Relayer SDK (thread=1)…");
      await initSDK({ thread: 1, tfheParams: "/tfhe_bg.wasm", kmsParams: "/kms_lib_bg.wasm" });
      sdkInitialized = true;
      console.log("[fhEVM] Relayer SDK initialized");
    }

    console.log("[fhEVM] Creating instance with SepoliaConfig…");
    fhevmInstance = await createInstance(FHEVM_CONFIG);
    console.log("[fhEVM] Instance created successfully");
    return fhevmInstance;
  })().catch((err) => {
    initializationPromise = null;
    throw err;
  });

  return initializationPromise;
}

export function resetFhevmInstance(): void {
  fhevmInstance = null;
  initializationPromise = null;
  sdkInitialized = false;
}

export function isFhevmReady(): boolean {
  return sdkInitialized && fhevmInstance !== null;
}

export function generateIdentityCommitment(seed?: string): bigint {
  const normalized = seed?.trim();

  const hex = normalized
    ? keccak256(stringToHex(normalized))
    : (() => {
        const randomBytes = new Uint8Array(32);
        if (typeof window !== "undefined" && window.crypto) {
          window.crypto.getRandomValues(randomBytes);
        } else {
          for (let i = 0; i < 32; i++)
            randomBytes[i] = Math.floor(Math.random() * 256);
        }
        return keccak256(toHex(randomBytes));
      })();

  const raw = BigInt(hex);
  const reduced = raw % SNARK_FIELD;
  return reduced === 0n ? 1n : reduced;
}

export function hexToBigInt(hex: string): bigint {
  if (!hex.startsWith("0x")) {
    hex = "0x" + hex;
  }
  return BigInt(hex);
}

export function bigIntToHex(value: bigint): `0x${string}` {
  return ("0x" + value.toString(16).padStart(64, "0")) as `0x${string}`;
}

export async function hashContent(content: string): Promise<`0x${string}`> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `0x${hashHex}` as `0x${string}`;
}
