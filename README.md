# Basic Auth Filler

Fills in saved logins for HTTP Basic Auth

> [!WARNING]
> I wrote this extension for myself. Use it at your own risk.

Click the toolbar button on a protected site to open the login list. If the site has no login yet, its address is already filled in; otherwise its saved login opens for editing. Each login belongs to one exact origin (scheme, host and port), and the extension asks for access to that host when you add it. It answers the login prompt for page loads and for requests the site makes itself; requests from other sites still get the browser's prompt. If the server rejects a saved login, the browser's prompt appears.

Logins stay unencrypted in the browser's local extension storage and are not synced.

## Development

```bash
npm install
npm run dev
```

`npm run dev:firefox` starts Firefox instead. `npm run check` runs type checks, Oxlint, the formatting check, the tests and `web-ext lint`.

## Release

Write the changes under `## Unreleased` in `CHANGES.md`, then run `npm run release -- <version>`. `npm run release -- --dry-run <version>` builds the packages into `output/` without committing anything.

The release builds a CRX and an XPI, updates `updates.xml` and `updates.json` and publishes both files as a GitHub release. Chrome signs the CRX with `public.pem`. Keep that file, because the extension ID comes from it.
