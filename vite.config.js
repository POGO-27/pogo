import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const NOT_PREBUNDLED = new Set([
  "react",
  "react-dom",
  "@tanstack/react-start",
  "@tanstack/react-router",
  "@tanstack/react-router-ssr-query",
  "tailwindcss-animate",
]);

const { dependencies } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
);

const SDK_TRANSPORTS = ["partysocket", "socket.io-client"];
const PREBUNDLE = [
  ...Object.keys(dependencies).filter((name) => !NOT_PREBUNDLED.has(name)),
  ...SDK_TRANSPORTS,
];

const BROWSER_PREBUNDLE = [
  "@tanstack/react-router",
  "@tanstack/react-router/ssr/client",
  "@tanstack/router-core",
  "@tanstack/router-core/isServer",
  "@tanstack/router-core/ssr/client",
  "@tanstack/router-core/scroll-restoration-script",
  "@tanstack/history",
  "@tanstack/start-fn-stubs",
  "seroval",
  "seroval-plugins/web",
  "cookie-es",
];

const srcPath = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  base: "/pogo/",
  resolve: {
    alias: { "@": srcPath },
  },
  optimizeDeps: { include: [...PREBUNDLE, ...BROWSER_PREBUNDLE] },
  environments: {
    ssr: {
      optimizeDeps: { include: PREBUNDLE },
      build: {
        sourcemap: true,
        rolldownOptions: {
          output: { sourcemapExcludeSources: true },
        },
      },
    },
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: false }),
    tanstackStart({
      srcDirectory: "src",
      spa: {
        enabled: true,
        prerender: {
          outputPath: "/index.html",
        },
      },
    }),
    react(),
  ],
});
