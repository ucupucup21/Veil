import { useState } from "react";
import { Lock, Clock, Flame, Heart, MessageCircle, Share2, Unlock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TierBadge } from "@/components/ui/TierBadge";
import { cn } from "@/lib/utils";

interface PostCardProps {
  author: {
    address: string;
    tier: "human" | "contributor" | "core";
  };
  content?: string;
  isEncrypted: boolean;
  isTimeLocked?: boolean;
  isBurned?: boolean;
  revealTime?: number;
  hasAccess?: boolean;
  engagementScore?: number;
  onUnlock?: () => void;
  onReact?: () => void;
}

export function PostCard({
  author,
  content,
  isEncrypted,
  isTimeLocked,
  isBurned,
  revealTime,
  hasAccess = false,
  engagementScore,
  onUnlock,
  onReact,
}: PostCardProps) {
  const [showSpark, setShowSpark] = useState(false);

  const shortAddress = `${author.address.slice(0, 6)}...${author.address.slice(-4)}`;
  const canView = !isEncrypted || hasAccess;

  const handleReact = () => {
    setShowSpark(true);
    setTimeout(() => setShowSpark(false), 500);
    onReact?.();
  };

  return (
    <Card className={cn(
      "glass-hover overflow-hidden",
      isBurned && "opacity-60 grayscale"
    )}>
      <CardContent className="p-3 sm:p-4">
        {/* Header */}
        <div className="flex items-start sm:items-center gap-2 sm:gap-3 mb-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center flex-shrink-0">
            <span className="text-xs sm:text-sm font-mono text-primary">{author.address.slice(2, 4)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs sm:text-sm truncate">{shortAddress}</span>
              <TierBadge tier={author.tier} />
            </div>
          </div>
          {/* Status badges */}
          <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
            {isEncrypted && !hasAccess && (
              <span className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full bg-primary/10 text-primary text-[10px] sm:text-xs">
                <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span className="hidden xs:inline">VEIL</span>
              </span>
            )}
            {isTimeLocked && (
              <span className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full bg-muted text-muted-foreground text-[10px] sm:text-xs">
                <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span className="hidden xs:inline">Locked</span>
              </span>
            )}
            {isBurned && (
              <span className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full bg-destructive/20 text-destructive text-[10px] sm:text-xs">
                <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span className="hidden xs:inline">Burned</span>
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="mb-3 sm:mb-4">
          {canView && content ? (
            <p className="text-foreground leading-relaxed text-sm sm:text-base break-words">{content}</p>
          ) : (
            <div className="relative">
              <p className="encrypted-blur select-none text-muted-foreground text-sm sm:text-base">
                This content is protected by VEIL encryption. Only authorized viewers can access this post.
              </p>
              <div className="absolute inset-0 flex items-center justify-center">
                <Button
                  onClick={onUnlock}
                  variant="outline"
                  size="sm"
                  className="border-primary/50 text-primary hover:bg-primary/10 veil-glow-sm text-xs sm:text-sm h-8"
                >
                  <Unlock className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                  Try Unlock
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Engagement */}
        <div className="flex items-center justify-between pt-2 sm:pt-3 border-t border-border">
          <div className="flex items-center gap-0.5 sm:gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReact}
              disabled={!canView}
              className="relative text-muted-foreground hover:text-primary hover:bg-primary/10 h-8 w-8 sm:h-9 sm:w-9 p-0"
            >
              <Heart className={cn("w-4 h-4", showSpark && "text-primary")} />
              {showSpark && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-8 h-8 rounded-full bg-primary/30 animate-spark" />
                </span>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!canView}
              className="text-muted-foreground hover:text-foreground hover:bg-secondary h-8 w-8 sm:h-9 sm:w-9 p-0"
            >
              <MessageCircle className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground hover:bg-secondary h-8 w-8 sm:h-9 sm:w-9 p-0"
            >
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground">
            <span className="font-mono">
              {isEncrypted ? "•••• VEIL" : engagementScore ?? 0}
            </span>
            <span className="hidden xs:inline">engagement</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
