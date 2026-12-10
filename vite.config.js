import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    VitePWA({
      injectRegister: "script",
      manifest: {
        id: "./",
        name: "Vivo Sales Tracker",
        short_name: "Vivo Sales",
        description: "ติดตามยอดขายรายวันของพนักงานและภาพรวมทุกเขต",
        lang: "th",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#0b143d",
        theme_color: "#142152",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      includeAssets: ["icons/apple-touch-icon.png"],
      workbox: {
        globPatterns: ["**/*.{html,js,css,png,webp,webmanifest,woff2}"],
        navigateFallback: "index.html",
      },
    }),
  ],
});
