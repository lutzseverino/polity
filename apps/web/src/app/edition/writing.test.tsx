import userEvent from "@testing-library/user-event";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createTestRouter, renderRouter, logInAsMina } from "./renderEdition";

describe("edition writing", () => {
  it("opens CreateSheet from the Home feed and switches drafts in one history entry", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    await logInAsMina(user);

    const feed = await screen.findByRole("main", { name: "Home feed" });
    const modes = within(feed).getByRole("group", {
      name: "What are you writing?",
    });
    expect(within(modes).getAllByRole("button")[0]).toHaveAccessibleName(
      "Post",
    );
    expect(
      within(feed).getByRole("button", { name: "Write a post" }),
    ).toBeVisible();
    await user.click(within(modes).getByRole("button", { name: "Motion" }));
    await user.click(within(feed).getByRole("button", { name: "New motion" }));
    const sheet = within(await screen.findByRole("dialog"));
    expect(sheet.getByText("Motion to adopt a rule")).toBeVisible();
    expect(sheet.getByText("Unfiled")).toBeVisible();
    expect(sheet.queryByText(/step \d+ of/i)).toBeNull();
    await user.type(sheet.getByLabelText("Proposed rule"), "Dinner at six.");
    await user.click(sheet.getByRole("button", { name: "Post" }));
    await user.type(sheet.getByLabelText("Your post"), "See you there.");
    await user.click(sheet.getByRole("button", { name: /^Motion/ }));
    expect(sheet.getByLabelText("Proposed rule")).toHaveValue("Dinner at six.");
    expect(router.history.length).toBe(2);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(
      within(feed).getByRole("button", { name: "Continue motion" }),
    );
    const resumed = within(await screen.findByRole("dialog"));
    await user.click(resumed.getByRole("button", { name: /^Post/ }));
    expect(resumed.getByLabelText("Your post")).toHaveValue("See you there.");
  });

  it("keeps the active draft on Home and warns about losing unpublished work", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    await logInAsMina(user);
    const feed = await screen.findByRole("main", { name: "Home feed" });
    const canUnload = () =>
      window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    expect(canUnload()).toBe(true);
    await user.click(within(feed).getByRole("button", { name: "Motion" }));
    await user.click(within(feed).getByRole("button", { name: "New motion" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(canUnload()).toBe(true);
    await user.click(within(feed).getByRole("button", { name: "New motion" }));
    await user.type(
      within(await screen.findByRole("dialog")).getByLabelText("Proposed rule"),
      "Save my seat",
    );
    expect(canUnload()).toBe(false);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const leave = vi.spyOn(window, "confirm").mockReturnValue(false);
    try {
      const account = screen.getByRole("link", { name: "Sign in to Polity" });
      await user.click(account);
      expect(leave).toHaveBeenCalledOnce();
      expect(router.state.location.pathname).toBe("/extra");
      expect(canUnload()).toBe(false);
      leave.mockReturnValue(true);
      await user.click(account);
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/sign-in"),
      );
      expect(canUnload()).toBe(true);
    } finally {
      leave.mockRestore();
    }
  });

  it("uses the same printed motion strip in a published article", async () => {
    renderRouter(createTestRouter("/extra?edition=communities&post=5"));
    const user = userEvent.setup();
    const slip = await screen.findByRole("link", { name: /Motion № 130/ });
    expect(slip).toHaveClass("motion-slip");
    expect(slip.querySelector(".decision-folio")).toHaveTextContent(
      "Open vote",
    );
    expect(slip.closest(".letter-body")).toBeNull();
    await user.click(slip);
    expect(
      await screen.findByRole("button", { name: "Official motion № 130" }),
    ).toBeVisible();
  });

  it("keeps an attachment picked before typing through Escape and reopening", async () => {
    renderRouter(createTestRouter("/extra?edition=communities"));
    const user = userEvent.setup();
    await logInAsMina(user);
    const feed = within(await screen.findByRole("main", { name: "Home feed" }));
    await user.click(feed.getByRole("button", { name: "Write a post" }));
    const draft = within(await screen.findByRole("dialog"));
    await user.click(draft.getByRole("button", { name: "Attach motion" }));
    await user.type(
      draft.getByLabelText("Search motions and results"),
      "#132 night{Enter}",
    );
    await waitFor(() =>
      expect(
        draft.getByRole("button", { name: /Change attachment № 132/ }),
      ).toHaveFocus(),
    );
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const resume = feed.getByRole("button", { name: "Continue your post" });
    expect(resume).toHaveTextContent("Write about motion № 132");
    expect(
      window.dispatchEvent(new Event("beforeunload", { cancelable: true })),
    ).toBe(false);
    await user.click(resume);
    const again = within(await screen.findByRole("dialog"));
    const attached = again.getByRole("button", {
      name: /Change attachment № 132/,
    });
    expect(attached).toHaveClass("motion-slip");
    expect(attached.querySelector(".decision-folio")).toHaveTextContent(
      "Open vote",
    );
    expect(
      again.getByPlaceholderText("Add a comment to publish…"),
    ).toBeVisible();
    expect(again.getByRole("button", { name: "Publish post" })).toBeDisabled();
    await user.type(
      again.getByLabelText("Your post"),
      "looks like the watch did it",
    );
    await user.click(again.getByRole("button", { name: "Publish post" }));
    const link = await screen.findByRole("link", {
      name: /Motion № 132.*Night Screen Society.*Keep the ending/i,
    });
    expect(link).toHaveClass("motion-slip");
    expect(link.querySelector(".decision-folio")).toHaveTextContent(
      "Open vote",
    );
    expect(link.closest(".letter-body")).toBeNull();
    await user.click(link);
    expect(
      await screen.findByRole("heading", { name: "Discussion" }),
    ).toBeVisible();
  });

  it("starts a fresh demo when Back restores the document from cache", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await logInAsMina(user);
    await user.click(screen.getByRole("button", { name: "Write a post" }));
    await user.type(
      await screen.findByRole("textbox", { name: "Your post" }),
      "Only on this visit",
    );
    await user.click(screen.getByRole("button", { name: "Publish post" }));
    await screen.findByRole("button", { name: "Edit post" });

    fireEvent(
      window,
      new PageTransitionEvent("pageshow", { persisted: false }),
    );
    expect(screen.getByText("Only on this visit")).toBeVisible();
    fireEvent(window, new PageTransitionEvent("pageshow", { persisted: true }));
    expect(await screen.findByRole("button", { name: "Log in" })).toBeVisible();
    expect(screen.queryByText("Only on this visit")).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit post" })).toBeNull();
  });

  it("keeps an inline edit intact when the writer cancels logout", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await logInAsMina(user);
    await user.click(screen.getByRole("button", { name: "Write a post" }));
    await user.type(
      await screen.findByRole("textbox", { name: "Your post" }),
      "Dinner",
    );
    await user.click(screen.getByRole("button", { name: "Publish post" }));
    await user.click(await screen.findByRole("button", { name: "Edit post" }));
    const body = screen.getByRole("textbox", { name: "Your post" });
    await user.type(body, " at seven");
    await user.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Mina" }),
    );
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    await user.click(
      await screen.findByRole("button", { name: "Stay logged in" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(body).toHaveValue("Dinner at seven");
  });

  it("protects a linked post when starting from another decision", async () => {
    const router = createTestRouter("/extra?decision=122&edition=friends");
    renderRouter(router);
    const user = userEvent.setup();
    await logInAsMina(user);
    const write = () =>
      screen.findByRole("button", { name: "Write a post about this decision" });
    await user.click(await write());
    await user.type(
      await screen.findByRole("textbox", { name: "Your post" }),
      "Not before coffee.",
    );
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Home" }));
    const shirt = await screen.findByRole("article", {
      name: /^Retire the number/i,
    });
    await user.click(
      within(shirt).getByRole("link", { name: /^Retire the number/i }),
    );

    await user.click(await write());
    await user.click(
      await screen.findByRole("button", { name: "Continue your post" }),
    );
    expect(
      await screen.findByRole("textbox", { name: "Your post" }),
    ).toHaveValue("Not before coffee.");
    expect(
      screen.getByRole("button", { name: /Change attachment № 122/ }),
    ).toBeVisible();
  });

  it("keeps an edit through search, opening a decision and returning", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    const click = async (name: string | RegExp) =>
      user.click((await screen.findAllByRole("button", { name }))[0]);
    await logInAsMina(user);
    await click("Write a post");
    await user.type(
      await screen.findByRole("textbox", { name: "Your post" }),
      "Dinner",
    );
    await click("Publish post");
    await click("Edit post");
    await user.type(
      screen.getByRole("textbox", { name: "Your post" }),
      " at seven",
    );
    await click("Search motions, groups and posts");
    await user.type(
      await screen.findByRole("textbox", { name: "Search Polity" }),
      "tiramisu",
    );
    await click(/^Splitwise Survivors · Decision/);
    await click("Back");
    const match = await screen.findByRole("button", {
      name: /^Splitwise Survivors · Decision/,
    });
    await waitFor(() => expect(match).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(
      await screen.findByRole("textbox", { name: "Your post" }),
    ).toHaveValue("Dinner at seven");
  });

  it("confirms discarding only the active post draft", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await logInAsMina(user);
    const click = async (name: string | RegExp) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Motion");
    await click("New motion");
    await user.type(
      await screen.findByLabelText("Proposed rule"),
      "Keep this rule",
    );
    await click("Post");
    const post = () => screen.findByRole("textbox", { name: "Your post" });
    await user.type(await post(), "Temporary post");
    await click("Discard draft");
    await click("Keep editing");
    expect(await post()).toHaveValue("Temporary post");
    await click("Discard draft");
    const confirm = await screen.findByRole("dialog", {
      name: "Discard this post?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Discard draft" }),
    );
    await click("Continue motion");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue(
      "Keep this rule",
    );
    await click("Post");
    expect(await post()).toHaveValue("");
  });

  it("keeps the byline address after its latest post is deleted", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click((await screen.findAllByRole("button", { name }))[0]);
    await click("Log in");
    await click("Log in as Mina");
    await click("Home");
    await click("Write a post");
    for (const body of ["First note", "Latest note"]) {
      await user.type(
        await screen.findByRole("textbox", { name: "Your post" }),
        body,
      );
      await click("Publish post");
      await screen.findByText(body);
      expect(router.history.location.href).toBe("/extra");
      if (body === "First note") {
        await click("Home");
        await click("Write a post");
      }
    }
    await user.click(
      within(screen.getByRole("main")).getByRole("button", { name: "Mina" }),
    );
    await screen.findByText("2 public posts");
    const url = router.history.location.href;
    expect(url).toBe("/extra");
    await click("Delete post");
    expect(await screen.findByText("1 public post")).toBeInTheDocument();
    await user.click(screen.getByText("First note"));
    await click("Back");
    expect(await screen.findByText("First note")).toBeInTheDocument();
    expect(router.history.location.href).toBe(url);
    expect(screen.queryByText("Latest note")).toBeNull();
  });
});
