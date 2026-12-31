import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    const value = loadEnv(mode, ".").VITE_API_URL;
    const url = new URL(value || "http://localhost:5000");
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (!["localhost", "127.0.0.1"].includes(url.hostname) &&
        url.protocol !== "https:") ||
      (process.env.VERCEL &&
        (!value || url.protocol !== "https:" || url.origin !== value))
    )
      throw Error("Configure VITE_API_URL with an HTTPS API origin");
  }
  return {
    plugins: [react(), tailwindcss()],
  };
});
import process from "node:process";
