import userEvent from "@testing-library/user-event";
import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createTestRouter, renderRouter, logInAsMina } from "./renderEdition";

describe("edition navigation", () => {
  it("opens community and friend groups from the default directory without an edition parameter", async () => {
    const router = createTestRouter("/extra?groups=1");
    renderRouter(router);
    const directory = within(
      await screen.findByRole("region", { name: "All groups" }),
    );
    expect(directory.getByRole("link", { name: /Flat 6/ })).toHaveAttribute(
      "href",
      "/extra?group=flat-6",
    );
    const cats = directory.getByRole("link", { name: /One Orange Brain Cell/ });
    expect(cats).toHaveAttribute("href", "/extra?group=orange-cats");
    await userEvent.setup().click(cats);
    expect(
      await screen.findByRole("heading", {
        name: "One Orange Brain Cell",
        level: 2,
      }),
    ).toBeVisible();
    await act(async () => router.history.back());
    expect(
      await screen.findByRole("region", { name: "All groups" }),
    ).toHaveTextContent("One Orange Brain Cell");
  });

  it("keeps the friends-only directory available by explicit request", async () => {
    renderRouter(createTestRouter("/extra?groups=1&edition=friends"));
    const directory = within(
      await screen.findByRole("region", { name: "All groups" }),
    );
    expect(directory.getByRole("link", { name: /Flat 6/ })).toHaveAttribute(
      "href",
      "/extra?group=flat-6&edition=friends",
    );
    expect(
      directory.queryByRole("link", { name: /One Orange Brain Cell/ }),
    ).toBeNull();
  });

  it("opens a closed motion directly on its decision", async () => {
    renderRouter(createTestRouter("/extra?edition=friends"));
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    await user.click(
      await screen.findByRole("link", { name: /^A sunrise hike/ }),
    );

    expect(await screen.findByText("Record of proceedings")).toBeVisible();
  });

  it("restores stories and Home filters across history", async () => {
    const router = createTestRouter("/extra?edition=friends");
    renderRouter(router);
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    await user.click(
      await screen.findByRole("link", { name: /^Give each of us/i }),
    );
    await screen.findByRole("heading", { name: "Discussion" });
    await click("Home");
    const filter = () => screen.findByRole("combobox", { name: "Filter Home" });
    const length = router.history.length;
    await user.selectOptions(await filter(), "Articles");
    await user.selectOptions(await filter(), "Results");
    await screen.findByRole("heading", { level: 1, name: "Results" });
    expect(router.history.length).toBe(length);
    await act(async () => router.history.back());
    await screen.findByRole("heading", { name: "Discussion" });
    expect(document.getElementById("motion-heading")).toHaveTextContent(
      /^Give each of us/i,
    );
    await act(async () => router.history.forward());
    expect(await filter()).toHaveValue("Results");
    await screen.findByRole("heading", { level: 1, name: "Results" });
    await user.selectOptions(await filter(), "Posts");
    await screen.findByRole("heading", { name: "Posts", level: 1 });
    await click("Home");
    await screen.findByRole("link", { name: /^Whoever cancels/i });
    await act(async () => router.history.back());
    expect(
      await screen.findByRole("heading", { name: "Posts", level: 1 }),
    ).toBeVisible();
  });

  it("restores the search query and keyboard focus without publishing the search in the URL", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    const search = await screen.findAllByRole("button", {
      name: "Search motions, groups and posts",
    });
    await user.click(search[0]);
    await user.type(
      await screen.findByRole("textbox", { name: "Search Polity" }),
      "tiramisu",
    );
    const result = () =>
      screen.findByRole("button", { name: /^Splitwise Survivors · Decision/ });
    await user.click(await result());
    expect(
      await screen.findByText("Record of proceedings"),
    ).toBeInTheDocument();
    expect(router.history.location.href).not.toContain("tiramisu");
    await user.click(screen.getByRole("button", { name: "Back" }));
    const restored = await result();
    expect(screen.getByRole("textbox", { name: "Search Polity" })).toHaveValue(
      "tiramisu",
    );
    await waitFor(() => expect(restored).toHaveFocus());
  });

  it("counts only visible saved posts and focuses the post restored with Undo", async () => {
    const router = createTestRouter("/extra");
    renderRouter(router);
    const user = userEvent.setup();
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Log in");
    await click("Log in as Mina");
    await click("Write a post");
    await user.type(
      await screen.findByRole("textbox", { name: "Your post" }),
      "Invite Cam",
    );
    await click("Publish post");
    await click("Save post");
    await click("Delete post");
    await user.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Mina" }),
    );
    expect(await screen.findByText(/0 saved/)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await click("Undo");
    await waitFor(() =>
      expect(screen.getByText("Invite Cam").closest("section")).toHaveFocus(),
    );
    await user.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Mina" }),
    );
    expect(await screen.findByText(/1 saved/)).toBeInTheDocument();
  });

  it("restores keyboard focus to the specific headline when returning from a decision", async () => {
    const router = createTestRouter("/extra?edition=friends");
    renderRouter(router);
    const user = userEvent.setup();
    const headline = async () =>
      within(
        await screen.findByRole("article", { name: /^A sunrise hike/i }),
      ).getByRole("link", { name: /^A sunrise hike/i });
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    const trigger = await headline();
    trigger.focus();
    await user.keyboard("{Enter}");
    await user.click(await screen.findByRole("button", { name: "Back" }));
    const restored = await headline();
    await waitFor(() => expect(restored).toHaveFocus());
  });

  it("restores the Backchat link used to open an article", async () => {
    renderRouter(createTestRouter("/extra?backchat=1"));
    const user = userEvent.setup();
    const headline = () =>
      screen.findByRole("link", { name: /^The last Sunday we wore/ });
    expect(await headline()).toHaveAttribute("href", "/extra?post=2");
    await user.click(await headline());
    await screen.findByRole("heading", {
      name: /^The last Sunday we wore/,
      level: 1,
    });
    await user.click(screen.getByRole("button", { name: "Back" }));
    const restored = await headline();
    await waitFor(() => expect(restored).toHaveFocus());
  });

  it("keeps the community sample on direct links and Back", async () => {
    const router = createTestRouter("/extra?edition=communities");
    renderRouter(router);
    const user = userEvent.setup();
    const story = () =>
      screen.findByRole("link", {
        name: /^Keep the ending out of the headline/,
      });
    expect(await story()).toHaveAttribute(
      "href",
      "/extra?motion=132&edition=communities",
    );
    await user.click(await story());
    await user.click(
      await screen.findByRole("button", { name: "Official motion № 132" }),
    );
    expect(
      await screen.findByText("34,928 of 48,216 citizens voted", {
        selector: ".attendance",
      }),
    ).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(router.history.location.href).toContain("edition=communities");
    await act(async () => router.history.back());
    expect(await story()).toBeVisible();
  });

  it.each(["Home", "Posts"])(
    "returns to Home with one Back after deleting a post started in %s",
    async (start) => {
      const router = createTestRouter("/extra");
      renderRouter(router);
      const user = userEvent.setup();
      const click = async (name: string) =>
        user.click(await screen.findByRole("button", { name }));
      await logInAsMina(user);
      if (start === "Posts") {
        await user.selectOptions(
          await screen.findByRole("combobox", { name: "Filter Home" }),
          "Posts",
        );
        await click("Write a post");
      } else {
        await click("Write a post");
      }
      await user.type(
        await screen.findByRole("textbox", { name: "Your post" }),
        "My post",
      );
      await click("Publish post");
      await click("Delete post");
      await screen.findByRole("heading", {
        name: "Posts and articles",
        level: 2,
      });
      await act(async () => router.history.back());
      await screen.findByRole("main", { name: "Home feed" });
      expect(router.history.location.href).toBe(
        start === "Home" ? "/extra" : "/extra?section=posts",
      );
    },
  );

  it("focuses the main feed when Back leaves a direct decision link", async () => {
    renderRouter(createTestRouter("/extra?decision=122"));
    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Back" }));
    await waitFor(() =>
      expect(screen.getByRole("main", { name: "Home feed" })).toHaveFocus(),
    );
  });
});
