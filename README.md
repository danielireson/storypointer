# Storypointer

Play planning poker together over a video call. Share a 3D table, vote privately from a phone or browser tab and reveal everyone's estimates together.

## Local setup

The [v1 architecture](AGENTS.md#stack-and-boundaries) uses one pnpm workspace and one Fastify process serving a React client and live Socket.IO sessions. The host loads the 3D table. Private controllers stay entirely 2D.

This repository currently contains specifications only. Setup and build commands will follow once verified during scaffolding. The first playable milestone is a replayable freehand round with one host and two private controllers.

## Guides

- [Product](docs/PRODUCT.md) covers the user journey, voting rules and v1 scope.
- [Design](docs/DESIGN.md) covers the table, hand, references and visual checks.
- [Working conventions](AGENTS.md) define engineering boundaries and autonomous sessions.
- [Roadmap](docs/TASKS.md) tracks priorities and verification.
- [Deployment](docs/DEPLOYMENT.md) describes local preflight, Dokku releases and recovery.
