import { sepolia } from "viem/chains";
import type { PrivyClientConfig } from "@privy-io/react-auth";

export const PRIVY_APP_ID = "cmjn7ybo0002dks0ccoqji56y";

export const privyConfig: PrivyClientConfig = {
  loginMethods: ["wallet", "email"],

  appearance: {
    theme: "dark",
    accentColor: "#EAB308",
    showWalletLoginFirst: true,
  },

  embeddedWallets: {
    ethereum: {
      createOnLogin: "users-without-wallets",
    },
  },

  supportedChains: [sepolia],
  defaultChain: sepolia,
};
