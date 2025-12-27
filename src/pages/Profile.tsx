import { useParams } from "react-router-dom";
import { usePrivy } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { MainLayout } from "@/components/layout/MainLayout";
import { TierBadge } from "@/components/ui/TierBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile, useVeilCore } from "@/hooks/useVeilCore";
import { Lock, UserPlus, Ghost, MessageCircle, Shield, Copy, Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";


export default function Profile() {
  const { address: paramAddress } = useParams<{ address: string }>();
  const { authenticated, user } = usePrivy();
  const { address: wagmiAddress } = useAccount();
  const [copied, setCopied] = useState(false);
  
  // Use wagmi address or fallback to privy address for reads
  const privyAddress = user?.wallet?.address as `0x${string}` | undefined;
  const connectedAddress = (wagmiAddress ?? privyAddress) as `0x${string}` | undefined;
  
  const targetAddress = (paramAddress || connectedAddress) as `0x${string}` | undefined;
  const isOwnProfile = !paramAddress || paramAddress?.toLowerCase() === connectedAddress?.toLowerCase();
  
  // Detect syncing state
  const isWalletSyncing = authenticated && !!privyAddress && !wagmiAddress && !paramAddress;
  
  const { data: profileData, isLoading } = useProfile(targetAddress);
  const { establishConnection, isPending } = useVeilCore();

  const handleCopyAddress = () => {
    if (targetAddress) {
      navigator.clipboard.writeText(targetAddress);
      setCopied(true);
      toast.success("Address copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFollow = async () => {
    if (!targetAddress) return;
    try {
      await establishConnection(targetAddress, 50, false);
      toast.success("Connection established!");
    } catch (error) {
      toast.error("Failed to establish connection");
    }
  };

  const handleGhostFollow = async () => {
    if (!targetAddress) return;
    try {
      await establishConnection(targetAddress, 50, true);
      toast.success("Ghost follow established!");
    } catch (error) {
      toast.error("Failed to ghost follow");
    }
  };

  const shortAddress = targetAddress
    ? `${targetAddress.slice(0, 6)}...${targetAddress.slice(-4)}`
    : "Unknown";

  const tier: "human" | "contributor" | "core" = "human";
  const reputation = 0;
  const identityCommitment = profileData?.[0];
  const hasProfile = Boolean(profileData?.[2]);

  // Show syncing state for own profile
  if (isWalletSyncing || (isOwnProfile && isLoading && !targetAddress)) {
    return (
      <MainLayout>
        <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4">
          <Card className="glass border-primary/20">
            <CardContent className="p-6 text-center">
              <Loader2 className="w-10 h-10 mx-auto mb-4 text-primary animate-spin" />
              <h2 className="text-lg font-bold mb-2">Syncing wallet…</h2>
              <p className="text-sm text-muted-foreground">
                Menunggu koneksi wallet tersinkron.
              </p>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Profile Header */}
        <Card className="glass overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              {/* Avatar */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center flex-shrink-0 veil-glow">
                <span className="text-lg sm:text-2xl font-mono text-primary">
                  {targetAddress?.slice(2, 4)}
                </span>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleCopyAddress}
                    className="font-mono text-sm sm:text-base hover:text-primary transition-colors flex items-center gap-1"
                  >
                    {shortAddress}
                    {copied ? (
                      <Check className="w-3 h-3 text-green-500" />
                    ) : (
                      <Copy className="w-3 h-3 text-muted-foreground" />
                    )}
                  </button>
                  <TierBadge tier={tier} />
                </div>

                {hasProfile && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                    <Shield className="w-4 h-4 text-primary" />
                    <span>
                      Veil ID: {identityCommitment ? `${identityCommitment.slice(0, 10)}…` : "—"}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              {!isOwnProfile && (
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button
                    size="sm"
                    onClick={handleFollow}
                    disabled={isPending}
                    className="flex-1 sm:flex-initial"
                  >
                    <UserPlus className="w-4 h-4 mr-1" />
                    Follow
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleGhostFollow}
                    disabled={isPending}
                  >
                    <Ghost className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="outline">
                    <MessageCircle className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Private Metrics Card */}
        <Card className="glass border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                Private Metrics
              </h3>
              <span className="text-xs text-primary px-2 py-0.5 rounded-full bg-primary/10">
                VEIL
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center p-2 rounded-lg bg-secondary">
                <div className="text-lg font-mono text-muted-foreground">••••</div>
                <div className="text-xs text-muted-foreground">Followers</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-secondary">
                <div className="text-lg font-mono text-muted-foreground">••••</div>
                <div className="text-xs text-muted-foreground">Following</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-secondary">
                <div className="text-lg font-mono">{reputation}</div>
                <div className="text-xs text-muted-foreground">Reputation</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-secondary">
                <div className="text-lg font-mono text-muted-foreground">••••</div>
                <div className="text-xs text-muted-foreground">Interactions</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="w-full glass">
            <TabsTrigger value="posts" className="flex-1">Posts</TabsTrigger>
            <TabsTrigger value="encrypted" className="flex-1">Encrypted</TabsTrigger>
            <TabsTrigger value="circles" className="flex-1">Circles</TabsTrigger>
            <TabsTrigger value="connections" className="flex-1">Connections</TabsTrigger>
          </TabsList>
          <TabsContent value="posts" className="mt-4">
            <Card className="glass">
              <CardContent className="p-6 text-center text-muted-foreground">
                <p className="text-sm">No public posts yet</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="encrypted" className="mt-4">
            <Card className="glass">
              <CardContent className="p-6 text-center text-muted-foreground">
                <Lock className="w-8 h-8 mx-auto mb-2 text-primary/50" />
                <p className="text-sm">Encrypted posts are hidden</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="circles" className="mt-4">
            <Card className="glass">
              <CardContent className="p-6 text-center text-muted-foreground">
                <p className="text-sm">Not a member of any circles</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="connections" className="mt-4">
            <Card className="glass">
              <CardContent className="p-6 text-center text-muted-foreground">
                <p className="text-sm">No connections yet</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
