# DEPLOYMENT.md

Storypointer is planned for the shared Dokku host at `https://storypointer.apps.danireson.com/`. The first push creates the `storypointer` app on demand, and the shared vhost configuration supplies its hostname. Run commands from the repository root. The Dockerfile and Git deployment remote do not exist yet; complete the runtime setup before the first deployment.

## Runtime and local preflight

Choose the runtime after `PRODUCT.md` defines the application. Follow the matching pattern from the other local Dokku projects:

- For a static site, build in a Docker stage and serve the output with nginx listening on port 3000. Use an nginx fallback to `index.html` only if the site uses client-side routes. Keep HTML revalidating and give long cache lifetimes only to fingerprinted assets. See `danbnb` and `strands` for examples.
- For a server application, build in a Docker stage and run only production dependencies in the final image. Bind to `0.0.0.0` and read Dokku's `PORT`, defaulting to 3000. Use a non-root runtime user where the app permits it. See `socialquiz`, `onetime` and `localkanban` for examples.

Add a root `Dockerfile` and `.dockerignore` for the chosen stack. Keep secrets and local references out of the image. Before each release, run the project's documented checks, build the image locally and verify its primary user flow through a loopback port. Once the Dockerfile exists, the container smoke check can start with:

```sh
docker build -t storypointer:preflight .
docker run --rm -p 127.0.0.1:3000:3000 storypointer:preflight
```

Open `http://127.0.0.1:3000/` in another terminal or browser. Add route, persistence and recovery checks as the product takes shape. Record any required environment variables and data migrations here before deploying them.

## First deployment

Prepare the release first: confirm the intended commit and a clean working tree with `git status --short --branch` and `git log -1 --oneline`; run the local preflight; check that the public hostname reaches the shared routing layer. Use `ssh-dokku` for read-only confirmation of the existing apps and plugin state:

```sh
ssh-dokku 'sudo dokku apps:list'
ssh-dokku 'sudo dokku letsencrypt:help'
```

The local projects use `origin` for GitHub and a separate `dokku` remote for deployment. This repository has neither remote yet. Add the deployment remote when the first release is ready:

```sh
git remote add dokku dokku@apps-origin.danireson.com:storypointer
git remote -v
```

Keep any GitHub `origin` separate. This repository currently uses `master`; confirm the current branch before pushing. After the local checks pass, deploy the reviewed commit. The push creates the Dokku app and assigns its default vhost:

```sh
git push dokku HEAD:master
ssh-dokku 'sudo dokku apps:list'
ssh-dokku 'sudo dokku domains:report storypointer'
```

After the first successful HTTP deployment, enable the certificate with the installed Let’s Encrypt plugin and confirm that it is active and set to renew:

```sh
ssh-dokku 'sudo dokku letsencrypt:enable storypointer'
ssh-dokku 'sudo dokku letsencrypt:report storypointer'
```

The shared `*.apps.danireson.com` DNS currently resolves through CloudFront. Verify both the public HTTPS address and the Dokku certificate status; success at one layer does not establish the other. If certificate issuance fails, check the app domain, public routing and HTTP reachability before retrying.

## Later releases and rollback

Before a release, record the commit to deploy and the last known good release. Confirm the `dokku` remote, run the local checks and account for active users or in-memory state that a restart may interrupt. Do not assume a healthy container preserves live sessions. Deploy only the reviewed commit, then verify the public site before considering the release complete.

Check HTTPS, the main route and the primary user flow at `https://storypointer.apps.danireson.com/`. Verify any API, realtime connection, asset loading, data migration or reconnect path the product actually uses. A successful Git push or HTTP response alone is insufficient. Check Dokku logs if the public flow fails; keep credentials and user data out of reports.

For a code-only failure, revert the offending commit on the deployment branch, run the checks and deploy the resulting commit. Do not force-push or rewrite the deployment branch. If a release changes persistent data or external state, document and rehearse its rollback before deploying it. Account for lost in-memory state before switching versions. Recheck the public route and primary flow after rollback, and record the failure and recovery.
