import userEvent from "@testing-library/user-event";
import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createTestRouter, renderRouter, logInAsMina } from "./renderEdition";

describe("edition government", () => {
  it("opens a decision directly and keeps public writing separate from the member tally", async () => {
    const router = createTestRouter("/extra?decision=122");
    renderRouter(router);
    const user = userEvent.setup();
    await logInAsMina(user);
    const write = await screen.findByRole("button", {
      name: "Write a post about this decision",
    });
    expect(screen.getByText("Rejected")).toBeInTheDocument();
    await user.click(write);
    const field = await screen.findByRole("textbox", { name: "Your post" });
    expect(
      screen.getByRole("button", { name: /Change attachment № 122/ }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Publish post" })).toBeDisabled();
    await user.type(field, "I vote for brunch.");
    expect(router.history.location.href).not.toContain("brunch");
    await user.click(screen.getByRole("button", { name: "Publish post" }));
    expect(await screen.findByText("I vote for brunch.")).toBeInTheDocument();
    await user.click(
      screen.getByRole("link", {
        name: /A sunrise hike needs unanimous consent/i,
      }),
    );
    expect(await screen.findByText("Rejected")).toBeInTheDocument();
    expect(screen.getByText("12 of 12 members voted")).toBeInTheDocument();
  });

  it("offers a deciding member vote on the existing Flat 6 tie", async () => {
    renderRouter(createTestRouter("/extra?motion=125"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Log in");
    await click("Log in as Mina");
    await click("Cast your vote");
    expect(
      await screen.findByText(/Your vote breaks the tie/),
    ).toBeInTheDocument();
    await click("Vote nay");
    await click("Cast final vote · Nay");
    await click("Read the result");
    expect(await screen.findByText("5 of 5 members voted")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
  });

  it("requires signup before recording an opinion and starts the profile without a vote", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click((await screen.findAllByRole("button", { name }))[0]);
    await click("For");
    expect(
      await screen.findByText(/Choose your answer again after signup/),
    ).toBeVisible();
    const pen = await screen.findByLabelText("Pen name");
    expect(pen).toHaveAttribute("aria-invalid", "false");
    await user.type(pen, "Mina");
    expect(pen).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("That name is taken");
    await user.clear(pen);
    await user.type(pen, "Zed");
    await click("Create demo account");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Welcome, Zed.")).toHaveClass("on");
    expect(screen.getAllByRole("button", { name: "For" })[0]).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await click("Zed");
    await click("Log out");
    await click("Log in");
    await click("Log in as Mina");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Welcome, Mina.")).toHaveClass("on");
  });

  it("creates a demo profile with a pending request only for the chosen group", async () => {
    renderRouter(createTestRouter("/extra?group=flat-6"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Sign up to join");
    const dialog = await screen.findByRole("dialog", {
      name: "Ask to join Flat 6",
    });
    expect(dialog).toHaveAccessibleDescription(/Nothing is sent to the group/);
    await user.type(within(dialog).getByLabelText("Pen name"), "Sage");
    await click("Create account and ask to join");
    const withdraw = await screen.findByRole("button", {
      name: "Withdraw request",
    });
    await waitFor(() => expect(withdraw).toHaveFocus());
    expect(withdraw).toHaveAccessibleDescription(/Request pending.*Demo only/);
    expect(screen.queryByRole("button", { name: "Propose a rule" })).toBeNull();
    await user.click(withdraw);
    expect(
      await screen.findByRole("button", { name: "Ask to join" }),
    ).toBeVisible();
  });

  it("clears the join intent when returning to ordinary signup on the same group", async () => {
    renderRouter(createTestRouter("/extra?group=flat-6"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Sign up to join");
    await user.type(await screen.findByLabelText("Pen name"), "Sage");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await click("Sign up");
    const pen = await screen.findByLabelText("Pen name");
    expect(pen).toHaveValue("");
    await user.type(pen, "Nova");
    await click("Create demo account");
    expect(
      await screen.findByRole("button", { name: "Ask to join" }),
    ).toBeVisible();
  });

  it("offers a membership request to a new reader who arrived through a tied ballot", async () => {
    renderRouter(createTestRouter("/extra?edition=friends"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await user.click(await screen.findByRole("link", { name: "Flat 6" }));
    expect(
      await screen.findByRole("heading", { name: "One vote left" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Break the tie as Mina" }),
    ).toBeNull();
    await click("Official motion № 125");
    expect(
      await screen.findByRole("dialog", { name: "Official motion" }),
    ).toHaveTextContent("Stop calling the sofa a spare room.");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await click("Sign up");
    await user.type(await screen.findByLabelText("Pen name"), "Sage");
    await click("Create demo account");
    await screen.findByRole("heading", { name: "One vote left" });
    expect(
      screen.getByText(/Only Flat 6 members can break this tie/),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Cast your vote" })).toBeNull();
    await click("Ask to join");
    expect(await screen.findByText(/Request pending/)).toBeVisible();
  });

  it("separates the citizen roll, register, and charter into shareable pages", async () => {
    const router = createTestRouter(
      "/extra?edition=communities&group=night-screen&view=government",
    );
    renderRouter(router);
    const user = userEvent.setup();
    const map = await screen.findByRole("navigation", {
      name: "Government structure",
    });
    expect(screen.queryByText("Citizen votes")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Group charter" })).toBeNull();
    await user.click(within(map).getByRole("link", { name: /^Citizens/ }));
    expect(
      await screen.findByRole("heading", { name: "Citizen votes" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: /Motion № 132/ })).toHaveAttribute(
      "href",
      expect.stringContaining("motion=132"),
    );
    expect(screen.getByRole("link", { name: /Motion № 109/ })).toHaveAttribute(
      "href",
      expect.stringContaining("decision=109"),
    );
    expect(screen.queryByRole("link", { name: /Motion № 133/ })).toBeNull();
    await user.click(screen.getByRole("link", { name: "Government" }));
    await user.click(
      await screen.findByRole("link", { name: "Group charter" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Group charter" }),
    ).toHaveFocus();
    expect(screen.queryByText("Citizen votes")).toBeNull();
    expect(router.history.location.href).toContain("branch=charter");
  });

  it("returns from a branch to its map link before leaving Government", async () => {
    const router = createTestRouter(
      "/extra?edition=communities&group=night-screen",
    );
    renderRouter(router);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("link", { name: "Government" }));
    const branch = () =>
      screen.findByRole("link", { name: /^Independent officers/ });
    const heading = () =>
      screen.findByRole("heading", { name: "Independent officers" });
    expect(
      screen.queryByRole("toolbar", { name: "Screening council" }),
    ).toBeNull();
    await user.click(await branch());
    await waitFor(() =>
      expect(router.history.location.href).toContain(
        "branch=independent-officers",
      ),
    );
    expect(
      screen.queryByRole("navigation", { name: "Government structure" }),
    ).toBeNull();
    await waitFor(async () => expect(await heading()).toHaveFocus());
    await act(async () => router.history.back());
    await waitFor(async () => expect(await branch()).toHaveFocus());
    await act(async () => router.history.forward());
    await waitFor(async () => expect(await heading()).toHaveFocus());
    const section = (await heading()).closest("section")!;
    await user.click(
      within(section).getByRole("link", { name: "Government map" }),
    );
    await waitFor(async () => expect(await branch()).toHaveFocus());
  });

  it("returns to the selected public office without conferring a council vote", async () => {
    const router = createTestRouter(
      "/extra?edition=communities&group=night-screen",
    );
    renderRouter(router);
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("link", {
        name: /Explore government · 19 positions/,
      }),
    );
    await user.click(
      await screen.findByRole("link", { name: /^Screening council/ }),
    );
    const council = async () =>
      within(await screen.findByRole("toolbar", { name: "Screening council" }));
    const treasurer = (await council()).getByRole("button", {
      name: /Finn.*Treasurer/,
    });
    expect(
      (await council()).queryByRole("button", { pressed: true }),
    ).toBeNull();
    await user.click(treasurer);
    expect(treasurer).toHaveAttribute("aria-pressed", "true");
    await user.click(
      screen.getByRole("button", { name: "Next seat in Screening council" }),
    );
    await waitFor(() =>
      expect(router.history.location.href).toContain("office=secretary"),
    );
    await user.click(
      await screen.findByRole("link", { name: "Read Jo’s writing" }),
    );
    await waitFor(() =>
      expect(router.history.location.href).toContain("author=jo"),
    );
    await act(async () => router.history.back());
    expect(
      (await council()).getByRole("button", { name: /Jo.*Secretary/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText(/You can vote/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Review bench" })).toBeNull();
    expect(
      screen.queryByRole("heading", { name: "Independent officers" }),
    ).toBeNull();
    await user.click(screen.getByRole("link", { name: "Government map" }));
    expect(
      await screen.findByRole("link", { name: /^Review bench/ }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: /^Independent officers/ }),
    ).toBeVisible();
  });

  it("returns focus to the current Government tab after the last header ballot closes", async () => {
    const router = createTestRouter("/extra?group=flat-6&view=government");
    renderRouter(router);
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Log in");
    await click("Log in as Mina");
    await click("Vote on № 125");
    await click("Vote aye");
    await click("Cast final vote · Aye");
    await screen.findByRole("button", { name: "Read the result" });
    await user.keyboard("{Escape}");
    const tab = await screen.findByRole("link", { name: "Government" });
    await waitFor(() => expect(tab).toHaveFocus());
    expect(router.history.location.href).toBe(
      "/extra?group=flat-6&view=government",
    );
    expect(
      screen.queryByRole("button", { name: /Stop calling the sofa/ }),
    ).toBeNull();
    await user.click(screen.getByRole("link", { name: /^Members/ }));
    expect(
      await screen.findByRole("button", { name: /Stop calling the sofa/ }),
    ).toBeVisible();
  });

  it.each(["/extra", "/extra?group=flat-6"])(
    "keeps one filed group visit after a proposal from %s",
    async (initial) => {
      const router = createTestRouter(initial);
      renderRouter(router);
      const user = userEvent.setup();
      const click = async (name: string) =>
        user.click(await screen.findByRole("button", { name }));
      await click("Log in");
      await click("Log in as Mina");
      const direct = initial !== "/extra";
      if (!direct) {
        await click("Load more");
        await user.click(await screen.findByRole("link", { name: "Flat 6" }));
      }
      await click("Propose a rule");
      const rule = "Leave the hallway clear.";
      await user.type(await screen.findByLabelText("Proposed rule"), rule);
      await click("Review draft");
      await click("Review who votes");
      await click("File motion");
      const checkGroup = async () => {
        const open = await screen.findByRole("region", {
          name: "Open motions",
        });
        expect(router.history.location.href).toBe("/extra?group=flat-6");
        const first = within(open).getAllByRole("listitem")[0];
        const motion = within(first).getByRole("button", { name: rule });
        await waitFor(() => expect(motion).toHaveFocus());
        expect(
          within(first).getByRole("button", { name: "Cast your vote" }),
        ).toBeVisible();
      };
      await checkGroup();
      expect(router.history.length).toBe(2);
      await act(async () => router.history.back());
      await waitFor(() =>
        expect(document.activeElement).toHaveAccessibleName(
          direct ? "Propose a rule" : "Flat 6",
        ),
      );
      expect(router.history.location.href).toBe(initial);
      expect(screen.queryByLabelText("Proposed rule")).toBeNull();
      await act(async () => router.history.forward());
      await checkGroup();
    },
  );
});
