import userEvent from "@testing-library/user-event";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createTestRouter, renderRouter, logInAsMina } from "./renderEdition";

describe("edition discussion", () => {
  it("keeps the member tally and reader opinion above discussion when opening a motion", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await logInAsMina(user);
    const headline = /Whoever cancels last/i;
    const lead = await screen.findByRole("article", { name: headline });
    await user.click(within(lead).getByRole("button", { name: "For" }));
    await user.click(within(lead).getByRole("link", { name: headline }));
    await screen.findByRole("heading", { name: "Discussion" });
    const motion = screen.getByRole("article", { name: headline });
    expect(within(motion).getByText("7 aye, 3 nay")).toBeInTheDocument();
    expect(within(motion).getByRole("button", { name: "For" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const record = screen.getByRole("button", {
      name: "Official motion № 126",
    });
    await user.click(record);
    const filing = within(
      await screen.findByRole("dialog", { name: "Official motion" }),
    );
    expect(filing.getByText("Motion before the group")).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(record).toHaveFocus());
    await user.click(within(motion).getByRole("button", { name: /replies/ }));
    expect(screen.getByRole("heading", { name: "Discussion" })).toHaveFocus();
  });

  it("lets a reader jump past a long article to its replies", async () => {
    renderRouter(createTestRouter("/extra?post=2"));
    const user = userEvent.setup();
    const jump = await screen.findByRole("button", { name: "Replies" });
    await user.click(jump);
    expect(screen.getByRole("heading", { name: "Replies" })).toHaveFocus();
    await user.tab();
    const reply = screen.getByRole("button", { name: "Sign up to reply" });
    expect(reply).toHaveFocus();
    expect(screen.queryByRole("textbox", { name: /Reply as/ })).toBeNull();
    await user.click(reply);
    expect(await screen.findByLabelText("Pen name")).toBeVisible();
  });

  it("opens a group post at its replies and returns to the exact link", async () => {
    const router = createTestRouter(
      "/extra?edition=communities&group=night-screen",
    );
    renderRouter(router);
    const user = userEvent.setup();
    const thread = () =>
      screen.findByRole("link", { name: /^2 replies.*carrying a ladder/ });
    const heading = () => screen.findByRole("heading", { name: "Replies" });
    const url = "/extra?post=20&view=replies&edition=communities";
    const link = await thread();
    expect(link).toHaveAttribute("href", url);
    expect(
      screen.getByRole("link", { name: /^How to play a man carrying/ }),
    ).toHaveAttribute("href", "/extra?post=20&edition=communities");
    // A pointer can activate a link without first giving it focus.
    fireEvent.click(link);
    expect(await heading()).toHaveFocus();
    expect(router.history.location.href).toBe(url);
    expect(
      screen.getByText("Please tell me she tried the middle C.", {
        selector: "p",
      }),
    ).toBeVisible();
    await act(async () => router.history.back());
    const returned = await thread();
    await waitFor(() => expect(returned).toHaveFocus());
    await act(async () => router.history.forward());
    expect(await heading()).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Back" }));
    const restored = await thread();
    await waitFor(() => expect(restored).toHaveFocus());
  });

  it("opens signup directly when there is no public thread to read", async () => {
    renderRouter(
      createTestRouter("/extra?edition=communities&group=night-screen"),
    );
    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Load more" }));
    const action = await screen.findByRole("button", {
      name: /^Reply.*The woman/,
    });
    await userEvent.setup().click(action);
    expect(await screen.findByLabelText("Pen name")).toBeVisible();
  });

  it("focuses the signup action on a direct link to an empty discussion", async () => {
    renderRouter(
      createTestRouter("/extra?post=19&view=reply&edition=communities"),
    );
    expect(
      await screen.findByRole("button", { name: "Sign up to reply" }),
    ).toHaveFocus();
  });

  it("focuses the discussion on a direct group post replies link", async () => {
    renderRouter(
      createTestRouter("/extra?post=20&view=replies&edition=communities"),
    );
    expect(
      await screen.findByRole("heading", { name: "Replies" }),
    ).toHaveFocus();
  });

  it("keeps a motion quote beside its comment across Home filters, reading and Back", async () => {
    const router = createTestRouter("/extra?edition=communities");
    renderRouter(router);
    const user = userEvent.setup();
    const filter = () => screen.findByRole("combobox", { name: "Filter Home" });
    const quote = () =>
      screen.findByRole("link", {
        name: /Motion № 132.*Night Screen Society.*Keep the ending/i,
      });
    expect((await quote()).closest(".correspondence")).toBeTruthy();
    await user.selectOptions(await filter(), "Posts");
    expect(router.history.location.href).toContain("section=posts");
    const sheet = (await quote()).closest(".correspondence")!;
    expect(sheet.querySelector(".reaction-sticker")).toBeTruthy();
    await user.click(await quote());
    expect(
      await screen.findByRole("heading", { name: "Discussion" }),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(await filter()).toHaveValue("Posts");
    await waitFor(() => expect(document.activeElement?.id).toBe("citation-6"));
    await user.selectOptions(await filter(), "Articles");
    expect(document.querySelector(".correspondence")).toBeNull();
    expect(document.querySelector(".article-teaser")).toBeInTheDocument();
    await user.selectOptions(await filter(), "Open votes");
    expect(document.querySelector(".backchat-post")).toBeNull();
    expect(
      document.querySelector(".motion-article[data-final=true]"),
    ).toBeNull();
  });

  it("opens the quoted reply from Home and marks the destination in the thread", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    const rail = within(
      await screen.findByRole("complementary", { name: "From across Polity" }),
    );
    const link = rail.getByRole("link", { name: /Theo.*Lisbon NO FLAKING/ });
    const quote = link.querySelector("span")!.textContent.slice(1, -1);
    await user.click(link);
    expect(router.history.location.href).toContain("comment=");
    const selected = await screen.findByText(quote);
    await waitFor(() => expect(selected).toHaveFocus());
    expect(selected).toHaveAccessibleDescription("Linked reply");
    expect(selected.closest('[role="listitem"]')).toHaveAttribute(
      "aria-current",
      "true",
    );
    const context = screen.getByRole("link", { name: /Replying to Noor/ });
    const original = context
      .querySelector(".reply-excerpt")!
      .textContent.trim();
    const firstUrl = router.history.location.href;
    expect(context).toHaveAttribute(
      "href",
      expect.stringContaining("comment="),
    );
    await user.click(context);
    expect(document.activeElement).toHaveTextContent(original);
    expect(document.activeElement).toHaveAccessibleDescription("Linked reply");
    expect(screen.getAllByText("Linked reply")).toHaveLength(1);
    expect(selected.closest('[role="listitem"]')).not.toHaveAttribute(
      "aria-current",
    );
    const parentUrl = router.history.location.href;
    expect(parentUrl).not.toEqual(firstUrl);
    await act(async () => router.history.back());
    await waitFor(() => expect(context).toHaveFocus());
    expect(router.history.location.href).toBe(firstUrl);
    await act(async () => router.history.forward());
    await waitFor(() =>
      expect(document.activeElement).toHaveTextContent(original),
    );
    await logInAsMina(user);
    await user.type(
      screen.getByLabelText("Reply as Mina"),
      "Another connection",
    );
    await user.click(screen.getByRole("button", { name: "Post reply" }));
    expect(screen.queryByText("Linked reply")).toBeNull();
    expect(router.history.location.href).not.toContain("comment=");
    await waitFor(() =>
      expect(screen.getByText("Another connection")).toHaveFocus(),
    );
  });
});
