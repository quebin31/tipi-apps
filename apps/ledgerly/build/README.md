# multi-origin.patch

Ledgerly's image (`ghcr.io/vcoderuss/ledgerly`) enforces exactly one
`LEDGERLY_ORIGIN`, which cannot serve both a local and an exposed https
address. This patch relaxes that single point: `LEDGERLY_ORIGIN` accepts a
comma-separated list of origins. Every listed origin is treated as the app's
own — any of its hosts is served, and each cross-origin check compares the
browser's `Origin` header against the origin that matches the request's
`Host`, so the CSRF protection stays per host.

It changes four files (v1.3.0):

- `lib/firefly/config.ts` — origin list parsing, `allOriginsHttps()`,
  `appOriginFor(request)`, and `allowedHost` / `sameOrigin` on top of them.
- `lib/firefly/session.ts` — cookie name and `secure` flag from
  `allOriginsHttps()` instead of `appOrigin()`.
- `app/api/session/connect/route.ts` — `back()` and its redirects use
  `appOriginFor(request)`, so the browser stays on the host it came from.
- `app/api/session/disconnect/route.ts` — same for its redirect.
- `Dockerfile` — the built-in healthcheck sends its request with
  `Host: LEDGERLY_ORIGIN.split(",")[0]` instead of the whole (possibly
  comma-separated) variable. Without this, a multi-origin setup makes every
  health check fail with 403, and Traefik drops the container (its Docker
  provider ignores unhealthy containers), which shows up as a bare 404.

Everything else is upstream. The image is built by
`.github/workflows/ledgerly.yml` from the upstream release tag with this
patch applied, and published as `ghcr.io/quebin31/ledgerly:<version>`.

To apply against an upstream checkout:

```sh
git apply multi-origin.patch
```
