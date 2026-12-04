import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import { fileURLToPath } from "node:url";
export default defineConfig(({ command, mode }) => {
  // Vite não injeta variáveis privadas em process.env automaticamente.
  // No dev, disponibilize apenas no processo Node; no deploy, use o ambiente da Hostinger.
  if (command === "serve") {
    const env = loadEnv(mode, process.cwd(), ["SUPABASE_", "DISCORD_BOT_TOKEN"]);
    for (const [key, value] of Object.entries(env)) {
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
  return {
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server: { port: 8080 },
    plugins: [
      tailwindcss(),
      tanstackStart({ server: { entry: "server" } }),
      nitro({ preset: "node-server" }),
      react(),
    ],
  };
});
