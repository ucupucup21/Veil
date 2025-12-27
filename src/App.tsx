import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider } from "@privy-io/wagmi";
import { config } from "@/config/wagmi";
import { PRIVY_APP_ID, privyConfig } from "@/config/privy";
import { FhevmProvider } from "@/contexts/FhevmContext";

// Pages
import Index from "./pages/Index";
import Explore from "./pages/Explore";
import Circles from "./pages/Circles";
import Messages from "./pages/Messages";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Console from "./pages/Console";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <PrivyProvider appId={PRIVY_APP_ID} config={privyConfig}>
    <QueryClientProvider client={queryClient}>
      <WagmiProvider config={config}>
        <FhevmProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/explore" element={<Explore />} />
                <Route path="/circles" element={<Circles />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/profile/:address" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/console" element={<Console />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </FhevmProvider>
      </WagmiProvider>
    </QueryClientProvider>
  </PrivyProvider>
);

export default App;
