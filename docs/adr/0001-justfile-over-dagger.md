# 0001: justfile + GitHub Actions over Dagger

Status: accepted

## Context

We need one definition of "green" that runs identically locally and in CI.
Lynx mobile builds need host toolchains (Android SDK, Xcode).

## Decision

Tasks live in a `justfile`. GitHub Actions only installs tooling and calls `just ci`.

## Consequences

- Dagger's container model adds overhead and does not help with native mobile toolchains.
- CI and local runs share recipes; the workflow stays trivial.
- Contributors need `just` and the pinned toolchain (`mise install`).
