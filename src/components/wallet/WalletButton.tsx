import { usePrivy, useWallets } from "@privy-io/react-auth";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, ChevronDown, User, Copy, Check } from "lucide-react";
import { TierBadge } from "@/components/ui/TierBadge";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

export function WalletButton() {
  const { login, logout, authenticated, ready, user } = usePrivy();
  const { wallets } = useWallets();
  const [copied, setCopied] = useState(false);

  // Get the first wallet address
  const wallet = wallets[0];
  const address = wallet?.address || user?.wallet?.address;

  const handleCopyAddress = async () => {
    if (address) {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success("Address copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!ready) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled
        className="border-border text-muted-foreground"
      >
        <Wallet className="w-4 h-4 mr-2" />
        <span className="hidden sm:inline">Loading...</span>
      </Button>
    );
  }

  if (!authenticated) {
    return (
      <Button
        onClick={login}
        variant="outline"
        size="sm"
        className="border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/50 transition-all"
      >
        <Wallet className="w-4 h-4 mr-2" />
        <span className="hidden sm:inline">Connect</span>
      </Button>
    );
  }

  const shortAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "Connected";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-primary/30 hover:bg-primary/10 hover:border-primary/50 transition-all gap-2"
        >
          <TierBadge tier="human" />
          <span className="font-mono text-sm hidden sm:inline">{shortAddress}</span>
          <ChevronDown className="w-3 h-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="glass border-border w-56">
        <div className="px-3 py-2">
          <p className="text-xs text-muted-foreground mb-1">Connected Wallet</p>
          <p className="font-mono text-xs text-foreground break-all">{address}</p>
        </div>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem
          onClick={handleCopyAddress}
          className="cursor-pointer focus:bg-secondary"
        >
          {copied ? (
            <Check className="w-4 h-4 mr-2 text-primary" />
          ) : (
            <Copy className="w-4 h-4 mr-2" />
          )}
          Copy Address
        </DropdownMenuItem>
        <DropdownMenuItem className="cursor-pointer focus:bg-secondary">
          <User className="w-4 h-4 mr-2" />
          View Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem
          onClick={logout}
          className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
