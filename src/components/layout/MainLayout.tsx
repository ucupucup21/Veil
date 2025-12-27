import { ReactNode } from "react";
import { TopBar } from "./TopBar";
import { LeftSidebar } from "./LeftSidebar";
import { RightSidebar } from "./RightSidebar";
import { MobileNav } from "./MobileNav";
import { useEnsureActiveWallet } from "@/hooks/useEnsureActiveWallet";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  useEnsureActiveWallet();

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <TopBar />
      <div className="flex w-full max-w-full">
        <LeftSidebar />
        <main className="flex-1 min-w-0 min-h-[calc(100vh-3.5rem)] pb-20 lg:pb-4 overflow-x-hidden">
          {children}
        </main>
        <RightSidebar />
      </div>
      <MobileNav />
    </div>
  );
}
