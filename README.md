<div align="center">
  <h1>Polity</h1>
  <p>Constitutional government software for small groups.</p>
  <p>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7-3178c6" alt="TypeScript 7" /></a>
    <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-24%20%7C%2026-5fa04e" alt="Node.js 24 or 26" /></a>
    <a href="https://openjdk.org/projects/jdk/21/"><img src="https://img.shields.io/badge/Java-21-007396" alt="Java 21" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2f3437" alt="MIT License" /></a>
    <a href="https://github.com/lutzseverino/polity/actions/workflows/ci.yml"><img src="https://github.com/lutzseverino/polity/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  </p>
</div>

Polity helps groups manage membership, constitutions, offices, motions,
voting and official records. Its backend uses the shared identity,
authorization and billing services from [Cardo](https://github.com/lutzseverino/cardo).

## Installation

To try Polity locally, follow the [workspace setup](docs/development/README.md#setup-and-validation),
then run `VITE_API_MOCKING=true pnpm dev:web` from the repository root.
Open the local address printed by Vite.

## Features

- Manage group membership and invitations.
- Organize constitutional decisions and voting.
- Record certified outcomes through the web application and backend service.

## Usage

Open `/inbox` in the local app and accept a pending invitation. It disappears
from the list. Reload to restore the sample invitations.

## Configuration

See the [web application guide](apps/web/README.md) for the mock and live
service settings and the [deployment guide](deploy/README.md) for self-hosting.

## Workspace

Applications live in `apps/`: the public landing site, web client and dormant
Expo mobile shell. `packages/design` owns design tokens and themes;
`packages/ui` owns the shared React surface and shadcn registry.
`services/polity` owns the backend and OpenAPI contract.

## Documentation

[Documentation](docs/README.md)

## Contributing

[Contribution guidelines](CONTRIBUTING.md)

## License

[MIT License](LICENSE)
