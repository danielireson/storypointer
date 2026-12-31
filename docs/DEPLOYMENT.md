# Deployment

Run `pnpm build` and `pnpm start` from the repository root to serve the production build at <http://127.0.0.1:3000/>. The same application runs in Docker. The release instructions below assume a Dokku app named `storypointer` with a public HTTPS domain.

## Runtime

Serve the built frontend, health endpoint and WebSocket connections from one web process behind Dokku nginx. Bind to `0.0.0.0` on `PORT`, defaulting to 3000. Use a multi-stage Dockerfile with a non-root production runtime and expose port 3000. Exclude secrets, local references and development output via `.dockerignore`. The image accepts the optional build argument `GIT_REVISION` (defaults to `local`) and sets `NODE_ENV=production`. No runtime secrets are required.

Keep one owner for all in-memory rooms. A restart, replacement or rollback ends those rooms and loses their history. Deploy between sessions. Keep user data, ticket content and credentials out of logs and reports.

Generate join links from the browser-facing origin for the environment under test. Connect Socket.IO on the same origin using WebSocket transport. In production use the public HTTPS hostname and WSS. Route `/socket.io/` upgrades through Vite during development and through Dokku nginx and any upstream CDN in production. See [local development](VERIFICATION.md#local-development) for ports. Revalidate HTML, cache fingerprinted assets long-term and prevent caching of session responses.

Incoming WebSocket messages are limited to 64 KiB. Each process allows 30 creation requests and 600 combined join, recovery and resume requests per minute per immediate peer address. Clients behind a shared proxy can share a limit. Each identity retains up to 256 command receipts for retries.

### Release identity and active rooms

Embed the reviewed Git revision in the image and expose it as an `X-Storypointer-Revision` header on the uncached health response. Preserve the health JSON below. Verify the header locally and through the public endpoint against the reviewed commit.

Inspect the existing web container using its actual container name or ID. On a Docker host use `docker exec "$container" node /app/apps/server/dist/counts.js`. From the app's working directory on the same machine and user as a local Node process use `PORT=3000 node apps/server/dist/counts.js`, matching its port. The command reads a private Unix socket in the running server's temporary directory. It reports only open rooms and authenticated connections. A one-off container cannot see the live registry.

Expect `{"rooms":0,"connections":0}` before replacing the container. Treat an error, absent socket or unknown revision as an incomplete check. A disconnected room still counts even when connections are zero. If any rooms remain, defer the release until facilitators have copied summaries and closed their rooms or the rooms have expired. Recheck immediately before replacement.

For a local rehearsal use `docker stop --time 10 "$container"` or send SIGTERM to the Node process. The server stops accepting rooms and connections, signals connected clients, closes sockets and HTTP, and cancels scheduled work. Clients that cannot resume after replacement show the room-ended screen. Treat sudden process loss as possible and never rely on a shutdown notification to preserve history.

## Preflight for every release

Confirm the branch, reviewed revision and deployment target. Build from a clean checkout of the reviewed commit so the revision header identifies the image contents. Preserve unrelated local work.

```sh
git status --short --branch
git log -1 --oneline
git remote -v
```

Run the [project checks](VERIFICATION.md#project-checks). Build and exercise the production image locally.

```sh
docker build --build-arg GIT_REVISION="$(git rev-parse HEAD)" -t storypointer:preflight .
docker run --rm -p 127.0.0.1:3000:3000 storypointer:preflight
```

Run the [smoke test](#smoke-test) using the local browser instructions below. Before replacing an existing release, identify the last verified revision, check for active sessions and allow users to copy their summaries. Prepare these checks before seeking any outstanding authorization to push or change Dokku.

## First deployment

Set `DOKKU_HOST` to the SSH hostname for Git pushes and `DOKKU_ADMIN` to an SSH destination that can run `sudo dokku`. These are shell variables for the operator. Keep GitHub `origin` separate. Add the deployment remote once if absent and verify the push target.

```sh
git remote add dokku "dokku@${DOKKU_HOST}:storypointer"
git remote get-url --push dokku
```

After preflight and authorization, create the app if absent. Configure Dokku to pass the pushed revision to the app before the first push. Confirm the deploy branch is `master`.

```sh
ssh "$DOKKU_ADMIN" 'sudo dokku apps:create storypointer' # Only if absent
ssh "$DOKKU_ADMIN" 'sudo dokku git:set storypointer rev-env-var GIT_REVISION'
ssh "$DOKKU_ADMIN" 'sudo dokku git:report storypointer'
git push dokku HEAD:master
```

Check the port map. On the first deployment Dokku detected `http:3000:3000`, leaving port 80 unavailable for the hostname. Apply the following correction only for that initial map, since `ports:set` replaces existing mappings.

```sh
ssh "$DOKKU_ADMIN" 'sudo dokku ports:report storypointer'
ssh "$DOKKU_ADMIN" 'sudo dokku ports:set storypointer http:80:3000'
```

Check that the Dokku domain matches the intended hostname and DNS routes to the deployment. Confirm HTTP health and revision at the origin using the public Host header. Enable HTTPS and verify the certificate, renewal status and both mappings (`http:80:3000 https:443:3000`).

```sh
ssh "$DOKKU_ADMIN" 'sudo dokku letsencrypt:enable storypointer'
ssh "$DOKKU_ADMIN" 'sudo dokku letsencrypt:report storypointer'
```

If the public hostname routes through CloudFront, check both the Dokku certificate and public HTTPS. If issuance fails, inspect `ssh "$DOKKU_ADMIN" 'sudo dokku domains:report storypointer'` and HTTP challenge routing before retrying. Run the public smoke test.

## Verification environments

Use synthetic data and isolated browser contexts. Record each environment separately.

- **Local browser.** Open `http://127.0.0.1:3000/`. Copy the join link and open it in another local browser context. Check that it targets the local origin. Loopback is local to each device.
- **Physical device on a trusted LAN.** For a separate test run, bind the container port to the laptop’s LAN address and open the host using that address. Open the join link on a phone on the same network. Check mobile joining and voting. Use HTTPS for browser features that require a secure context.
- **Public deployment.** After every deployment and rollback, run the full test at the public HTTPS domain. Open the public join link on a phone, verify WSS upgrades and check the serving revision.

## Quick vote smoke test

Start with a quick vote, which requires no queued issue. Use the [environment instructions](#verification-environments) above.

1. Verify `GET /api/health` returns HTTP 200 and `{"ok":true}`. Load the main page and confirm assets and live connections work.
2. Choose **Create session** with the defaults. Use **Copy join link** and verify `/join?session=…` on the origin under test. Open it in one controller and check the prefilled code is editable. Join a second independent controller by entering the code manually.
3. Select 3 and 8. Inspect messages and screens to verify the host sees only progress and each voter sees only their own pick.
4. Choose **Reveal cards**. Check the countdown, simultaneous display, 5.5 average, 50% agreement and both extremes. Confirm the host can act immediately and refreshing a revealed table does not replay the deal.
5. Re-vote, select a card and reload that controller. Verify the same seat and private vote return. Refresh the host and check facilitator controls return.
6. Finish the re-vote. For a standalone quick vote test, open **View summary**, choose **Close session** and verify prior credentials cannot restore it.

## Smoke test

For every release, run the [quick vote smoke test](#quick-vote-smoke-test) and keep the room open after the re-vote. Then complete these checks.

1. Open **Queue**, add and select an issue, vote, reveal and accept an estimate. Use **View summary** and **Copy summary**. Check the recorded value and absence of voter names and credentials.
2. Choose **Close session**. Confirm the join link and prior credentials no longer restore it.

## Later releases and rollback

Repeat preflight, verify the remote and deploy branch and push the reviewed revision with the same Git command if the target remains `master`. Repeat the public smoke test. Record the revision and outcome, including any outstanding device checks.

If verification fails, check which revision is serving traffic. If the previous release is still healthy, leave it running. For a faulty live release, revert the offending changes in a new commit restoring the last verified behaviour, repeat preflight and deploy with authorization. Never force-push. On a first release with no good predecessor, fix forward. Verify health and the primary flow again and record the failure and recovery.
