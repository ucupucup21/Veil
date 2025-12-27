import { Home, Compass, PenSquare, Users, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Compass, label: "Explore", path: "/explore" },
  { icon: PenSquare, label: "Post", path: "/compose", isAction: true },
  { icon: Users, label: "Circles", path: "/circles" },
  { icon: User, label: "Profile", path: "/profile" },
];

export function MobileNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-border safe-area-pb">
      <div className="flex items-center justify-around h-16 px-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 px-2 py-2 text-muted-foreground rounded-xl min-w-[3.5rem]",
              "hover:text-foreground transition-colors",
              item.isAction && "bg-primary/10"
            )}
            activeClassName="text-primary"
          >
            <item.icon className={cn(
              "w-5 h-5",
              item.isAction && "text-primary"
            )} />
            <span className="text-[10px] font-medium truncate">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
