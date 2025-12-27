import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useVeilCircles } from "@/hooks/useVeilCircles";
import { useProfile } from "@/hooks/useVeilCore";
import { usePrivy } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { Plus, Users, Lock, Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { keccak256, toBytes } from "viem";

export default function Circles() {
  const [createOpen, setCreateOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  
  const { authenticated, user } = usePrivy();
  const { address: wagmiAddress } = useAccount();
  
  // Use wagmi address or fallback to privy address for reads
  const privyAddress = user?.wallet?.address as `0x${string}` | undefined;
  const readAddress = (wagmiAddress ?? privyAddress) as `0x${string}` | undefined;
  
  const { data: profileData, isLoading: profileLoading } = useProfile(readAddress);
  const { createCircle, isPending } = useVeilCircles();
  
  const isWalletSyncing = authenticated && !!privyAddress && !wagmiAddress;
  const hasProfile = Boolean(profileData?.[2]);

  const handleCreateCircle = async () => {
    if (!description.trim()) {
      toast.error("Please enter a description");
      return;
    }

    try {
      const descriptionHash = keccak256(toBytes(description)) as `0x${string}`;
      await createCircle(descriptionHash, isOpen);
      toast.success("Circle created successfully!");
      setCreateOpen(false);
      setDescription("");
    } catch (error) {
      console.error("Create circle error:", error);
      toast.error("Failed to create circle");
    }
  };

  // Show syncing/loading state
  if (isWalletSyncing || profileLoading) {
    return (
      <MainLayout>
        <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4">
          <Card className="glass border-primary/20">
            <CardContent className="p-6 text-center">
              <Loader2 className="w-10 h-10 mx-auto mb-4 text-primary animate-spin" />
              <h2 className="text-lg font-bold mb-2">Syncing…</h2>
              <p className="text-sm text-muted-foreground">
                Menunggu data wallet dan profile.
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
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Circles</h1>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Create
              </Button>
            </DialogTrigger>
            <DialogContent className="glass border-border">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Create Circle
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Circle Description</Label>
                  <Input
                    placeholder="What is this circle about?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-secondary border-border"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">Open to join</span>
                  </div>
                  <Switch checked={isOpen} onCheckedChange={setIsOpen} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateCircle} disabled={isPending}>
                    {isPending ? "Creating..." : "Create Circle"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* My Circles */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">My Circles</h2>
          <Card className="glass">
            <CardContent className="p-6 text-center text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 text-primary/50" />
              <p className="text-sm">You haven't joined any circles yet</p>
              <p className="text-xs mt-1">Create or join circles to participate in encrypted governance</p>
            </CardContent>
          </Card>
        </div>

        {/* Discover */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Discover</h2>
          <Card className="glass border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">Encrypted circles</p>
                  <p className="text-xs text-muted-foreground">Member count and governance hidden</p>
                </div>
                <span className="text-xs text-primary px-2 py-0.5 rounded-full bg-primary/10">
                  VEIL
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
