import { Lock, TrendingUp, Activity, UserPlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

export function RightSidebar() {
  return (
    <aside className="hidden xl:flex flex-col w-72 2xl:w-80 h-[calc(100vh-3.5rem)] sticky top-14 border-l border-border flex-shrink-0">
      <ScrollArea className="flex-1 p-3">
        <div className="flex flex-col gap-4">
          {/* Suggested Circles */}
          <Card className="glass border-border">
            <CardHeader className="pb-3 px-4 pt-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="truncate">Suggested Circles</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              {["Privacy Advocates", "Zero Knowledge", "DeFi Builders"].map((circle) => (
                <div key={circle} className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground truncate">{circle}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10 flex-shrink-0"
                  >
                    Join
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Trending Encrypted */}
          <Card className="glass border-border">
            <CardHeader className="pb-3 px-4 pt-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="truncate">Trending Encrypted</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <Lock className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 h-4 bg-muted/50 rounded encrypted-blur min-w-0" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Your Metrics */}
          <Card className="glass border-border">
            <CardHeader className="pb-3 px-4 pt-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="truncate">Your Metrics</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 px-4 pb-4">
              <div className="flex items-center justify-between text-sm gap-2">
                <span className="text-muted-foreground truncate">Reputation</span>
                <span className="text-primary font-mono flex-shrink-0">•••• VEIL</span>
              </div>
              <div className="flex items-center justify-between text-sm gap-2">
                <span className="text-muted-foreground truncate">Connections</span>
                <span className="text-primary font-mono flex-shrink-0">•••• VEIL</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full mt-2 border-primary/30 text-primary hover:bg-primary/10"
              >
                <Lock className="w-3 h-3 mr-2 flex-shrink-0" />
                Decrypt
              </Button>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </aside>
  );
}
