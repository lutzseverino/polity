import userEvent from "@testing-library/user-event";
import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createTestRouter,
  renderRouter,
  logInAsMina,
  signUpAsScout,
} from "./renderEdition";

describe("edition proposals", () => {
  it("points a borrowed rule back to its open ballot and keeps the new-group option", async () => {
    renderRouter(createTestRouter("/extra?edition=friends"));
    const user = userEvent.setup();
    await logInAsMina(user);
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    const original = await screen.findByRole("article", {
      name: /^Stop calling the sofa/i,
    });
    await user.click(
      within(original).getByRole("button", { name: "Copy to draft" }),
    );
    await click("Review draft");
    await click("Choose a group");
    expect(
      await screen.findByRole("button", { name: "Go to the open ballot" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Start a new group", pressed: true }),
    ).toBeVisible();
    await click("Flat 6");
    expect(screen.queryByRole("button", { name: "File motion" })).toBeNull();
    expect(screen.queryByText(/Only members of Flat 6 can vote/)).toBeNull();
    expect(screen.queryByText(/Voting ends after two days/)).toBeNull();
    await click("Start a new group");
    expect(await screen.findByText(/Voting ends after two days/)).toBeVisible();
    await click("Flat 6");
    await click("Go to the open ballot");
    expect(
      await screen.findByRole("button", { name: "Cast your vote" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Official motion № 125" }),
    ).toBeVisible();
  });

  it("keeps a motion when leaving, and clears it only on confirmed discard", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await logInAsMina(user);
    const click = async (name: string) =>
      user.click((await screen.findAllByRole("button", { name }))[0]);
    const rule = "Cook together on Sundays.";
    await click("Motion");
    await click("New motion");
    const opened = await screen.findByLabelText("Proposed rule");
    await waitFor(() => expect(opened).toHaveFocus());
    await user.keyboard(rule);
    await click("Close");
    await click("Continue motion");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue(rule);
    await click("Review draft");
    await click("Edit rule");
    const field = await screen.findByLabelText("Proposed rule");
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveValue(rule);
    await user.keyboard(" 🍳");
    expect(field).toHaveValue(rule + " 🍳");
    await click("Discard draft");
    await click("Keep editing");
    expect(screen.getByLabelText("Proposed rule")).toHaveValue(rule + " 🍳");
    await click("Discard draft");
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Discard draft" }),
    );
    await click("Motion");
    await click("New motion");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue("");
  });

  it("retains a long paste, requires correction and targets the explanation from review", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await signUpAsScout(user);
    await user.click(screen.getByRole("button", { name: "Motion" }));
    await user.click(screen.getByRole("button", { name: "New motion" }));
    const rule = await screen.findByLabelText("Proposed rule");
    const explanation = screen.getByLabelText("In support (optional)");
    const pasted = "A".repeat(400) + " final words";
    await user.click(rule);
    await user.paste("Change places after dinner.");
    await user.click(explanation);
    await user.paste(pasted);
    expect(explanation).toHaveValue(pasted);
    expect(explanation).toHaveAttribute("aria-invalid", "true");
    expect(explanation).toHaveAccessibleDescription(
      /Remove 12 characters to continue/,
    );
    const next = screen.getByRole("button", { name: "Review draft" });
    expect(next).toBeDisabled();
    await user.clear(explanation);
    await user.paste("Give the quiet end a turn.");
    await user.click(next);
    await user.click(
      await screen.findByRole("button", { name: "Edit reasons" }),
    );
    const restored = await screen.findByLabelText("In support (optional)");
    await waitFor(() => expect(restored).toHaveFocus());
    await user.keyboard(" Every week.");
    expect(restored).toHaveValue("Give the quiet end a turn. Every week.");
  });

  it("returns from the filed feed to the original feed without opening a motion", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    await signUpAsScout(user);
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Motion");
    await click("New motion");
    const rule = "First home makes the tea.";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await click("Review draft");
    await click("Choose a group");
    await user.type(await screen.findByLabelText("Group name"), "Night cooks");
    await click("Create group & file motion");
    expect(await screen.findByRole("article", { name: rule })).toBeVisible();
    expect(router.history.length).toBe(2);
    const anchored = () =>
      waitFor(() =>
        expect(screen.getByRole("article", { name: rule })).toHaveFocus(),
      );
    await anchored();
    await act(async () => router.history.back());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Write a post" }),
      ).toHaveFocus(),
    );
    expect(router.history.location.href).toBe("/extra");
    expect(screen.queryByLabelText("Proposed rule")).toBeNull();
    await act(async () => router.history.forward());
    await anchored();
    expect(router.history.location.href).toBe("/extra");
    const article = screen.getByRole("article", { name: rule });
    expect(
      within(article).getByRole("button", { name: "Cast your vote" }),
    ).toBeVisible();
    await user.click(within(article).getByRole("button", { name: rule }));
    await click("Cast your vote");
    await click("Vote aye");
    await click("Cast final vote · Aye");
    await screen.findByRole("button", { name: "Read the result" });
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "View decision" }),
      ).toHaveFocus(),
    );
  });

  it("resolves earlier visits to a resumed draft without claiming discarded work", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    await signUpAsScout(user);
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Motion");
    await click("New motion");
    await user.type(await screen.findByLabelText("Proposed rule"), "Old rule");
    await click("Discard draft");
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Discard draft" }),
    );
    // Discard returns to the original page. A Forward visit before
    // starting another draft must show an empty editor.
    expect(await screen.findByRole("button", { name: "Motion" })).toBeVisible();
    await act(async () => router.history.forward());
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue("");
    await act(async () => router.history.back());
    await click("Motion");
    await click("New motion");
    const rule = "First home buys milk.";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await click("Review draft");
    await click("Polity home, refresh edition");
    await click("Continue motion");
    expect(
      await screen.findByRole("heading", {
        name: "Review your motion",
        level: 2,
      }),
    ).toBeVisible();
    expect(screen.getByText(rule)).toBeVisible();
    expect(screen.queryByText(/step \d+ of/i)).toBeNull();
    await click("Choose a group");
    await user.type(await screen.findByLabelText("Group name"), "Night cooks");
    await click("Create group & file motion");
    expect(await screen.findByRole("article", { name: rule })).toBeVisible();
    await act(async () => router.history.go(-2));
    await waitFor(() =>
      expect(router.history.location.state.edition?.filedMotion).toBeDefined(),
    );
    expect(router.history.location.href).toBe("/extra");
    expect(screen.getByRole("article", { name: rule })).toHaveFocus();
    expect(screen.queryByLabelText("Proposed rule")).toBeNull();
    await act(async () => router.history.back());
    expect(await screen.findByRole("button", { name: "Motion" })).toBeVisible();
    // Both the draft and the review step now resolve to the filing.
    expect(router.history.location.state.edition?.filedMotion).toBeDefined();
    await act(async () => router.history.back());
    expect(router.history.location.state.edition?.filedMotion).toBeUndefined();
    expect(screen.queryByLabelText("Proposed rule")).toBeNull();
  });

  it("preserves pasted names and requires explicit corrections before public filing", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Sign up");
    const pen = await screen.findByLabelText("Pen name");
    const longPen = "P".repeat(24) + "🙂";
    await user.click(pen);
    await user.paste(longPen);
    expect(pen).toHaveValue(longPen);
    expect(pen).toHaveAccessibleDescription(/Remove 1 character to continue/);
    expect(
      screen.getByRole("button", { name: "Create demo account" }),
    ).toBeDisabled();
    await user.clear(pen);
    await user.type(pen, "Scout");
    await click("Create demo account");
    await click("Motion");
    await click("New motion");
    await user.type(
      await screen.findByLabelText("Proposed rule"),
      "Pay the baker first.",
    );
    await click("Review draft");
    await click("Choose a group");
    const group = await screen.findByLabelText("Group name");
    const longGroup = "G".repeat(42) + "end";
    await user.click(group);
    await user.paste(longGroup);
    expect(group).toHaveValue(longGroup);
    expect(group).toHaveAccessibleDescription(
      /Remove 3 characters to continue/,
    );
    expect(
      screen.getByRole("button", { name: "Create group & file motion" }),
    ).toBeDisabled();
    expect(screen.queryByText("Preview friend invitation")).toBeNull();
    await user.clear(group);
    await user.type(group, "Bakers");
    await click("Create group & file motion");
    expect(
      await screen.findByRole("article", { name: "Pay the baker first." }),
    ).toHaveTextContent("Bakers");
  });

  it("takes a chat poll through group creation to a fresh member vote", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await signUpAsScout(user);
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Motion");
    await click("New motion");
    const rule = "Leave the last slice for the cook.";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await click("Review draft");
    await click("Preview chat poll");
    await click("How did they vote?");
    await user.type(screen.getByLabelText("Aye"), "5");
    await user.type(screen.getByLabelText("Nay"), "1");
    await click("Make a result clipping");
    await click("Start a member vote");
    await user.type(await screen.findByLabelText("Group name"), "Night cooks");
    await click("Create group & file motion");
    const story = await screen.findByRole("article", { name: rule });
    expect(within(story).getByText("0 aye, 0 nay")).toBeInTheDocument();
    expect(
      within(story).getAllByRole("button", { name: "Cast your vote" }),
    ).toHaveLength(1);
    await user.click(
      within(story).getByRole("button", { name: "Cast your vote" }),
    );
    await click("Vote aye");
    await click("Cast final vote · Aye");
    await click("Read the result");
    expect(await screen.findByText("3 of 3 members voted")).toBeInTheDocument();
  });

  it("protects a chat result when starting another rule after voting", async () => {
    renderRouter(createTestRouter("/extra?edition=friends"));
    const user = userEvent.setup();
    await logInAsMina(user);
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Motion");
    await click("New motion");
    const rule = "Cook together on Sundays.";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await click("Review draft");
    await click("Preview chat poll");
    await click("How did they vote?");
    await user.type(screen.getByLabelText("Aye"), "4");
    await user.type(screen.getByLabelText("Nay"), "1");
    await click("Make a result clipping");
    await click("Home");
    await click("Cast your vote");
    await click("Vote aye");
    await click("Cast final vote · Aye");
    await click("Propose another rule");
    await click("Keep editing my draft");
    expect(await screen.findByRole("figure")).toHaveTextContent("4 aye, 1 nay");
    await click("Back to my poll");
    await click("Edit rule");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue(rule);
    expect(within(screen.getByRole("dialog")).queryByText("Flat 6")).toBeNull();
    await click("Close");
    await click("Home");
    await user.click(await screen.findByRole("link", { name: "Flat 6" }));
    await click("Replace draft with rule…");
    await click("Replace draft");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue("");
    expect(
      within(screen.getByRole("dialog")).getByText("Flat 6"),
    ).toBeVisible();
  });

  it("explains private drafting and chat polls to signed-in nonmembers", async () => {
    renderRouter(createTestRouter("/extra?group=away-committee"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    const open = async () => {
      await click("Write a post");
      await click("Motion");
      const sheet = within(await screen.findByRole("dialog"));
      expect(
        sheet.getByText(/Only members can file a motion in Lisbon NO FLAKING/),
      ).toBeVisible();
      expect(sheet.getByLabelText("Proposed rule")).toHaveAccessibleDescription(
        /draft privately and poll your friends/,
      );
    };
    await logInAsMina(user);
    await open();
    const rule = "Choose a new route each week.";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await click("Review draft");
    await click("Preview chat poll");
    expect(
      await screen.findByRole("button", { name: "How did they vote?" }),
    ).toBeVisible();
    await click("Choose a group");
    await click("Flat 6");
    await click("File motion");
    expect(
      await screen.findByRole("article", { name: rule }),
    ).toHaveTextContent("Flat 6");
  });

  it("returns focus on Escape and continues the group's own draft without replacing it", async () => {
    renderRouter(createTestRouter("/extra?group=flat-6"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Log in");
    await click("Log in as Mina");
    await click("Propose a rule");
    const rule = "No shoes indoors.";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await user.type(
      screen.getByLabelText("In support (optional)"),
      "Keep floors clean.",
    );
    await user.keyboard("{Escape}");
    const resume = await screen.findByRole("button", {
      name: "Continue draft",
    });
    await waitFor(() => expect(resume).toHaveFocus());
    await user.click(resume);
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue(rule);
    expect(screen.getByLabelText("In support (optional)")).toHaveValue(
      "Keep floors clean.",
    );
  });

  it.each(["editor", "review"])(
    "returns from confirmed discard in the %s to the original group section and proposal control",
    async (step) => {
      const router = createTestRouter("/extra?group=flat-6");
      renderRouter(router);
      const user = userEvent.setup();
      const click = async (name: string) =>
        user.click(await screen.findByRole("button", { name }));
      await click("Log in");
      await click("Log in as Mina");
      await user.click(await screen.findByRole("link", { name: "Government" }));
      await click("Propose a rule");
      await user.type(
        await screen.findByLabelText("Proposed rule"),
        "No shoes.",
      );
      if (step === "review") await click("Review draft");
      await click("Discard draft");
      const dialog = await screen.findByRole("dialog", {
        name: "Discard this proposal?",
      });
      await user.click(
        within(dialog).getByRole("button", { name: "Discard draft" }),
      );
      const propose = await screen.findByRole("button", {
        name: "Propose a rule",
      });
      await waitFor(() => expect(propose).toHaveFocus());
      expect(router.history.location.href).toBe(
        "/extra?group=flat-6&view=government",
      );
      expect(await screen.findByText("Draft discarded.")).toBeVisible();
      await act(async () => router.history.back());
      await waitFor(() =>
        expect(router.history.location.href).toBe("/extra?group=flat-6"),
      );
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );

  it("resumes public filing without changing the audience when another group is open", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Log in");
    await click("Log in as Mina");
    await click("Motion");
    await click("New motion");
    const rule = "Ride every Sunday.";
    const group = "Valencia Bike Crew";
    await user.type(await screen.findByLabelText("Proposed rule"), rule);
    await click("Review draft");
    await click("Choose a group");
    expect(
      await screen.findByRole("button", { name: "Flat 6", pressed: true }),
    ).toBeVisible();
    await click("Start a new group");
    await user.type(await screen.findByLabelText("Group name"), group);
    await click("Flat 6");
    expect(screen.queryByLabelText("Group name")).toBeNull();
    await click("Start a new group");
    expect(await screen.findByLabelText("Group name")).toHaveValue(group);
    const visitFlat = async () => {
      await click("Home");
      if (!screen.queryByRole("link", { name: "Flat 6" }))
        await click("Load more");
      await user.click(await screen.findByRole("link", { name: "Flat 6" }));
      await screen.findByRole("button", { name: "Replace draft with rule…" });
    };
    await visitFlat();
    await click("Home");
    await click("Continue motion");
    expect(await screen.findByLabelText("Group name")).toHaveValue(group);
    expect(screen.getByText(rule)).toBeVisible();
    await visitFlat();
    await click("Replace draft with rule…");
    await click("Keep editing my draft");
    expect(await screen.findByLabelText("Group name")).toHaveValue(group);
    await visitFlat();
    await click("Replace draft with rule…");
    await click("Replace draft");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue("");
    await click("Give me an idea");
    await click("Review draft");
    await click("Review who votes");
    expect(
      await screen.findByRole("button", { name: "Flat 6", pressed: true }),
    ).toBeVisible();
  });

  it("lets a member vote, read a house rule and propose another rule to that group", async () => {
    renderRouter(createTestRouter("/extra?group=flat-6"));
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Log in");
    await click("Log in as Mina");
    await click("Cast your vote");
    await click("Vote aye");
    await click("Cast final vote · Aye");
    await screen.findByRole("button", { name: "Read the result" });
    await user.keyboard("{Escape}");
    const rules = await screen.findByRole("region", { name: "Public record" });
    expect(
      within(rules).getByRole("heading", { name: /Stop calling the sofa/ }),
    ).toBeInTheDocument();
    await click("Propose a rule");
    await click("Give me an idea");
    await click("Review draft");
    await click("Review who votes");
    expect(
      await screen.findByRole("button", { name: "Flat 6", pressed: true }),
    ).toBeVisible();
  });
});
