# tipi-apps

A small custom app store for [Runtipi](https://runtipi.io). It packages self-hosted apps that are not (yet) in the official [Runtipi app store](https://github.com/runtipi/runtipi-appstore), starting with third-party web frontends for [Firefly III](https://www.firefly-iii.org/).

The apps are generic: nothing in this repository is tied to a particular server. Everything instance-specific (URLs, tokens, passwords) is asked for in the install form.

## Apps

| App | Description | Image | Port |
|---|---|---|---|
| [Firefly Pico](apps/firefly-pico/metadata/description.md) | Mobile-first companion app for Firefly III with quick entry, templates and an optional AI assistant. | [`cioraneanu/firefly-pico`](https://github.com/cioraneanu/firefly-pico) | 12730 |
| [Money](apps/firefly-money/metadata/description.md) | Fast, phone-first Firefly III frontend with quick add, forecasts and Apple Pay logging. | [`ghcr.io/muffy0906/firefly-money`](https://github.com/Muffy0906/firefly-money) | 12731 |
| [Ledgerly](apps/ledgerly/metadata/description.md) | Accounting-first Firefly III frontend with a redesigned dashboard and guided workflows. | [`ghcr.io/quebin31/ledgerly`](https://github.com/VCodeRuss/ledgerly) (modified build) | 12732 |

All three apps need a running Firefly III instance and a Firefly III Personal Access Token (Firefly III → Options → Profile → OAuth). If Firefly III is installed from a Runtipi store, point the apps at its internal address `http://firefly-iii_<store-slug>-firefly-iii-1:8080`; see each app's description for details. Ledgerly additionally requires https access (it refuses plain `http://` addresses other than localhost), and unlike the others its token is entered in the app itself, not in the install form.

The ports were chosen to not clash with any app in the official Runtipi store.

## Adding this store to Runtipi

Requires Runtipi 4.5.0 or newer.

1. In Runtipi, open **Settings → App Stores** and click **Add App Store**.
2. Enter the URL `https://github.com/quebin31/tipi-apps` and a name of your choice.
3. Save. The apps appear in the App Store, next to the official ones.

To pick up new apps or updates later, use **Update App Stores** on the same settings page.

## Repository structure

```
apps/
  <app-id>/                 # folder name = "id" in config.json
    config.json             # app metadata and install form fields
    docker-compose.yml      # schema v2 compose file with x-runtipi metadata
    data/                   # optional: copied into the app's data folder on install
    build/                  # optional: docker build inputs for modified builds (see below)
    metadata/
      description.md        # shown on the app page
      logo.jpg              # square logo
__tests__/                  # bun test suite validating every app
scripts/update-config.ts    # keeps config.json in sync when Renovate bumps an image
renovate.json               # Renovate config tracking the pinned image tags
```

Ledgerly ships a modified build: `.github/workflows/ledgerly.yml` builds the upstream release tag with `apps/ledgerly/build/multi-origin.patch` applied and publishes it as `ghcr.io/quebin31/ledgerly:<upstream-version>`, from which Renovate picks it up like any other image.

See the Runtipi docs for the file formats: [config.json](https://runtipi.io/docs/reference/config-json), [dynamic compose](https://runtipi.io/docs/reference/dynamic-compose) and [creating your own app store](https://runtipi.io/docs/guides/create-your-own-app-store).

## Development

```sh
bun install
bun test
```

The tests check that every app has the required files, that `config.json` and `docker-compose.yml` follow Runtipi's schemas, that images are pinned to a version (never `latest`) matching `config.json`'s `version`, and that ports are unique. They also run in CI on every pull request.

[Renovate](https://docs.renovatebot.com/) runs nightly (`.github/workflows/renovate.yml`) and opens a pull request when a newer image tag is published; `scripts/update-config.ts` then bumps `version`, `tipi_version` and `updated_at` in the app's `config.json`.

## License

The packaging in this repository is released under the terms in [LICENSE](LICENSE). Each app is distributed under its own upstream license (see its description).
