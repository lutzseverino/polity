import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { demoCharters } from "../model/demoCharters";
import { societyInstitutions } from "../model/demoInstitutions";
import { findBranch, type Institution } from "../model/institutions";
import { PowerMap } from "./PowerMap";
import type { LinkNavigation } from "./EditionLink";

function renderMap(
  bodies: readonly Institution[],
  voters?: number,
  viewer?: string,
) {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const nav: LinkNavigation = {
    canLink: () => true,
    openPage: vi.fn(),
    href: (_page, _id, target) => "/group?branch=" + target?.mapTarget,
  };
  return {
    nav,
    ...render(
      <I18nProvider i18n={i18n}>
        <PowerMap
          groupId="society"
          nav={nav}
          bodies={bodies}
          voters={voters}
          viewer={viewer}
          citizens
          charter
        />
      </I18nProvider>,
    ),
  };
}

const [council] = societyInstitutions;
const duties = demoCharters["flat-6"].institutions ?? [];

it("opens the whole branch by keyboard and never invents a citizen vote", async () => {
  const { nav, getByRole, queryByRole } = renderMap([council]);
  expect(queryByRole("link", { name: /Citizens/ })).toBeNull();
  const link = getByRole("link", { name: /Screening council/ });
  expect(link).toHaveAttribute("href", "/group?branch=screening-council");
  expect(link).toHaveTextContent("13 councillors");
  expect(link.querySelector("svg")).toBeTruthy();
  const user = userEvent.setup();
  await user.tab();
  expect(link).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(nav.openPage).toHaveBeenCalledWith(
    "group",
    "society",
    expect.objectContaining({ origin: link, mapTarget: "screening-council" }),
  );
});
it("keeps the electoral roll, charter and branches separate from their contents", () => {
  const { getByRole, getAllByRole, queryByText } = renderMap(
    societyInstitutions,
    48216,
  );
  expect(getAllByRole("link")).toHaveLength(5);
  expect(
    getByRole("link", { name: /Citizens.*48,216 eligible voters/ }),
  ).toHaveAttribute("href", "/group?branch=assembly");
  expect(getByRole("link", { name: /Group charter/ })).toHaveAttribute(
    "href",
    "/group?branch=charter",
  );
  expect(getByRole("link", { name: /Review bench/ })).toHaveTextContent(
    /3 reviewers/,
  );
  expect(queryByText("Zoe")).toBeNull();
  expect(queryByText(/Motion №/)).toBeNull();
});
it("publishes the council election and identifies the next step on the map", () => {
  const { getByRole } = renderMap(societyInstitutions, 48216);
  const link = getByRole("link", { name: /^Screening council/ });
  expect(link).toHaveTextContent(/Nominations open until March 15, \d{4}/);
  expect(link).toHaveTextContent("Any citizen can stand and vote.");
  expect(link).toHaveTextContent("This demo covers nominations only.");
  expect(link).toHaveTextContent(
    /Returning officer Omar hosts a Q&A before the vote on March 22, \d{4}/,
  );
  expect(getByRole("link", { name: /^Citizens/ })).toHaveTextContent(
    "elect each branch directly",
  );
  expect(getByRole("link", { name: /^Review bench/ })).toHaveTextContent(
    "Elected yearly",
  );
});
it("makes the same branch addressable by name or by an existing office link", () => {
  const bodies = [...societyInstitutions].reverse();
  expect(findBranch(bodies, "screening-council")).toBe(council);
  expect(findBranch(bodies, undefined, "treasurer")).toBe(council);
  expect(findBranch(bodies, "missing")).toBeUndefined();
});
it("distinguishes a council from an unelected body and service duties", () => {
  const { getByRole, queryByText } = renderMap(
    [council, { ...societyInstitutions[1], elected: undefined }, ...duties],
    30,
  );
  expect(getByRole("link", { name: /Housekeeping/ })).toHaveTextContent("Kit");
  expect(queryByText(/elect each branch/)).toBeNull();
});
it.each([
  ["Finn", 2],
  ["Tao", 13],
] as const)(
  "identifies %s's seat without suggesting how they voted",
  (holder, seat) => {
    const { getByRole } = renderMap(societyInstitutions, 48216, holder);
    const link = getByRole("link", { name: /Screening council/ });
    expect(link).toHaveTextContent(`Your seat · ${seat}`);
    expect(link.querySelector("[data-vote]")).toBeNull();
  },
);
it("labels a personal duty without calling it a council seat", () => {
  const { getByRole } = renderMap(duties, 5, "Kit");
  const link = getByRole("link", { name: /Kit/ });
  expect(link).toHaveTextContent("You");
  expect(link).not.toHaveTextContent("Seat");
});
