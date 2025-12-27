import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { ComposeModal } from "@/components/post/ComposeModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PenSquare, Shield, Loader2, RefreshCw, Lock, Flame } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { useProfile } from "@/hooks/useVeilCore";
import { useVeilContent, useUserPosts, usePost } from "@/hooks/useVeilContent";
import { hashContent } from "@/hooks/useFhevm";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { saveContent, getContent } from "@/lib/contentStore";

interface PostData {
  content: string;
  isEncrypted: boolean;
  minReputation: number;
  requiresMutual: boolean;
  isTimeLocked: boolean;
  revealTime?: Date;
  isBurnable: boolean;
}

// Single post card component that fetches its own data
function PostItem({
  postHash,
  viewerAddress,
}: {
  postHash: `0x${string}`;
  viewerAddress?: `0x${string}`;
}) {
  const { data: postData, isLoading } = usePost(postHash);
  const { address } = useAccount();
  const activeAddress = viewerAddress ?? (address as `0x${string}` | undefined);

  if (isLoading) {
    return (
      <Card className="glass">
        <CardContent className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!postData) return null;

  const [contentHash, author, timestamp, , , isEncrypted, isBurned] = postData;
  const authorShort = `${author.slice(0, 6)}...${author.slice(-4)}`;
  const timeAgo = formatDistanceToNow(new Date(Number(timestamp) * 1000), { addSuffix: true });
  const isOwner = activeAddress?.toLowerCase() === author.toLowerCase();
  
  // Try to get actual content from off-chain store
  const storedContent = getContent(contentHash);
  const canViewContent = !isBurned && (!isEncrypted || isOwner);

  return (
    <Card className="glass hover:border-primary/30 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center">
              <span className="text-xs font-mono text-primary">{authorShort.slice(0, 4)}</span>
            </div>
            <div>
              <Link to={`/profile/${author}`} className="text-sm font-medium hover:text-primary transition-colors">
                {authorShort}
              </Link>
              <p className="text-xs text-muted-foreground">{timeAgo}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isEncrypted && (
              <div className="flex items-center gap-1 text-xs text-amber-500">
                <Lock className="w-3 h-3" />
                <span>Encrypted</span>
              </div>
            )}
            {isBurned && (
              <div className="flex items-center gap-1 text-xs text-destructive">
                <Flame className="w-3 h-3" />
                <span>Burned</span>
              </div>
            )}
          </div>
        </div>

        <div className="min-h-[40px]">
          {isBurned ? (
            <div className="text-muted-foreground italic text-sm">This post has been burned.</div>
          ) : isEncrypted && !isOwner ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Lock className="w-4 h-4" />
              <span className="text-sm">Encrypted content - access required</span>
            </div>
          ) : storedContent ? (
            <p className="text-sm break-words whitespace-pre-wrap">{storedContent}</p>
          ) : (
            <p className="text-sm text-muted-foreground font-mono text-xs">
              {contentHash.slice(0, 10)}...{contentHash.slice(-8)}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Index() {
  const [composeOpen, setComposeOpen] = useState(false);
  const { authenticated, user, login } = usePrivy();
  const { address } = useAccount();

  const privyAddress = user?.wallet?.address as `0x${string}` | undefined;
  const readAddress = (address ?? privyAddress) as `0x${string}` | undefined;

  const {
    data: profileData,
    isLoading: profileLoading,
    refetch: refetchProfile,
  } = useProfile(readAddress);

  const { createPost, createTimeLockPost, isPending } = useVeilContent();
  const {
    data: userPostHashes,
    isLoading: postsLoading,
    refetch: refetchPosts,
  } = useUserPosts(readAddress);

  const shortUserAddress = readAddress ? `${readAddress.slice(0, 4)}...${readAddress.slice(-2)}` : "You";

  const isWalletSyncing = authenticated && !!privyAddress && !address;
  const hasProfile = Boolean(profileData?.[2]);

  const handleRefresh = useCallback(() => {
    refetchProfile();
    refetchPosts();
    toast.success("Feed refreshed");
  }, [refetchProfile, refetchPosts]);

  const handleSubmitPost = async (data: PostData) => {
    // Writes require wagmi to have an active wallet.
    if (!address) {
      toast.error("Wallet belum tersinkron—tunggu 1-2 detik (tanpa reconnect)");
      return;
    }

    try {
      const contentHash = await hashContent(data.content);
      
      // Save content off-chain before creating on-chain post
      saveContent(contentHash, data.content);

      if (data.isTimeLocked && data.revealTime) {
        await createTimeLockPost(
          contentHash,
          BigInt(Math.floor(data.revealTime.getTime() / 1000)),
          BigInt(data.minReputation),
          data.requiresMutual
        );
      } else {
        await createPost(
          contentHash,
          data.isEncrypted,
          [],
          BigInt(data.minReputation),
          data.requiresMutual
        );
      }

      toast.success("Post created successfully!");
      setComposeOpen(false);
      
      // Auto-refresh posts after creation
      setTimeout(() => {
        refetchPosts();
      }, 2000);
    } catch (error) {
      console.error("Create post error:", error);
      toast.error("Failed to create post");
    }
  };

  const posts = userPostHashes as `0x${string}`[] | undefined;

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Connect/Profile CTA */}
        {!authenticated ? (
          <Card className="glass border-primary/20">
            <CardContent className="p-4 sm:p-6 text-center">
              <Shield className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h2 className="text-lg font-bold mb-2">Welcome to VEIL</h2>
              <p className="text-sm text-muted-foreground mb-4">
                The encrypted social layer. Connect your wallet to start.
              </p>
              <Button onClick={login} className="veil-glow-sm">
                Connect Wallet
              </Button>
            </CardContent>
          </Card>
        ) : isWalletSyncing || !readAddress || profileLoading ? (
          <Card className="glass border-primary/20">
            <CardContent className="p-4 sm:p-6 text-center">
              <Loader2 className="w-10 h-10 mx-auto mb-4 text-primary animate-spin" />
              <h2 className="text-lg font-bold mb-2">Syncing wallet…</h2>
              <p className="text-sm text-muted-foreground">
                Lagi nyambungin sesi Privy → wagmi supaya data on-chain kebaca.
              </p>
            </CardContent>
          </Card>
        ) : !hasProfile ? (
          <Card className="glass border-primary/20">
            <CardContent className="p-4 sm:p-6 text-center">
              <Shield className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h2 className="text-lg font-bold mb-2">Create Your Veil Identity</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Set up your encrypted identity to access all VEIL features.
              </p>
              <Button asChild className="veil-glow-sm">
                <Link to="/console">Create Identity</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Compose CTA */}
            <div className="glass p-3 sm:p-4 rounded-xl flex items-center gap-3 sm:gap-4">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-xs sm:text-sm font-mono text-primary">{shortUserAddress}</span>
              </div>
              <Button
                variant="outline"
                className="flex-1 justify-start text-muted-foreground border-border hover:bg-secondary h-9 sm:h-10 text-sm min-w-0"
                onClick={() => setComposeOpen(true)}
              >
                <span className="truncate">What's on your mind?</span>
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0"
                onClick={handleRefresh}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                className="bg-primary text-primary-foreground hover:bg-primary/90 veil-glow-sm w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0"
                onClick={() => setComposeOpen(true)}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PenSquare className="w-4 h-4" />
                )}
              </Button>
            </div>

            {/* Posts Feed */}
            {postsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="glass">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      </div>
                      <Skeleton className="h-16 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : posts && posts.length > 0 ? (
              <div className="space-y-4">
                {[...posts].reverse().map((postHash) => (
                  <PostItem key={postHash} postHash={postHash} viewerAddress={readAddress} />
                ))}
              </div>
            ) : (
              <Card className="glass">
                <CardContent className="p-6 sm:p-8 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">Your Feed is Empty</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create your first post or explore trending content.
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button variant="outline" asChild>
                      <Link to="/explore">Explore</Link>
                    </Button>
                    <Button onClick={() => setComposeOpen(true)}>
                      Create Post
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <ComposeModal 
        open={composeOpen} 
        onOpenChange={setComposeOpen} 
        onSubmit={handleSubmitPost}
      />
    </MainLayout>
  );
}