import { createApp } from "./app.ts";
import { inspect } from "./operator.ts";
const { app, registry } = createApp(!process.execArgv.includes("--conditions=development"));
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3000) });
const address = app.server.address();
if (!address || typeof address === "string") throw new Error("Missing TCP listener");
const closeInspector = await inspect(address.port, registry.counts);
async function shutdown() {
  await app.close();
  await closeInspector();
}
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, shutdown);
