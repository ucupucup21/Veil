import { useState } from "react";
import { X, Lock, Clock, Flame, Users, Shield } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ComposeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (data: PostData) => void;
}

interface PostData {
  content: string;
  isEncrypted: boolean;
  minReputation: number;
  requiresMutual: boolean;
  isTimeLocked: boolean;
  revealTime?: Date;
  isBurnable: boolean;
}

export function ComposeModal({ open, onOpenChange, onSubmit }: ComposeModalProps) {
  const [content, setContent] = useState("");
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [minReputation, setMinReputation] = useState([0]);
  const [requiresMutual, setRequiresMutual] = useState(false);
  const [isTimeLocked, setIsTimeLocked] = useState(false);
  const [isBurnable, setIsBurnable] = useState(false);

  const handleSubmit = () => {
    onSubmit?.({
      content,
      isEncrypted,
      minReputation: minReputation[0],
      requiresMutual,
      isTimeLocked,
      isBurnable,
    });
    setContent("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass border-border sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Create Post
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Content */}
          <Textarea
            placeholder="What's on your mind?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[120px] bg-secondary border-border focus:border-primary/50 resize-none"
          />

          {/* Toggle: Public / Encrypted */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
            <div className="flex items-center gap-2">
              <Lock className={cn("w-4 h-4", isEncrypted ? "text-primary" : "text-muted-foreground")} />
              <span className="text-sm font-medium">Encrypted Post</span>
            </div>
            <Switch checked={isEncrypted} onCheckedChange={setIsEncrypted} />
          </div>

          {/* Encrypted Options */}
          {isEncrypted && (
            <div className="space-y-4 p-4 rounded-lg border border-primary/20 bg-primary/5">
              {/* Min Reputation */}
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  Minimum Reputation: {minReputation[0]}
                </Label>
                <Slider
                  value={minReputation}
                  onValueChange={setMinReputation}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* Requires Mutual */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Require Mutual Connection</span>
                </div>
                <Switch checked={requiresMutual} onCheckedChange={setRequiresMutual} />
              </div>

              {/* Time Lock */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Time-Locked Post</span>
                </div>
                <Switch checked={isTimeLocked} onCheckedChange={setIsTimeLocked} />
              </div>

              {/* Burnable */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Burnable (once burned, unrecoverable)</span>
                </div>
                <Switch checked={isBurnable} onCheckedChange={setIsBurnable} />
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!content.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90 veil-glow-sm"
            >
              {isEncrypted ? (
                <>
                  <Lock className="w-4 h-4 mr-2" />
                  Post Encrypted
                </>
              ) : (
                "Post"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
