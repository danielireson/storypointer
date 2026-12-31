# Storypointer

Real-time planning poker for remote teams. Share the 3D table on a video call, invite teammates with a link and reveal everyone’s estimates together. Each person votes privately on a phone or in a browser tab. No accounts required.

![Eight participants around the Storypointer table with their cards face down](apps/web/src/entry/face-down.webp)

## Run locally

Use Node.js 26.15.1 and pnpm 12.30.1 from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://127.0.0.1:5187/> and choose **Create session**. Select **Copy join link** and open the link in a second tab to vote. Use separate browser profiles to simulate multiple voters.

Sessions live in server memory. Copy the summary before closing the session, restarting the server or leaving it idle for 30 minutes.

## Documentation

[Product](docs/PRODUCT.md) · [Design](docs/DESIGN.md) · [Architecture](AGENTS.md#stack-and-boundaries) · [Testing](docs/VERIFICATION.md) · [Deployment](docs/DEPLOYMENT.md) · [Delivered work](docs/TASKS.md)
