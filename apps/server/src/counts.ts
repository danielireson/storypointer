import { readCounts } from "./operator.ts";
try {
  console.log(JSON.stringify(await readCounts(Number(process.env.PORT ?? 3000))));
} catch {
  console.error("Cannot inspect the running server. Confirm the container, user and PORT.");
  process.exitCode = 1;
}
