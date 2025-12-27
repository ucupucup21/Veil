import { Home, Compass, Users, MessageCircle, Bell, User, Settings, Terminal } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Compass, label: "Explore", path: "/explore" },
  { icon: Users, label: "Circles", path: "/circles" },
  { icon: MessageCircle, label: "Messages", path: "/messages" },
  { icon: Bell, label: "Notifications", path: "/notifications" },
  { icon: User, label: "Profile", path: "/profile" },
  { icon: Settings, label: "Settings", path: "/settings" },
  { icon: Terminal, label: "Veil Console", path: "/console" },
];

export function LeftSidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-60 xl:w-64 h-[calc(100vh-3.5rem)] sticky top-14 border-r border-border flex-shrink-0">
      <ScrollArea className="flex-1 p-3">
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground",
                "hover:bg-secondary hover:text-foreground transition-all duration-200"
              )}
              activeClassName="bg-primary/10 text-primary border border-primary/20"
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </ScrollArea>
    </aside>
  );
}
