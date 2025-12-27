import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Lock, PenSquare } from "lucide-react";

export default function Messages() {
  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Messages</h1>
          <Button size="sm" className="gap-2">
            <PenSquare className="w-4 h-4" />
            <span className="hidden sm:inline">New</span>
          </Button>
        </div>

        {/* Empty State */}
        <Card className="glass">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-medium mb-2">No messages yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Send encrypted messages to your connections
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-primary">
              <Lock className="w-3 h-3" />
              <span>End-to-end encrypted with VEIL</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
