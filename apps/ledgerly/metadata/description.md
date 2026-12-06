# Ledgerly

[Ledgerly](https://github.com/VCodeRuss/ledgerly) is a modern, self-hosted web interface for [Firefly III](https://www.firefly-iii.org/): a redesigned dashboard, responsive navigation and a consistent light and dark interface. It manages your finances through the Firefly III REST API while keeping your existing accounts, transactions and database — Ledgerly has no financial database of its own.

Ledgerly is an unofficial, independent project and is not affiliated with or endorsed by Firefly III. **An existing Firefly III installation is required.** The tested backend is Firefly III 6.7.8 (REST API v1). Back up your Firefly III installation before trying any new frontend, and start with a disposable instance if possible.

## About this modified build

This app ships a build of Ledgerly **v1.3.0** made from the upstream source plus one patch: `LEDGERLY_ORIGIN` accepts a comma-separated list of origins (for example an internal and an external https address), instead of exactly one. Nothing else is changed; the cross-origin checks themselves stay as strict as upstream, just per host. The patch is published in this store's repository at `apps/ledgerly/build/multi-origin.patch`, and the image is built automatically from the upstream release tag (see `.github/workflows/ledgerly.yml`). You can also use the unmodified upstream image with a single origin — the fields below work the same way.

Ledgerly is licensed under [GNU AGPLv3 only](https://github.com/VCodeRuss/ledgerly/blob/main/LICENSE). Third-party material retains its applicable terms.

## Requirements

- A running Firefly III 6.x instance (for example the Firefly III app from a Runtipi store).
- A Firefly III **Personal Access Token**.

## Setup

1. In Firefly III, open **Options → Profile → OAuth** and, under *Personal Access Tokens*, click **Create new token**. Copy the token (it is only shown once).
2. Install Ledgerly and fill in the fields below.
3. Open Ledgerly at the https address you configured and connect it: enter your Firefly III address and the token on Ledgerly's Connect screen. The token is stored inside Ledgerly's encrypted session, not in the Runtipi configuration.

## Choosing the Ledgerly address

Ledgerly refuses requests from any hostname that is not configured up front: a plain `http://` address on your LAN returns "Unrecognized Ledgerly host" (403). Only these work:

- An **exposed domain** (Runtipi → app → Expose app): enter the exact external address, e.g. `https://ledgerly.example.com`.
- Runtipi's **local domain**: `https://ledgerly.<local-domain>` (with the default settings `https://ledgerly.tipi.lan`). Your browser will warn about Runtipi's self-signed certificate the first time.
- Any other `https://` address that reaches this instance, including several at once: separate them with commas in the **Ledgerly URL** field. Each hostname keeps its own login session.

Tip: if you use different subdomains for internal and external access, you can instead make the external name resolve to your server inside your LAN (split DNS in Pi-hole, AdGuard or your router) and configure just the one address.

## Choosing the Firefly III URL

**Firefly III URL** is used only by the Ledgerly server to reach Firefly III's API, so an internal Docker address works and is recommended:

```
http://firefly-iii_<store-slug>-firefly-iii-1:8080
```

where `<store-slug>` is the slug of the store Firefly III was installed from (for example `migrated`, or the slug Runtipi shows for the default store). You can check the exact name with `docker ps`. Using the internal address avoids hairpinning through your public URL and reverse proxy.

If Ledgerly should also link to Firefly III in your browser, set **Firefly III browser URL** to an address your browser can reach (your public Firefly III URL, e.g. `https://firefly.example.com`, or a LAN address). Leave it empty to reuse the internal address.

## Configuration options

| Field | Required | What it does |
|---|---|---|
| Firefly III URL | yes | Address the Ledgerly server uses to reach Firefly III (`FIREFLY_URL`). |
| Ledgerly URL | yes | The https address(es) you open Ledgerly at (`LEDGERLY_ORIGIN`). Requests from any other hostname are rejected. |
| Session secret | generated | 64-character key (`LEDGERLY_SESSION_SECRET`) that encrypts the session holding your Firefly III token. Keep it: if it changes, every device has to connect again. |
| Firefly III browser URL | no | Browser-facing Firefly III address for links (`FIREFLY_PUBLIC_URL`). Empty means the Firefly III URL above. |
| Data Importer URL | no | Browser-facing address of a separately installed [Firefly III Data Importer](https://github.com/firefly-iii/data-importer) (`DATA_IMPORTER_URL`). Empty hides the Settings link. |

## Notes

- Ledgerly connects to your existing installation; it does not install Firefly III, migrate its database or seed data. It stores no data of its own, so there is nothing to back up from this app.
- Ledgerly is tested against Firefly III 6.7.8; other versions are not established as compatible.
- The optional reconciliation **Apply and Undo** writes are disabled. Enabling them upstream requires a manual, one-time provisioning step against empty volumes that does not fit an install form. Reconciliation preview and history work without it.
- Never include your Personal Access Token in any field here; the token is entered once in Ledgerly's Connect screen.
