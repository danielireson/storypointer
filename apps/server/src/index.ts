import { createApp } from "./app.ts";
const { app } = createApp(!process.execArgv.includes("--conditions=development"));
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3000) });
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => void app.close());
