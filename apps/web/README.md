# Polity Web

Responsive, web-first product client for Polity.

The product theme comes directly from `@polity/design/product.css`, while
shared React primitives come from the public `@polity/ui` surface.

## Development

Run from the repository root:

```bash
pnpm dev:web
pnpm build:web
pnpm check:ts:architecture:web
```

With no `VITE_API_URL` configured, `pnpm dev:web` starts with the in-memory development scenario. To
force that scenario when a live URL is configured:

```bash
VITE_API_MOCKING=true pnpm dev:web
```

For a live service, copy `.env.example` to `.env`, leave `VITE_API_MOCKING=false`, and configure
`VITE_API_URL`. A configured URL selects the live proxy unless `VITE_API_MOCKING=true` forces mocks.

The web app always requests the same-origin `/api/v1` path. In live-service mode, Vite proxies that path
to `VITE_API_URL`. Mock mode starts the browser MSW worker before React and route loaders run. The mock
option is ignored outside development builds.

The invitation development scenario is recreated in memory on every browser reload. Open these token
routes to exercise its completion states after selecting **Sign up**:

- `/polities/invitations/invitation-pending` progresses from requested to awaiting identity and completed.
- `/polities/invitations/invitation-completed` completes immediately.
- `/polities/invitations/invitation-failed` fails once, then progresses normally after **Try again**.
- `/inbox` lists pending invitations; accepting one removes it from subsequent mock list responses.

The development session scenario starts signed in as `member@example.com`. Sign out from `/me`, then use
`member@example.com` and `correct-password` at `/sign-in` to exercise restoration, sign-in, and sign-out.
The scenario keeps access and refresh credentials server-side and exposes only the readable Cardo CSRF
cookie to application code.

Browser mock ownership and extension conventions are recorded in
[API mocking](docs/adr/api-mocking-for-tests.md).

## Polity Extra

Open Explore and select **Open the demo edition**, or visit `/extra` directly.
The default edition combines small groups and larger communities. Use
`/extra?edition=friends` for the smaller sample or
`/extra?group=night-screen&view=government` to inspect a council.

The sample starts signed out even when the application has a session. Choose **Log in**
to try a demo profile or **Sign up** to choose a pen name. All changes live in this tab
until you leave the edition or reload it. There is no live publishing or account creation.
See the [public edition boundary](docs/adr/public-edition.md) for routing and data ownership.

Run the route journeys from the repository root with
`pnpm --dir apps/web exec vitest run src/app/edition`. The feature's tests cover
vote counting, draft recovery, deep links, transitions and display components.

## Structure

- `src/app/` owns providers, router construction, i18n runtime, and the application shell.
- `src/routes/` mirrors the URL tree and owns route params, search state, loaders, and page composition.
- `src/domains/` owns reusable product nouns such as polities, motions, memberships, and inbox items.
- `src/domains/session/` owns the validated current principal, restoration, and session query state.
- `src/features/` owns reusable user actions such as launching an action, voting, or accepting an invitation.
- `src/components/app/` owns owner-neutral product components and app-specific wrappers over `@polity/ui`.
- `packages/ui/` owns the shared public React surface and canonical shadcn source.
- `src/api/` is reserved for generated clients and transport adapters; `src/lib/` owns low-level helpers.
- `src/mocks/` owns development-only HTTP scenarios and the browser MSW installation boundary.

The authoritative ownership and import rules are in
[Source architecture](docs/development/source-architecture.md) and are checked with
`pnpm check:architecture`.

## Domain and feature convention

- Name domains with nouns and features with verb phrases.
- Give every domain and feature a narrow, manually curated `index.ts` with explicit exports; external
  consumers import only that entrypoint, while owner internals import implementation modules directly.
- Duplicate only the subfolders an owner earns: usually `components/`, `lib/`, and eventually `api/`.
- Keep route knowledge in `src/routes/`. A component owns navigation only when navigation is part of its
  explicit contract.
- Prefer composition and slots for reusable visual structures. Keep data loading, URL state, and mutations
  in their owning route or feature boundary.
- Do not create generic `widgets`, `entities`, or `shared` dumping grounds.

## Routing and localization

- TanStack Router's file routes under `src/routes/` mirror the URL tree. `src/routeTree.gen.ts` is generated;
  never edit it manually.
- User-facing source messages stay beside the code that owns them. Lingui catalogs mirror architectural
  owners under `locales/<locale>/` and compile into the app i18n runtime.
- Run `pnpm i18n:sync` after adding or moving source messages. English is the source locale; Spanish and the
  pseudo locale are already wired.
- The accepted rationale and tradeoffs are recorded in
  [Routing and localization](docs/adr/routing-and-localization.md).

## Data access

- `src/api/` owns shared Axios mechanics; domains own reusable read operations and features own user-action
  requests.
- The shared client echoes Cardo's readable CSRF cookie on unsafe requests and normalizes terminal session
  responses, preserving Cardo's stable error code. The root router restores the session before protected
  loaders run; sign-in and invitation-token onboarding remain public.
- Reading the current session never refreshes it. Only restoration refreshes, because Cardo renews the idle
  deadline solely on an explicit refresh.
- Owner-local TanStack query and mutation options are the reusable convention. Semantic hooks stay thin and
  no application query wrapper is introduced.
- Route loaders ensure critical query data before rendering, and components subscribe with the matching
  owner hook.
- Localized server data includes locale in its query key, while the HTTP client applies `Accept-Language`.
- The accepted rationale and migration boundary are recorded in
  [Data access and server state](docs/adr/data-access-and-server-state.md).

## Typography convention

- Use `AppText` for standalone headings, paragraphs, captions, metrics, and definition-list text.
- Choose semantic markup with `as` independently from the visual `variant`; heading levels must follow
  the document outline rather than a desired font size.
- Typography variants own font size, weight, line height, tracking, and text tone.
- Call sites may add layout-only classes such as margin, width, truncation, alignment, or tabular
  numerals.
- Interactive controls and composite components own their internal typography. Do not wrap every
  button, badge, navigation label, alert title, or card title in `AppText`.
- Add a new variant only after a repeated application text role exists; do not add one to reproduce a
  single screen-specific class list.

Product, domain, feature, route, and shell code consume shared UI through
`src/components/app/`. The package public surface is the only canonical primitive
access boundary.

## Shadcn maintenance

Run the pinned canonical workflow from the repository root:

```bash
pnpm --filter @polity/ui ui:add button
pnpm --filter @polity/ui ui:update
```

The workflow refreshes generated-source provenance. Manual canonical edits fail
`pnpm check`.

## Documentation

Durable web app docs live in [docs](docs/README.md).

For shared prerequisites and validation, read the [development guide](../../docs/development/README.md) and [contribution guidelines](../../CONTRIBUTING.md).
