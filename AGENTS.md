# LLM Guidance

## Overview

Fills in saved logins for HTTP Basic Auth WebExtension for Chrome and Firefox, Manifest V3. TypeScript + Vue 3 (`<script setup>`, scoped
styles), built with [WXT](https://wxt.dev), linted with Oxlint, formatted with Oxfmt, tested with Vitest.

## Commands (npm + Node 22)

- `npm run dev` / `dev:firefox`: dev build that opens a browser (`NO_OPEN=1` skips the launch)
- `npm run build` / `build:firefox`: production builds → `.output/{chrome,firefox}`
- `npm run check`: types, Oxlint, Oxfmt check, tests and `web-ext lint`; run it after every change
- `npm run format`: format with Oxfmt
- `npm run release -- <version>`: release, see README

## Internationalization

All user-facing strings live in `public/_locales/{en,de}/messages.json` and are read with `t()` from
`lib/i18n.ts`, never hardcoded. Add every key to both locales. German uses the informal "Du".
