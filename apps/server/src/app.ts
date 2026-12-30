import { installRooms, type Options } from "./rooms.ts";
import Fastify from "fastify";
import assets from "@fastify/static";
import { Server } from "socket.io";
import { fileURLToPath } from "node:url";
export function createApp(serveWeb = true, options: Options = {}) {
  const app = Fastify();
  const io = new Server(app.server, {
    transports: ["websocket"],
    serveClient: false,
    maxHttpBufferSize: 65536,
  });
  const registry = installRooms(io, options);
  app.addHook("preClose", async () => {
    registry.stop();
    io.engine.close();
  });
  app.get("/api/health", async (_, reply) => {
    reply.headers({
      "Cache-Control": "no-store",
      "X-Storypointer-Revision": process.env.GIT_REVISION ?? "local",
    });
    return { ok: true };
  });
  if (serveWeb) {
    app.register(assets, {
      root: fileURLToPath(new URL("../../web/dist/", import.meta.url)),
      index: false,
      cacheControl: false,
      setHeaders(res, path) {
        res.setHeader(
          "Cache-Control",
          path.includes("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
        );
      },
    });
    for (const route of ["/", "/host", "/join"])
      app.get(route, (_, reply) => reply.sendFile("index.html"));
  }
  return { app, io, registry };
}
