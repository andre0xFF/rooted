# Contributing to Rooted

Reader: a developer who wants to run Rooted locally and send a change.

## Set up

1. Install [mise](https://mise.jdx.dev).
2. Run `mise install`. This installs the pinned Node and `just` versions from `mise.toml`.
3. Run `just setup`. This installs the dependencies exactly as locked.

## Run the app

Run `npm run dev` to start the development server. See [Test the app on each platform](#test-the-app-on-each-platform) for the URLs.

`npm run preview` serves only the production bundles. It has no browser page.

## Commands

All tasks run through `just`. Run `just` to list them.

| Command           | What it does                                                 |
| ----------------- | ------------------------------------------------------------ |
| `just lint`       | Runs ESLint and checks formatting with Prettier.             |
| `just typecheck`  | Runs the TypeScript compiler.                                |
| `just test`       | Runs the tests with Rstest.                                  |
| `just build-web`  | Builds the `web` and `lynx` bundles.                         |
| `just docs-check` | Checks internal doc links and that each spec test id exists. |
| `just ci`         | Runs all of the above. This is what the `ci` check runs.     |

`just build-android` and `just build-ios` are stubs. They fail on purpose.

Run `npm run format` to fix formatting.

## Test the app on each platform

The app is one Lynx codebase. The build makes two bundles: a `web` bundle and a `lynx` bundle. See [architecture](docs/architecture.md) for details.

Set up first (see "Set up"). The commands table above lists the automated checks. They run in a simulated browser (jsdom), not on a device. They cover the code that all platforms share.

### Web and desktop

Status: supported.

1. Run `npm run dev`. This starts the dev server on port 3000. The server prints the host address.
2. Open `http://<host>:3000/__web_preview?casename=main.web.bundle` in a desktop browser. The `web` environment is the bundle that the browser renders with Lynx web-core.
3. The raw bundles are at `http://<host>:3000/main.web.bundle` and `http://<host>:3000/main.lynx.bundle`. The URL `/` returns "not found".

`npm run preview` serves only the production bundles: `/main.web.bundle` and `/main.lynx.bundle`. It has no browser page. Do not use it to test the app in a browser.

The repository has no desktop shell. Test desktop in a desktop browser.

### Android

Status: partly supported. A native build is not set up.

- `just build-android` is a stub. It fails on purpose. See [Mobile builds](docs/architecture.md#mobile-builds).
- The repository has no Lynx host app and no Android SDK setup.
- `just build-web` builds the `lynx` bundle. The file is `dist/main.lynx.bundle`.
- The dev server config (`lynx.config.ts`) adds a QR code. The QR code opens the bundle in Lynx Explorer, a Lynx test app. Run `npm run dev` to get the QR code.
- The QR code shows only in an interactive terminal. Otherwise, use `http://<host>:3000/main.lynx.bundle?fullscreen=true`. The device must be on the same network as the development machine.

Open question: the repository does not document how to install Lynx Explorer on an Android device or emulator. Nobody verified the Lynx Explorer flow for this project.

### iOS

Status: partly supported. A native build is not set up.

- `just build-ios` is a stub. It fails on purpose. See [Mobile builds](docs/architecture.md#mobile-builds).
- The repository has no Lynx host app. A native iOS build needs macOS and Xcode.
- The same `lynx` bundle and QR code as Android apply. They open the bundle in Lynx Explorer.

Open question: the repository does not document how to install Lynx Explorer on an iOS device or simulator. Nobody verified the Lynx Explorer flow for this project.

### Reference

The Lynx quick start is the upstream reference for Lynx Explorer: <https://lynxjs.org/guide/start/quick-start>. Nobody verified it for this project.

### Debug a running page

The `agent-lynx` dev dependency debugs a running Lynx page. It can inspect the UI, read logs and interact with elements. See [AGENTS.md](AGENTS.md) for the reference.

### Open questions

- Which steps install and use Lynx Explorer on Android and iOS?
- When will the host app and the `build-android` and `build-ios` recipes exist? Update this page when they do.

## Rules

- `main` is always green. A pull request (PR) is required.
- The PR must pass the `ci` check.
- Squash merge only.
- Run `just ci` before you open a PR.

## Make a change

Every change follows the feature lifecycle in [docs/process.md](docs/process.md): spec, design (UI features only), build, PR review, docs sync.

1. Copy [docs/specs/_template.md](docs/specs/_template.md) to `docs/specs/NNNN-name.md`. Fill in why, the acceptance criteria and their test ids.
2. For a UI-heavy feature, add `docs/design/NNNN-name.md`.
3. For a significant design choice, add an ADR in `docs/adr/`. Add it to [docs/decisions.md](docs/decisions.md).
4. Write the code on a branch. Start each test name with its spec test id, for example `APP-001`.
5. Update [docs/architecture.md](docs/architecture.md) and the spec status in the same PR.
6. Open a PR with the template. Link the spec. List the acceptance criteria covered. State if you updated the docs.

A change in behavior needs a matching spec update in the same PR. `just docs-check` checks this.

## Where things are

- `src/`: app code. `src/index.tsx` is the entry point.
- `src/__tests__/`: tests.
- `docs/`: documentation. See [docs/README.md](docs/README.md) and [docs/architecture.md](docs/architecture.md).
- `.github/workflows/ci.yml`: one job that runs `just ci`.
