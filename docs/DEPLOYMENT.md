# DEPLOYMENT.md

Deploy the `storypointer` app at [storypointer.apps.danireson.com](https://storypointer.apps.danireson.com/). The first push creates the app on demand and the shared Dokku vhost supplies its hostname. Run local commands from the repository root. Use `ssh-dokku` from the interactive shell where the alias is defined.

## Runtime

Serve the built frontend, health endpoint and WebSocket connections from one web process behind Dokku nginx. Bind to `0.0.0.0` on `PORT`, defaulting to 3000. Use a multi-stage Dockerfile with a non-root production runtime and expose port 3000. Exclude secrets, local references and development output via `.dockerignore`. Record required environment variable names here during scaffolding.

Keep one owner for all in-memory rooms. A restart, replacement or rollback ends those rooms and loses their history. Deploy between sessions. Keep user data, ticket content and credentials out of logs and reports.

Use the public origin for join links, QR codes and secure WebSocket connections. Revalidate HTML, cache fingerprinted assets long-term and prevent caching of session responses. Check WebSocket upgrades through CloudFront and Dokku nginx.

## Preflight for every release

The application and container must be scaffolded before running this procedure. Confirm the branch, reviewed revision and deployment target. Check for unrelated changes that would affect the local build.

```sh
git status --short --branch
git log -1 --oneline
git remote -v
```

Run the project checks in the [README](../README.md). Build and exercise the production image locally.

```sh
docker build -t storypointer:preflight .
docker run --rm -p 127.0.0.1:3000:3000 storypointer:preflight
```

Run the [smoke test](#smoke-test) at `http://127.0.0.1:3000/` using separate browser contexts. Before replacing an existing release, identify the last verified revision, check for active sessions and allow users to copy their summaries. Prepare these checks before seeking any outstanding authorization to push or change Dokku.

## First deployment

Keep GitHub `origin` separate. Add the deployment remote once if absent and verify the push target.

```sh
git remote add dokku dokku@apps-origin.danireson.com:storypointer
git remote get-url --push dokku
```

After preflight and authorization, push the reviewed commit to the shared host's default deploy branch.

```sh
git push dokku HEAD:master
```

After the first successful HTTP deployment, enable HTTPS and verify the certificate and renewal status.

```sh
ssh-dokku 'sudo dokku letsencrypt:enable storypointer'
ssh-dokku 'sudo dokku letsencrypt:report storypointer'
```

The public hostname routes through CloudFront. Check both the Dokku certificate and public HTTPS. If issuance fails, inspect `ssh-dokku 'sudo dokku domains:report storypointer'` and HTTP challenge routing before retrying. Run the public smoke test.

## Smoke test

Use synthetic data. Repeat through the public domain after each deployment and rollback.

1. Verify `GET /api/health` returns HTTP 200 and `{"ok":true}`. Load the main page and confirm assets and live connections work.
2. Create a room. Join from two independent controllers. Check the invite origin and scan the public QR code on a phone.
3. Select 3 and 8. Inspect messages and screens to verify the host sees only progress and each voter sees only their own pick.
4. Reveal. Check the simultaneous display, 5.5 average, 50% agreement and both extremes.
5. Re-vote, select a card and reload that controller. Verify the same seat and private vote return. Refresh the host and check facilitator controls return.
6. Complete the round, then add an issue, vote, reveal and accept an estimate. Copy the summary and check the recorded value.
7. Close the room. Confirm the join link and prior credentials no longer restore it.

## Later releases and rollback

Repeat preflight, verify the remote and deploy branch and push the reviewed revision with the same Git command if the target remains `master`. Repeat the public smoke test. Record the revision and outcome, including any outstanding device checks.

If verification fails, check which revision is serving traffic. If the previous release is still healthy, leave it running. For a faulty live release, revert the offending changes in a new commit restoring the last verified behaviour, repeat preflight and deploy with authorization. Never force-push. On a first release with no good predecessor, fix forward. Verify health and the primary flow again and record the failure and recovery.
