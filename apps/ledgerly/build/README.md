# Patches

The image (`ghcr.io/quebin31/ledgerly:<upstream-version>-r2`) is built by
`.github/workflows/ledgerly.yml` from the upstream release tag with every
`*.patch` file in this directory applied in alphabetical order, then the
patched tree must pass Ledgerly's own test suite (`npm test`) before the
image is published. The `-r2` suffix in `IMAGE_REVISION` (workflow env) is
bumped when a patch changes, so existing installations pull the new image.
Renovate tracks the suffixed tags only (`renovate.json` pins a regex
versioning for this image), so plain upstream tags never match.

To apply against an upstream checkout, in order:

```sh
git apply cash-counterparty.patch
git apply multi-origin.patch
```

# cash-counterparty.patch

Upstream Ledgerly (the touched editor and account code is identical in
v1.3.0 and v1.4.0) requires the editor's other account: a withdrawal
must name a payee, a deposit must name a payer. Firefly III itself treats an
empty payee or payer as its cash account ("(cash)") when the field is not
sent, which is how its own editor behaves, and it never lists the cash
account in its overviews or pickers. This patch restores both:

- `lib/firefly/transaction-editor-model.ts` — the schema no longer requires
  the payee/payer. `splitBody()` sends the cash account's id when it is known
  (so updates can also switch to it), otherwise the empty name field that
  Firefly III resolves to the cash account on create and update. The cash
  account lookup prefers Firefly III's canonical `Cash account` name when
  several cash accounts exist. `formFromGroup()`
  reads an existing cash peer as an empty field, and `updateBody()` compares
  peers by resolved ids and names so an untouched cash peer is not rewritten.
  `cloneForm()` clones cash transactions, `accountChoices()` keeps the cash
  account available even when inactive, and `previewGroup()` shows the cash
  account's name for an empty field.
- `lib/firefly/transaction-editor-api.ts` — clone validation skips the
  expense/revenue account check for cash peers.
- `lib/firefly/accounts-model.ts` — `groupAccounts()` no longer lists the
  cash account under Assets, the way Firefly III's overviews leave it out.
- `components/features/recurring/recurrences-view.tsx` — the recurrence
  source and destination pickers no longer offer the cash account.
- `lib/firefly/liability-movement.ts` — the cash account no longer counts
  as an eligible asset account for liability payments.
- `components/features/transactions/transaction-editor-dialog.tsx` — the
  payee/payer picker shows "(cash)" as its empty choice, and the cash account
  is no longer offered as an asset account in the "Paid from" / "Receiving
  account" / transfer pickers (it cannot be a withdrawal source or a transfer
  endpoint).
- `tests/transaction-editor.test.ts` — covers creating, editing, cloning and
  previewing cash withdrawals and deposits, and the canonical cash account
  preference when several cash accounts exist.
- `tests/accounts.test.ts` — covers that `groupAccounts()` drops the cash
  account.

# multi-origin.patch

Ledgerly's own image enforces exactly one `LEDGERLY_ORIGIN`, which cannot
serve both a local and an exposed https address. This patch relaxes that
single point: `LEDGERLY_ORIGIN` accepts a comma-separated list of origins.
Every listed origin is treated as the app's own — any of its hosts is served,
and each cross-origin check compares the browser's `Origin` header against
the origin that matches the request's `Host`, so the CSRF protection stays
per host.

It changes (v1.3.0):

- `lib/firefly/config.ts` — origin list parsing, `allOriginsHttps()`,
  `appOriginFor(request)`, and `allowedHost` / `sameOrigin` on top of them.
- `lib/firefly/session.ts` — cookie name and `secure` flag from
  `allOriginsHttps()` instead of `appOrigin()`.
- `app/api/session/connect/route.ts` — `back()` and its redirects use
  `appOriginFor(request)`, so the browser stays on the host it came from.
- `app/api/session/disconnect/route.ts` — same for its redirect.
- `tests/api-layer.test.ts` — `appOrigin()` is gone, so the origin test uses
  `appOriginFor()` with explicit `Host` headers and gains a multi-origin case.
- `Dockerfile` — the built-in healthcheck sends its request with
  `Host: LEDGERLY_ORIGIN.split(",")[0]` instead of the whole (possibly
  comma-separated) variable. Without this, a multi-origin setup makes every
  health check fail with 403, and Traefik drops the container (its Docker
  provider ignores unhealthy containers), which shows up as a bare 404.

Everything else is upstream.
