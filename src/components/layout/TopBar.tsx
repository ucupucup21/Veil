import { Search, PenSquare, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WalletButton } from "@/components/wallet/WalletButton";

export function TopBar() {
  return (
    <header className="sticky top-0 z-50 glass border-b border-border">
      <div className="flex items-center justify-between h-14 px-3 sm:px-4 gap-2 sm:gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center veil-glow-sm">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-lg sm:text-xl font-bold text-gradient hidden sm:block">VEIL</span>
        </div>

        {/* Search - hidden on very small screens */}
        <div className="flex-1 max-w-md hidden xs:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search VEIL..."
              className="pl-10 bg-secondary border-border focus:border-primary/50 focus:ring-primary/20 h-9"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <Button
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90 veil-glow-sm h-8 sm:h-9 px-2 sm:px-3"
          >
            <PenSquare className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Compose</span>
          </Button>
          <WalletButton />
        </div>
      </div>
    </header>
  );
}
