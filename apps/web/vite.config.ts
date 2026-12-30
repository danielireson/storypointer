import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const target = "http://127.0.0.1:" + (process.env.PORT ?? 3000);
export default defineConfig({
  appType: "mpa",
  plugins: [
    react(),
    {
      name: "browser-routes",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (/^\/(join|host)(\?|$)/.test(req.url ?? "")) req.url = "/index.html";
          next();
        });
      },
    },
  ],
  server: {
    host: "127.0.0.1",
    strictPort: true,
    port: Number(process.env.WEB_PORT ?? 5187),
    proxy: { "/api": target, "/socket.io/": { target, ws: true } },
  },
});
