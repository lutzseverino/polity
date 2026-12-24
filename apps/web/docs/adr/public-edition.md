# Public edition

## Status

Accepted. Amends the public path list in [Cardo session boundary](cardo-session-boundary.md)
and defines the public layout exception to [shell context](shell-context-and-page-headings.md)
and [page layout measures](page-layout-measures.md).

## Context

Readers need a shareable edition of a fictional newspaper. Viewing a sample motion must
never require a protected account read. A demo vote must never affect a real group.

## Decision

The root route allows anonymous access to the exact path `/extra`. The application root
retains normal session restoration and sign-in. Explore links to the edition. The route
uses a cached session only to choose the return link. A demo profile has no privileges
outside the edition.

The public frame uses the route's `publicLayout` metadata to give the edition a wide
canvas. The edition owns the masthead, navigation, current heading and reading position
within that canvas. Protected destinations keep their application shell. The route owns
URL encoding, history and the link out to the product. The feature supplies the same
content components across Home, groups and detail views.

The public entry point creates an in-memory sample. Published sample items can be shared.
Local writing uses history state limited to the current edition. The browser warns about
unpublished work when leaving. Reloading or leaving discards all sample activity.

## Consequences

The route can demonstrate voting, replies and drafting without a backend migration.
The sample closes votes at their deadlines, and a tie fails. Reader opinions stay
separate. Demo results and office descriptions convey no real-world authority.
Connecting a live service would require a separate decision about identities, permissions,
persistence and result certification.

## Alternatives considered

Redirecting failed product sign-ins to a sample obscures expired sessions. Reusing the
protected shell would require reads on behalf of anonymous visitors. A second deployed
app would duplicate the router, locale setup and shared control library.
