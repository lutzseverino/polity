import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { demoMotions } from "../../model/motions";
import { Chamber } from "../Chamber";
import { Tally } from "../Tally";

it("shows citizen turnout without implying a council seat for every voter", () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const motion = {
    ...demoMotions(0)[0],
    seats: 48_216,
    electorate: "active_members" as const,
    yes: 19_836,
    no: 15_092,
  };
  const { getByText, container } = render(
    <I18nProvider i18n={i18n}>
      <Tally m={motion} />
    </I18nProvider>,
  );
  expect(getByText("34,928 of 48,216 citizens voted")).toBeVisible();
  expect(getByText("19,836")).toBeVisible();
  expect(getByText("15,092")).toBeVisible();
  expect(getByText("13,288")).toBeVisible();
  expect(container.querySelector(".chamber")).toBeNull();
  expect(container.querySelectorAll(".ballot-strip span")).toHaveLength(3);
});

it("uses the electorate rather than the group size to draw a council", () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const m = {
    ...demoMotions(0)[0],
    population: 48216,
    electorate: "office_holders" as const,
    office: "Council",
    seats: 13,
    yes: 7,
    no: 4,
  };
  const { container, getByText } = render(
    <I18nProvider i18n={i18n}>
      <Tally m={m} />
    </I18nProvider>,
  );
  expect(getByText("11 of 13 councillors voted")).toBeVisible();
  expect(container.querySelectorAll(".chamber circle")).toHaveLength(13);
  expect(container.querySelector(".ballot-strip")).toBeNull();
});

it("renders an empty vote and keeps a small minority proportional", () => {
  const seats = 300_000;
  const { container, rerender } = render(
    <Chamber m={{ seats, yes: 0, no: 0 }} />,
  );
  expect(container.querySelector('[data-vote="uncast"]')).toHaveAttribute(
    "stroke-dasharray",
    "1 1",
  );
  rerender(<Chamber m={{ seats, yes: 2, no: seats - 2 }} />);
  expect(container.querySelector('[data-vote="uncast"]')).toBeNull();
  expect(container.querySelector('[data-vote="aye"]')).toHaveAttribute(
    "stroke-dasharray",
    `${2 / seats} 1`,
  );
  expect(container.querySelector('[data-vote="nay"]')).toHaveAttribute(
    "stroke-dashoffset",
    String(-2 / seats),
  );
});
