# Storypointer

Real-time planning poker for remote teams.

![Eight participants around the Storypointer table with their cards face down](apps/web/src/entry/face-down.webp)

## Motivation

I wanted planning poker on a video call to feel more like sitting around a table together. The host shares the table on screen and everyone picks a card privately on their phone or in a browser tab. Once everyone’s ready, the cards turn over together.

## Technology

TypeScript, React, Three.js, React Three Fiber, Node.js, Fastify and Socket.IO.

## Development

Use Node.js 26.15.1 and pnpm 12.30.1.

```shell
pnpm install --frozen-lockfile
pnpm dev
```

This starts Vite and Fastify and watches for changes. Open [127.0.0.1:5187](http://127.0.0.1:5187/), choose **Create session** and select **Copy join link**.

To play locally, open the link in a second tab. Use separate browser profiles for additional players.

## Testing

```shell
pnpm test
```

This runs the unit and integration tests. See the [testing guide](docs/VERIFICATION.md) for browser tests.

## Production

```shell
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Fastify serves the built app and live sessions on port 3000. A [Dockerfile](Dockerfile) is also included for [deployment](docs/DEPLOYMENT.md).

Sessions are held in memory. Copy the summary before closing the session, restarting the server or leaving it idle for 30 minutes.

## Project guides

[Product](docs/PRODUCT.md) · [Design](docs/DESIGN.md) · [Architecture](AGENTS.md#stack-and-boundaries) · [Delivered work](docs/TASKS.md)
