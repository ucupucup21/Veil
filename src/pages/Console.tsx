import { useMemo, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAccount, useChainId, useWalletClient } from "wagmi";
import { useProfile, useVeilCore } from "@/hooks/useVeilCore";
import { useFhevm } from "@/hooks/useFhevm";
import { useFhevmContext } from "@/contexts/FhevmContext";
import {
  Terminal,
  Shield,
  Zap,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { CONTRACTS } from "@/config/contracts";

const SEPOLIA_CHAIN_ID = 11155111;

function extractWagmiError(err: unknown): { code?: number; message: string } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const e: any = err;
  const code = e?.cause?.code ?? e?.code;
  const message =
    e?.shortMessage || e?.cause?.shortMessage || e?.message || String(err);
  return { code: typeof code === "number" ? code : undefined, message };
}

export default function Console() {
  const { address } = useAccount();
  const chainId = useChainId();
  const { data: walletClient } = useWalletClient();

  const { data: profileData, refetch: refetchProfile } = useProfile(address);
  const { createProfile, isPending, isConfirming, isSuccess, hash } = useVeilCore();

  const {
    isReady: fhevmReady,
    isInitializing: fhevmLoading,
    error: fhevmHookError,
    generateIdentityCommitment,
  } = useFhevm();

  const {
    isInitialized,
    isInitializing,
    error: fhevmError,
    retry,
    lastInitMs,
  } = useFhevmContext();

  const [identityInput, setIdentityInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [generatedCommitment, setGeneratedCommitment] = useState<`0x${string}` | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const hasProfile = Boolean(profileData?.[2]);

  const isOnSepolia = chainId === SEPOLIA_CHAIN_ID;

  const fhevmUiError = fhevmError || fhevmHookError;

  const txExplorerUrl = useMemo(() => {
    if (!hash) return null;
    return `https://sepolia.etherscan.io/tx/${hash}`;
  }, [hash]);

  const handleGenerateCommitment = () => {
    try {
      const commitment = generateIdentityCommitment(identityInput.trim() || undefined);
      const commitmentHex = ("0x" + commitment.toString(16).padStart(64, "0")) as `0x${string}`;
      setGeneratedCommitment(commitmentHex);
      toast.success("Identity commitment generated!");
    } catch (error) {
      console.error("Generate commitment error:", error);
      toast.error("Failed to generate commitment");
    }
  };

  const handleCreateProfile = async () => {
    setCreateError(null);

    if (!address) {
      toast.error("Please connect your wallet first");
      return;
    }

    if (!isOnSepolia) {
      toast.error("Wrong network. Switch to Sepolia (11155111) then retry.");
      return;
    }

    try {
      let commitmentHex = generatedCommitment;
      const input = identityInput.trim();

      if (!commitmentHex) {
        let commitment: bigint;
        if (/^0x[0-9a-fA-F]{64}$/.test(input)) {
          commitmentHex = input as `0x${string}`;
        } else if (/^0x[0-9a-fA-F]+$/.test(input)) {
          commitment = BigInt(input);
          commitmentHex = ("0x" + commitment.toString(16).padStart(64, "0")) as `0x${string}`;
        } else if (input && /^\d+$/.test(input)) {
          commitment = BigInt(input);
          commitmentHex = ("0x" + commitment.toString(16).padStart(64, "0")) as `0x${string}`;
        } else {
          commitment = generateIdentityCommitment(input || undefined);
          commitmentHex = ("0x" + commitment.toString(16).padStart(64, "0")) as `0x${string}`;
        }
      }

      console.log("[Console] Creating profile with commitment:", commitmentHex);

      await createProfile(commitmentHex);
      toast.success("Veil Identity created on-chain!");
      setTimeout(() => refetchProfile(), 2000);
    } catch (error) {
      console.error("Create profile error:", error);
      const { code, message } = extractWagmiError(error);

      setCreateError(message);

      const msg = message.toLowerCase();
      if (code === 4001 || msg.includes("user rejected") || msg.includes("denied")) {
        toast.message("Transaksi dibatalkan di wallet");
        return;
      }

      toast.error("Gagal membuat identity. Lihat detail error di card.");
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        <header className="flex items-center gap-2">
          <Terminal className="w-6 h-6 text-primary" />
          <h1 className="text-xl sm:text-2xl font-bold">Veil Console</h1>
        </header>

        {/* fhEVM Status */}
        <Card className="glass border-primary/20">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                fhEVM Status
              </h2>
              <Button
                size="sm"
                variant="outline"
                onClick={retry}
                disabled={isInitializing || fhevmLoading}
              >
                Retry
              </Button>
            </div>

            <div className="flex items-center gap-2">
              {isInitializing || fhevmLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">
                    Initializing encryption…
                  </span>
                </>
              ) : fhevmUiError ? (
                <>
                  <AlertCircle className="w-4 h-4 text-destructive" />
                  <span className="text-sm text-destructive">{fhevmUiError}</span>
                </>
              ) : isInitialized && fhevmReady ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-sm text-primary">Encryption Ready</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Connecting…
                  </span>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div className="p-2 rounded bg-secondary">
                <div className="font-medium text-foreground">Init time</div>
                <div>{lastInitMs ? `${lastInitMs}ms` : "—"}</div>
              </div>
              <div className="p-2 rounded bg-secondary">
                <div className="font-medium text-foreground">WalletClient</div>
                <div>{walletClient ? "ready" : "not ready"}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Wallet Info */}
        <Card className="glass">
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground">Connected Wallet</h2>
            <div className="flex items-center gap-2">
              <code className="flex-1 p-2 bg-secondary rounded text-xs font-mono truncate">
                {address || "Not connected"}
              </code>
              {address && (
                <Button size="icon" variant="ghost" onClick={() => handleCopy(address)}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              )}
            </div>

            <div className="text-xs text-muted-foreground">
              Network: {chainId ? `${chainId}` : "—"}
              {!isOnSepolia && (
                <span className="text-destructive"> (expected {SEPOLIA_CHAIN_ID})</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Identity */}
        <Card className="glass border-primary/20">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                Veil Identity
              </h2>
              {hasProfile && (
                <span className="text-xs text-primary px-2 py-0.5 rounded-full bg-primary/10">
                  Active
                </span>
              )}
            </div>

            {hasProfile ? (
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-secondary">
                  <p className="text-xs text-muted-foreground mb-1">
                    Veil ID (Identity Commitment)
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="text-xs font-mono break-all flex-1">
                      {profileData[0]}
                    </code>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="shrink-0"
                      onClick={() => handleCopy(profileData[0])}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-lg bg-secondary">
                    <p className="text-xs text-muted-foreground">Created</p>
                    <p className="font-medium">
                      {profileData?.[1]
                        ? new Date(Number(profileData[1]) * 1000).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-secondary">
                    <p className="text-xs text-muted-foreground">Exists</p>
                    <p className="font-mono">{profileData?.[2] ? "true" : "false"}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Create your Veil Identity to access encrypted features
                </p>

                <div className="space-y-2">
                  <Input
                    placeholder="Optional seed (text, hex, or number)"
                    value={identityInput}
                    onChange={(e) => {
                      setIdentityInput(e.target.value);
                      setGeneratedCommitment(null);
                      setCreateError(null);
                    }}
                    className="font-mono text-xs bg-secondary border-border"
                  />

                  {generatedCommitment && (
                    <div className="p-2 rounded bg-secondary/50 border border-primary/20">
                      <p className="text-xs text-muted-foreground mb-1">
                        Generated Commitment:
                      </p>
                      <code className="text-xs font-mono break-all text-primary">
                        {generatedCommitment}
                      </code>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleGenerateCommitment} className="flex-1">
                    Generate ID
                  </Button>
                  <Button
                    onClick={handleCreateProfile}
                    disabled={isPending || !address}
                    className="flex-1 gap-2"
                  >
                    {isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Zap className="w-4 h-4" />
                    )}
                    {isPending ? "Creating…" : "Create Identity"}
                  </Button>
                </div>

                {/* TX + Signature debug */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded bg-secondary text-xs">
                      <div className="text-muted-foreground">Tx state</div>
                      <div className="text-foreground">
                        {isPending
                          ? "awaiting signature"
                          : isConfirming
                            ? "confirming"
                            : isSuccess
                              ? "confirmed"
                              : "idle"}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-secondary text-xs">
                      <div className="text-muted-foreground">Tx hash</div>
                      <div className="text-foreground font-mono truncate">
                        {hash ? `${hash.slice(0, 10)}…${hash.slice(-8)}` : "—"}
                      </div>
                    </div>
                  </div>

                  {txExplorerUrl && (
                    <a
                      href={txExplorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      View on Etherscan <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {createError && (
                    <div className="p-3 rounded bg-destructive/10 border border-destructive/20">
                      <div className="text-xs font-medium text-destructive mb-1">Last error</div>
                      <pre className="text-xs text-destructive whitespace-pre-wrap break-words">
                        {createError}
                      </pre>
                      <div className="text-xs text-muted-foreground mt-2">
                        Kalau signature/tx prompt tidak muncul: pastikan popup tidak diblok,
                        dan coba Disconnect → Connect lagi.
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contract Info */}
        <Card className="glass">
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground">Contract Addresses (Sepolia)</h2>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">VeilCore:</span>
                <span className="truncate ml-2">
                  {CONTRACTS.VeilCore.address.slice(0, 8)}...{CONTRACTS.VeilCore.address.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">VeilContent:</span>
                <span className="truncate ml-2">
                  {CONTRACTS.VeilContent.address.slice(0, 8)}...{CONTRACTS.VeilContent.address.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">VeilCircles:</span>
                <span className="truncate ml-2">
                  {CONTRACTS.VeilCircles.address.slice(0, 8)}...{CONTRACTS.VeilCircles.address.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">VeilMessaging:</span>
                <span className="truncate ml-2">
                  {CONTRACTS.VeilMessaging.address.slice(0, 8)}...{CONTRACTS.VeilMessaging.address.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border">
                <span className="text-muted-foreground">Network:</span>
                <span className="text-primary">Sepolia (11155111)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

