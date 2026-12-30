import { createConnection, createServer } from "node:net";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { chmodSync, lstatSync, mkdirSync, rmSync } from "node:fs";
import { once } from "node:events";

function location(port: number) {
  const directory = join(tmpdir(), "storypointer-" + process.getuid?.() + "-" + port);
  const path =
    process.platform === "win32"
      ? "\\\\.\\pipe\\storypointer-" + port
      : join(directory, "rooms.sock");
  return { directory, path };
}
type Counts = { rooms: number; connections: number };
// Local process inspection only. Never expose a public HTTP or socket command.
export async function inspect(port: number, counts: () => Counts) {
  const { directory, path } = location(port);
  if (process.platform !== "win32") {
    mkdirSync(directory, { mode: 0o700, recursive: true });
    const owner = lstatSync(directory);
    if (!owner.isDirectory() || owner.uid !== process.getuid?.() || owner.mode & 0o077)
      throw new Error("Unsafe operator directory");
    // HTTP has already bound the port. Remove only a socket left by a crashed process.
    if (lstatSync(path, { throwIfNoEntry: false })?.isSocket()) rmSync(path);
  }
  const server = createServer((socket) => {
    socket.on("error", () => socket.destroy());
    socket.end(JSON.stringify(counts()) + "\n");
    socket.setTimeout(1500, () => socket.destroy());
  });
  server.listen(path);
  await once(server, "listening");
  if (process.platform !== "win32") chmodSync(path, 0o600);
  return async () => {
    const closed = once(server, "close");
    server.close();
    await closed;
  };
}
export async function readCounts(port: number): Promise<Counts> {
  const socket = createConnection(location(port).path);
  socket.setTimeout(2000, () => socket.destroy(new Error("Inspection timed out")));
  let data = "";
  for await (const chunk of socket) data += chunk;
  const { rooms, connections } = JSON.parse(data);
  if (
    !Number.isSafeInteger(rooms) ||
    rooms < 0 ||
    !Number.isSafeInteger(connections) ||
    connections < 0
  )
    throw new Error("Invalid inspection result");
  return { rooms, connections };
}
