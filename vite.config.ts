import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      // Privy packages sometimes include PURE annotations in positions Rollup flags.
      onwarn(warning, warn) {
        if ((warning as any)?.code === "INVALID_ANNOTATION") return;
        warn(warning);
      },
    },
  },
}));
