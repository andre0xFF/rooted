# Contributing to Rooted

Reader: a developer who wants to run Rooted locally and send a change.

## Set up

1. Install [mise](https://mise.jdx.dev).
2. Run `mise install`. This installs the pinned Node and `just` versions from `mise.toml`.
3. Run `just setup`. This installs the dependencies exactly as locked.

## Run the app

Run `npm run dev` to start the development server.

Run `npm run preview` to preview the production build.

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

## Rules

- `main` is always green. A pull request (PR) is required.
- The PR must pass the `ci` check.
- Squash merge only.
- Run `just ci` before you open a PR.

## Make a change

Every change follows the feature lifecycle in [docs/process.md](docs/process.md): brief, spec, design, build, PR review, docs sync.

1. Write or find the brief in the issue.
2. Copy [docs/specs/_template.md](docs/specs/_template.md) to `docs/specs/NNNN-name.md`. List the acceptance criteria and their test ids.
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
