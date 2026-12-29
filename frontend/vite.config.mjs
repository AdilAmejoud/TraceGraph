import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "tailwindcss";
import autoprefixer from "autoprefixer";
import network from "../blockchain/network.cjs";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const file = "cache/local.json";
  const deployment = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  return {
    plugins: [react(), {
      name: "local-deployment",
      configureServer(server) {
        const path = resolve(file);
        server.watcher.add(path);
        server.watcher.on("all", (event, changed) => {
          if (resolve(changed) === path && ["add", "change", "unlink"].includes(event))
            void server.restart();
        });
      }
    }],
    envDir: process.cwd(),
    define: { __NETWORK__: JSON.stringify({
      ...network, address: env.VITE_CONTRACT_ADDRESS ||
        (deployment.chainId === network.chainId ? deployment.address : "")
    }) },
    css: { postcss: { plugins: [tailwind({
      content: ["./frontend/index.html", "./frontend/src/**/*.{ts,tsx}"],
      theme: { extend: { colors: { navy: "#14243B", accent: "#2563EB", canvas: "#F5F7FA" } } }
    }), autoprefixer()] } }
  };
});
