import { cn } from "@/lib/utils";
import { Shield, Star, Crown } from "lucide-react";

type Tier = "human" | "contributor" | "core";

interface TierBadgeProps {
  tier: Tier;
  className?: string;
  showLabel?: boolean;
}

const tierConfig = {
  human: {
    icon: Shield,
    label: "Human",
    className: "tier-human",
  },
  contributor: {
    icon: Star,
    label: "Contributor",
    className: "tier-contributor",
  },
  core: {
    icon: Crown,
    label: "Core",
    className: "tier-core",
  },
};

export function TierBadge({ tier, className, showLabel = false }: TierBadgeProps) {
  const config = tierConfig[tier];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
        config.className,
        className
      )}
    >
      <Icon className="w-3 h-3" />
      {showLabel && <span>{config.label}</span>}
    </span>
  );
}
