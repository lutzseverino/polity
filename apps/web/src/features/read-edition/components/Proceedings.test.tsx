import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { blank, type Story } from "../model/ballot";
import { demoMotions } from "../model/motions";
import { Proceeding } from "./Proceedings";

function show(story: Story, viewer = "", canLink = true) {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const take = vi.fn();
  const onVote = vi.fn();
  const saveMotion = vi.fn();
  const openPage = vi.fn();
  const result = render(
    <I18nProvider i18n={i18n}>
      <ul>
        <Proceeding
          story={story}
          viewer={viewer}
          onVote={onVote}
          nav={{
            show: vi.fn(),
            href: (page, id) => `/${page}/${id}`,
            canLink: () => canLink,
            openPage,
          }}
          community={{ me: blank(), take, saveMotion }}
        />
      </ul>
    </I18nProvider>,
  );
  return { ...result, take, onVote, saveMotion, openPage };
}

const pending = { ...demoMotions(0)[0], electors: ["Jo"] };
const recorded: Story = { ...pending, closes: "", status: "Passed", yes: 9 };

it.each([
  ["story", pending, "For"],
  ["decision", recorded, "Right call"],
] as const)(
  "keeps a reader's response separate from the tally on /%s",
  async (page, story, choice) => {
    const { getByRole, queryByRole, take, onVote } = show(story);
    const title = getByRole("link", { name: story.title });
    expect(title).toHaveAttribute("href", `/${page}/${story.id}`);
    const answer = getByRole("button", { name: choice });
    expect(queryByRole("button", { name: "Cast your vote" })).toBeNull();
    await userEvent.setup().click(answer);
    expect(take).toHaveBeenCalledWith(story, "Aye");
    expect(onVote).not.toHaveBeenCalled();
  },
);

it("shows the recorded outcome without offering late ballots to eligible voters", () => {
  const { getByText, queryByRole } = show(recorded, "Jo");
  expect(getByText("Passed")).toBeVisible();
  expect(getByText("9 aye, 3 nay")).toBeInTheDocument();
  expect(queryByRole("button", { name: "Cast your vote" })).toBeNull();
  expect(queryByRole("group", { name: /Reader poll/ })).toBeNull();
});

it("keeps a local motion heading and describes its ballot and discussion controls", async () => {
  const { getByRole, onVote, saveMotion, openPage } = show(
    pending,
    "Jo",
    false,
  );
  const user = userEvent.setup();
  const heading = getByRole("heading", { name: pending.title, level: 4 });
  const title = getByRole("button", { name: pending.title });
  expect(heading).toContainElement(title);
  expect(title).toHaveAttribute("id", `proceeding-${pending.id}`);
  const ballot = getByRole("button", { name: "Cast your vote" });
  const reply = getByRole("button", { name: "3 replies" });
  expect(ballot).toHaveAccessibleDescription(pending.title);
  expect(reply).toHaveAccessibleDescription(pending.title);
  await user.click(ballot);
  expect(onVote).toHaveBeenCalledWith(pending.id);
  await user.click(reply);
  expect(openPage).toHaveBeenCalledWith(
    "reply",
    pending.id,
    expect.objectContaining({ origin: reply }),
  );
  await user.click(getByRole("button", { name: `Save motion ${pending.id}` }));
  expect(saveMotion).toHaveBeenCalledWith(pending.id);
});
