import { useEffect, useMemo } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { useSetActiveWallet } from "@privy-io/wagmi";

export function useEnsureActiveWallet() {
  const { ready, authenticated, user } = usePrivy();
  const { wallets } = useWallets();
  const { address } = useAccount();
  const { setActiveWallet } = useSetActiveWallet();

  const preferredAddress = user?.wallet?.address?.toLowerCase();

  const preferredWallet = useMemo(() => {
    if (!wallets?.length) return undefined;
    if (preferredAddress) {
      return wallets.find((w) => w.address.toLowerCase() === preferredAddress) ?? wallets[0];
    }
    return wallets[0];
  }, [wallets, preferredAddress]);

  useEffect(() => {
    if (!ready || !authenticated) return;
    if (!preferredWallet) return;

    if (address && address.toLowerCase() === preferredWallet.address.toLowerCase()) return;

    void setActiveWallet(preferredWallet);
  }, [ready, authenticated, preferredWallet, address, setActiveWallet]);
}
