# Money

[Money](https://github.com/Muffy0906/firefly-money) is a fast, phone-first web frontend for [Firefly III](https://www.firefly-iii.org/). Add a transaction in one line, see what is safe to spend until payday, explore forecasts and monthly recaps, and optionally log every Apple Pay tap automatically from an iPhone shortcut. It runs beside your existing Firefly III and does not change or replace it.

Money is a small static web app served by a single nginx container. nginx serves the app and proxies `/api/*` to Firefly III, adding your Firefly III access token on the server side, so the token never reaches the browser. The browser signs in with a separate dashboard password.

**Try the live demo (made-up data):** <https://muffy0906.github.io/firefly-money/>

## Requirements

- A running Firefly III 6.x instance (for example the Firefly III app from the Runtipi store).
- A Firefly III **Personal Access Token**.

## Setup

1. In Firefly III, open **Options → Profile → OAuth** and, under *Personal Access Tokens*, click **Create new token** (newer Firefly III versions call this page *Profile → Remote access and tokens*). Copy the token (it is only shown once).
2. Install Money and fill in the three fields below.
3. Open Money and sign in with your dashboard password.

## Choosing the Firefly III URL

When Firefly III is installed from a Runtipi app store, its container is reachable from other apps on the Runtipi network as:

```
http://firefly-iii_<store-slug>-firefly-iii-1:8080
```

where `<store-slug>` is the slug of the store Firefly III was installed from (for example `migrated`, or the slug Runtipi shows for the default store). You can check the exact name with `docker ps`. Using this internal address for the API proxy avoids hairpinning through your public URL and reverse proxy.

**Caveat:** Money also uses `FIREFLY_URL` for the sidebar's **"Open Firefly III"** link. With an internal Docker address the API proxy works fine, but that link will not open from a browser. If you want the link to work, use an address your browser can also reach — your public Firefly III URL (e.g. `https://firefly.example.com`) or a LAN address (e.g. `http://192.168.1.20:<port>`). Do not add a trailing slash.

## Configuration options

| Field | Required | What it does |
|---|---|---|
| Firefly III URL | yes | Where nginx reaches Firefly III (`FIREFLY_URL`). Also used for the "Open Firefly III" sidebar link. |
| Firefly III Personal Access Token | yes | Added by nginx to every proxied API call (`FIREFLY_TOKEN`). It stays inside the container. Anyone who knows the dashboard password can do everything this token can (read, edit, delete). |
| Dashboard password | yes | The password for Money's sign-in screen (`DASH_PASSWORD`), at least 12 characters. Changing it — or the token — signs every device out and replaces the Apple Pay key. |

## Notes

- Money has a single shared password and no user accounts. Prefer keeping it on your LAN or VPN, or put an extra sign-in in front of it if you expose it to the internet. Always use HTTPS when exposed.
- Sign-in attempts and API calls are rate-limited per client address. Behind Runtipi's reverse proxy all visitors share the proxy's address, so someone guessing passwords can briefly lock you out of signing in too (already signed-in devices keep working).
- Money stores only a tiny file with your most-used pages in the app's `data` folder; no Firefly III data is kept by Money.
- Payee logos, map tiles, place lookups, weather and exchange rates are fetched by the Money server from public services (DuckDuckGo icons, OpenStreetMap, etc.) so your browser never contacts them directly.

## Links

- Source: <https://github.com/Muffy0906/firefly-money>
- Docker image: <https://github.com/Muffy0906/firefly-money/pkgs/container/firefly-money>
- Apple Pay auto-logging: <https://github.com/Muffy0906/firefly-money/blob/main/docs/apple-pay.md>

## License

Money is released under the [MIT License](https://github.com/Muffy0906/firefly-money/blob/main/LICENSE). This store only packages the upstream image and is not affiliated with the Money or Firefly III projects.
