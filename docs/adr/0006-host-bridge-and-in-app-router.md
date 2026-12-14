# 0006: Host bridge ports and an in-app router

Status: accepted

## Context

The same Lynx code runs in a browser (web bundle in `<lynx-view>`, code in a
worker without `window`) and in a native host app. Web addresses must work
(WS-09, WS-48), back must behave (WS-08, WS-46), the layout depends on the
window width (WS-47), and native must keep the session token safely (WS-07).
The native host app does not exist yet.

## Options

- **Routing:** React Router in memory mode with custom history glue, or a
  small router of our own over a `Navigation` port.
- **Platform access:** check the platform inside screens, or put each platform
  need behind a port with one adapter per host.

## Decision

- Three host ports: `Navigation`, `SecureStore`, `Viewport`. The web host page
  (`web/`) implements them with the History API, `nativeModulesMap` and
  `updateGlobalProps`. The native host app implements them with its stack,
  Keychain/Keystore and rotation events. Tests use in-memory fakes.
- A route table in `shared/routes.ts` and a ~150-line router in `src/router/`
  with a session guard.
- The server serves the web host page for every app path, so deep links load.

## Consequences

- Screens do not know which host they run in.
- We own a little router code, but no dependency whose Lynx support is
  unproven.
- Until the native host app exists, Lynx Explorer runs with fallbacks: no
  secure storage (sign in after each launch) and no deep links.
