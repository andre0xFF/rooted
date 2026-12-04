# Contributing

**Reader:** a developer or tester who has a checkout of the repository and wants to change or test the app.

Every change follows the lifecycle in [process](process.md). Open a PR. The `ci` check must pass before merge.

## How to test the app

The app is one Lynx codebase. The build makes two bundles: a `web` bundle and a `lynx` bundle. See [architecture](architecture.md) for details.

### Before you start

1. Run `mise install`. This installs the pinned Node and `just`.
2. Run `just setup`. This installs the locked dependencies.

### Automated tests (all platforms)

The automated tests run in a simulated browser (jsdom). They do not run on a device. They cover the code that all platforms share.

| Command           | What it does                                                    |
| ----------------- | --------------------------------------------------------------- |
| `just test`       | Runs the unit tests with Rstest.                                |
| `just lint`       | Runs ESLint and the Prettier check.                             |
| `just typecheck`  | Runs the TypeScript check.                                      |
| `just build-web`  | Builds the `web` and `lynx` bundles into `dist/`.               |
| `just docs-check` | Checks doc links and spec test ids.                             |
| `just ci`         | Runs all of the above. The `ci` check on a PR runs this recipe. |

Run `just ci` before you open a PR.

### Web and desktop

Status: supported.

1. Run `npm run dev`. This starts the dev server on port 3000. The server prints the host address.
2. Open `http://<host>:3000/__web_preview?casename=main.web.bundle` in a desktop browser. The `web` environment is the bundle that the browser renders with Lynx web-core.
3. The raw bundles are at `http://<host>:3000/main.web.bundle` and `http://<host>:3000/main.lynx.bundle`. The URL `/` returns "not found".

`npm run preview` serves only the production bundles: `/main.web.bundle` and `/main.lynx.bundle`. It has no browser page. Do not use it to test the app in a browser.

The repository has no desktop shell. Test desktop in a desktop browser.

### Android

Status: partly supported. A native build is not set up.

- `just build-android` is a stub. It fails on purpose. See [Mobile builds](architecture.md#mobile-builds).
- The repository has no Lynx host app and no Android SDK setup.
- `just build-web` builds the `lynx` bundle. The file is `dist/main.lynx.bundle`.
- The dev server config (`lynx.config.ts`) adds a QR code. The QR code opens the bundle in Lynx Explorer, a Lynx test app. Run `npm run dev` to get the QR code.
- The QR code shows only in an interactive terminal. Otherwise, use `http://<host>:3000/main.lynx.bundle?fullscreen=true`. The device must be on the same network as the development machine.

Open question: the repository does not document how to install Lynx Explorer on an Android device or emulator. Nobody verified the Lynx Explorer flow for this project.

### iOS

Status: partly supported. A native build is not set up.

- `just build-ios` is a stub. It fails on purpose. See [Mobile builds](architecture.md#mobile-builds).
- The repository has no Lynx host app. A native iOS build needs macOS and Xcode.
- The same `lynx` bundle and QR code as Android apply. They open the bundle in Lynx Explorer.

Open question: the repository does not document how to install Lynx Explorer on an iOS device or simulator. Nobody verified the Lynx Explorer flow for this project.

### Reference

The Lynx quick start is the upstream reference for Lynx Explorer: <https://lynxjs.org/guide/start/quick-start>. Nobody verified it for this project.

### Debug a running page

The `agent-lynx` dev dependency debugs a running Lynx page. It can inspect the UI, read logs and interact with elements. See [AGENTS.md](../AGENTS.md) for the reference.

### Open questions

- Which steps install and use Lynx Explorer on Android and iOS?
- When will the host app and the `build-android` and `build-ios` recipes exist? Update this page when they do.
