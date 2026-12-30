import { createApp } from "./app.ts";
import { inspect } from "./operator.ts";
const { app, registry } = createApp(!process.execArgv.includes("--conditions=development"));
const address = await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3000) });
const closeInspector = await inspect(Number(new URL(address).port), registry.counts);
async function shutdown() {
  await app.close();
  await closeInspector();
}
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, shutdown);
