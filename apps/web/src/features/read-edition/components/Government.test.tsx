import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { useOfficeElectionCandidacies } from "../hooks/useOfficeElectionCandidacies";
import { societyInstitutions } from "../model/demoInstitutions";
import { assemblyRoll } from "../model/government";
import { Government, type RegisterNavigation } from "./Government";

function Register() {
  const [councils, setCouncils] = useState<RegisterNavigation["councils"]>({});
  const officeElectionCandidacies = useOfficeElectionCandidacies();
  const [council] = societyInstitutions;
  if (council.kind !== "council" || !council.election)
    throw new Error("Missing sample council election");
  const charter = {
    purpose: "",
    articles: [],
    institutions: [
      {
        ...council,
        election: {
          ...council.election,
          candidaciesOpen: false,
          candidaciesCloseOn: "2028-04-04",
          voteOn: "2028-04-11",
          nextStep: {
            officer: { role: "Returning officer", holder: "Val" },
            duty: "checks the list",
          },
        },
      },
    ],
  };
  return (
    <Government
      group="Film club"
      groupId="club"
      viewer="Nia"
      member
      pendingMembership={false}
      charter={charter}
      roll={assemblyRoll([])}
      stories={[]}
      nav={{
        canLink: () => true,
        openPage: vi.fn(),
        href: () => "/",
        mapTarget: "screening-council",
      }}
      councils={councils}
      rememberCouncil={(key, place) => setCouncils({ [key]: place })}
      officeElectionCandidacies={officeElectionCandidacies}
    />
  );
}

function renderRegister() {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  return render(
    <I18nProvider i18n={i18n}>
      <Register />
    </I18nProvider>,
  );
}

it("keeps the published election visible after nominations close and disables filing", () => {
  const { container, queryByRole } = renderRegister();
  expect(container).toHaveTextContent("Nominations closed on April 4, 2028");
  expect(container).toHaveTextContent("Any citizen can stand and vote.");
  expect(container).toHaveTextContent(
    "Returning officer Val checks the list before the vote on April 11, 2028.",
  );
  expect(queryByRole("button", { name: "Stand for council" })).toBeNull();
});

it("reveals the office on keyboard activation and preserves arrow navigation", async () => {
  const user = userEvent.setup();
  const { container, getByRole } = renderRegister();
  const first = getByRole("button", { name: /Bea.*Chair/ });
  first.focus();
  await user.keyboard("{Enter}");
  expect(first).toHaveFocus();
  expect(getByRole("heading", { name: /Bea.*Chair/ })).toBeVisible();
  const reveal = vi.fn();
  container.querySelector<HTMLElement>(".seat-file")!.scrollIntoView = reveal;
  await user.keyboard("{ArrowRight}");
  expect(reveal).toHaveBeenCalledWith({ block: "nearest" });
  expect(getByRole("button", { name: /Finn.*Treasurer/ })).toHaveFocus();
  expect(getByRole("heading", { name: /Finn.*Treasurer/ })).toBeVisible();
  reveal.mockClear();
  await user.keyboard("{Enter}");
  expect(reveal).toHaveBeenCalledWith({ block: "nearest" });
});
