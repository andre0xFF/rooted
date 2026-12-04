# 0002: Desktop target via a Tauri shell around the web build

Status: proposed

## Context

Rooted ships a Web target today. The product owner asked whether it can also ship a
desktop app for Linux, macOS and Windows, and at what effort (AXFF-167).

Facts as of 2026-12:

- The repo builds two Lynx bundles (`lynx.config.ts`): `web` (`main.web.bundle`, rendered in a
  browser by `@lynx-js/web-core`) and `lynx` (`main.lynx.bundle`, for native hosts). There is no
  host page or deployable web app yet; the web bundle needs a page that mounts `<lynx-view>`.
- Lynx 3.7 (April 2026) added official macOS and Windows support with its own renderer. Coverage is
  about 97% of CSS properties and 73% of element attributes.
- Lynxtron (an Electron-like desktop framework for Lynx) was announced in September 2026 at version
  0.0.x. It supports macOS (arm64, x64) and Windows x64. Packaging, signing and auto-update are not
  documented yet.
- Linux has no Lynx UI support and no published plan (lynx-family/lynx discussion #852).
- CI runs on `ubuntu-latest` and only calls `just ci` ([ADR 0001](0001-justfile-over-dagger.md)).

## Options

1. **Native Lynx desktop (Lynxtron or a custom Clay host).** Uses the `lynx` bundle, so it is the
   closest to "one codebase". Rejected for now: no Linux, pre-1.0, no documented packaging,
   signing or updates, and it needs macOS and Windows runners for every build.
2. **Electron around the web build.** Mature, same Chromium on every OS, so the web bundle behaves
   the same everywhere. Rejected: installers of 80 to 150 MB and about 150 MB idle memory for an app
   that needs no Node.js in the UI process.
3. **Tauri 2 around the web build.** Uses the OS webview (WebView2, WKWebView, WebKitGTK). Installers
   of about 5 to 15 MB, a signed updater, and all three OSes from one config. Cost: a Rust toolchain,
   and three different webview engines to test.
4. **Installable PWA only.** A manifest and a service worker on the web host page. Chrome and Edge
   install it on all three OSes. Smallest effort, but no app-store or installer, no Safari install
   on macOS before Sonoma, and no OS integration beyond the browser.

## Decision

Proposed: ship desktop as **option 3, a Tauri 2 shell that loads the same web build**, and keep the
web host page installable as a PWA (option 4) because it costs little once the host page exists.
Revisit option 1 when Lynx supports Linux and Lynxtron documents packaging and updates; at that
point the switch replaces only the shell, not the app code.

The shell holds no product logic. Desktop-only capabilities (file system, notifications) go behind
ports in the app so the web and mobile adapters stay possible.

## Consequences

- Desktop needs the web host page first; that page is also needed to deploy the Web target.
- New toolchain: Rust (pinned in `mise.toml`) and, on Linux, WebKitGTK system packages.
- `just build-desktop` builds the Linux bundle in the existing `ci` job. macOS and Windows bundles
  need their own runners; they run in a separate release workflow that also calls only `just`
  recipes, so `ci` stays one job on Linux.
- Release builds need secrets: Apple Developer ID and notarization, a Windows code-signing
  certificate, and a Tauri updater key. Without them, macOS Gatekeeper and Windows SmartScreen warn
  users at install.
- WebKitGTK on Linux lags Chromium and Safari. Lynx web-core features must be smoke-tested on all
  three webviews.
- Effort: **M** (about 1 to 2 weeks for one engineer, plus lead time for signing certificates).
