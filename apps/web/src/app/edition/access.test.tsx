import userEvent from "@testing-library/user-event";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { apiMockServer } from "@/test/mocks/server";
import { createTestRouter, renderRouter, logInAsMina } from "./renderEdition";

describe("edition access", () => {
  it("opens the public edition from Explore and returns to the real directory", async () => {
    const router = createTestRouter("/explore");
    renderRouter(router);
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("link", { name: "Open the demo edition" }),
    );
    expect(
      await screen.findByRole("main", { name: "Home feed" }),
    ).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Open my groups" }));
    expect(
      await screen.findByRole("heading", { name: "Polities", level: 1 }),
    ).toBeVisible();
    expect(document.body).not.toHaveAttribute("data-read-edition");
  });

  it("keeps a practice vote separate from the edition and lets the reader replay it", async () => {
    const user = userEvent.setup();
    renderRouter(createTestRouter("/extra"));
    await logInAsMina(user);
    const help = await screen.findByRole("button", { name: "How it works" });
    await user.click(help);
    const guide = within(await screen.findByRole("dialog"));
    const choose = (name: string) =>
      user.click(guide.getByRole("button", { name }));
    expect(guide.queryByRole("group", { name: "Reader poll" })).toBeNull();
    expect(guide.getByText("2 aye · 2 nay")).toBeVisible();
    await choose("Vote nay");
    expect(guide.getByText("The motion fails")).toBeVisible();
    await choose("Try again");
    expect(guide.getByText("2 aye · 2 nay")).toBeVisible();
    await choose("Vote aye");
    expect(guide.getByText("The motion passes")).toBeVisible();
    await choose("Write a motion");
    expect(await screen.findByLabelText("Proposed rule")).toHaveValue("");
  });

  it("keeps the normal sign-in destination for signed-out visits to the app root", async () => {
    apiMockServer.use(
      http.get("/api/v1/identity/sessions/current", () =>
        HttpResponse.json({}, { status: 401 }),
      ),
    );
    const router = createTestRouter("/");
    renderRouter(router);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/sign-in"),
    );
    expect(router.state.location.search.returnTo).toBe("/");
    expect(document.body).not.toHaveAttribute("data-read-edition");
  });

  it("gives signed-out readers a sample front page without loading member data", async () => {
    let memberReads = 0;
    apiMockServer.use(
      http.get("/api/v1/identity/sessions/current", () =>
        HttpResponse.json({}, { status: 401 }),
      ),
      ...["polities", "invitations", "polity/account"].map((path) =>
        http.get("/api/v1/" + path, () => {
          memberReads++;
          return HttpResponse.json({});
        }),
      ),
    );
    const router = createTestRouter("/extra");
    renderRouter(router);
    const lead = await screen.findByRole("article", {
      name: /Whoever cancels last/i,
    });
    expect(router.state.location.pathname).toBe("/extra");
    expect(
      screen.queryByRole("button", { name: "Break the tie as Mina" }),
    ).toBeNull();
    expect(within(lead).getByText("7 aye, 3 nay")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Sign in to Polity" }),
    ).toHaveAttribute("href", "/sign-in");
    fireEvent.click(
      within(lead).getByRole("button", { name: "Official motion № 126" }),
    );
    const filing = await screen.findByRole("dialog", {
      name: "Official motion",
    });
    expect(within(filing).getByText("Motion before the group")).toBeVisible();
    expect(memberReads).toBe(0);
  });

  it.each(["write=1", "new=1", "section=following", "section=saved", "desk=1"])(
    "returns signed-out visitors to Home after dismissing signup at %s",
    async (query) => {
      const router = createTestRouter("/extra?" + query);
      renderRouter(router);
      const user = userEvent.setup();
      expect(await screen.findByLabelText("Pen name")).toBeVisible();
      expect(screen.queryByLabelText("Your post")).toBeNull();
      expect(screen.queryByLabelText("Proposed rule")).toBeNull();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(screen.getByRole("main", { name: "Home feed" })).toBeVisible();
      expect(router.history.location.href).toBe("/extra");
    },
  );

  it.each(["write=1", "new=1", "desk=1", "section=saved", "section=following"])(
    "resumes the protected destination after signup at %s",
    async (query) => {
      const router = createTestRouter("/extra?" + query);
      renderRouter(router);
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Pen name"), "Scout");
      await user.click(
        screen.getByRole("button", { name: "Create demo account" }),
      );
      await waitFor(() =>
        expect(router.history.location.href).toBe("/extra?" + query),
      );
      expect(screen.queryByLabelText("Pen name")).toBeNull();
      if (query === "write=1")
        expect(await screen.findByLabelText("Your post")).toBeVisible();
      if (query === "new=1")
        expect(await screen.findByLabelText("Proposed rule")).toBeVisible();
    },
  );

  it.each(["Following", "Saved", "Write a post"])(
    "asks visitors to sign up before opening %s",
    async (name) => {
      renderRouter(createTestRouter("/extra"));
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name }));
      expect(await screen.findByLabelText("Pen name")).toBeVisible();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(screen.getByRole("main", { name: "Home feed" })).toBeVisible();
    },
  );

  it.each(["decision=127", "post=19"])(
    "opens the empty reply field after signup from %s",
    async (query) => {
      renderRouter(createTestRouter("/extra?edition=communities&" + query));
      const user = userEvent.setup();
      await user.click(
        await screen.findByRole("button", { name: "Sign up to reply" }),
      );
      await user.type(await screen.findByLabelText("Pen name"), "Scout");
      await user.click(
        screen.getByRole("button", { name: "Create demo account" }),
      );
      const field = await screen.findByRole("textbox", {
        name: "Reply as Scout",
      });
      await waitFor(() => expect(field).toHaveFocus());
      expect(field).toHaveValue("");
    },
  );

  it.each(["replies=126", "post=3"])(
    "keeps the selected reply recipient through signup at %s",
    async (query) => {
      renderRouter(createTestRouter("/extra?" + query));
      const user = userEvent.setup();
      const [recipient] = await screen.findAllByRole("button", {
        name: /^Reply to /,
      });
      const author = recipient
        .getAttribute("aria-label")
        ?.slice("Reply to ".length);
      await user.click(recipient);
      await user.type(await screen.findByLabelText("Pen name"), "Scout");
      await user.click(
        screen.getByRole("button", { name: "Create demo account" }),
      );
      const field = await screen.findByRole("textbox", {
        name: "Reply as Scout",
      });
      await waitFor(() => expect(field).toHaveFocus());
      expect(field).toHaveAccessibleDescription(
        expect.stringContaining("Replying to " + author) as string,
      );
      expect(field).toHaveValue("");
    },
  );

  it("applies a requested like exactly once after creating a profile", async () => {
    renderRouter(createTestRouter("/extra?post=2"));
    const user = userEvent.setup();
    const like = await screen.findByRole("button", {
      name: /^Like/,
      pressed: false,
    });
    await user.click(like);
    await user.type(await screen.findByLabelText("Pen name"), "Scout");
    await user.click(
      screen.getByRole("button", { name: "Create demo account" }),
    );
    expect(
      await screen.findByRole("button", { name: /^Like/, pressed: true }),
    ).toBeVisible();
  });

  it("continues into the requested post editor after signup", async () => {
    renderRouter(createTestRouter("/extra"));
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "Write a post" }),
    );
    await user.type(await screen.findByLabelText("Pen name"), "Scout");
    await user.click(
      screen.getByRole("button", { name: "Create demo account" }),
    );
    expect(
      await screen.findByRole("textbox", { name: "Your post" }),
    ).toBeVisible();
  });

  it("leaves a post unchanged when a visitor dismisses signup", async () => {
    renderRouter(createTestRouter("/extra?post=2"));
    const user = userEvent.setup();
    for (const name of ["Save post", "Follow Ada", /^Like/]) {
      const action = await screen.findByRole("button", {
        name,
        pressed: false,
      });
      const label = action.textContent;
      await user.click(action);
      expect(await screen.findByLabelText("Pen name")).toBeVisible();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(
        screen.getByRole("button", { name, pressed: false }).textContent,
      ).toBe(label);
    }
  });

  it("can open Extra directly without a session request", async () => {
    let requests = 0;
    apiMockServer.use(
      http.get("/api/v1/identity/sessions/current", () => {
        requests++;
        return HttpResponse.json({}, { status: 401 });
      }),
    );
    const router = createTestRouter("/extra?edition=friends");
    renderRouter(router);
    await logInAsMina(userEvent.setup());
    fireEvent.click(await screen.findByRole("button", { name: "Load more" }));
    const hike = await screen.findByRole("article", {
      name: /A sunrise hike/i,
    });
    fireEvent.click(within(hike).getByRole("button", { name: "Right call" }));
    expect(
      within(hike).getByText("96% say it was the right call"),
    ).toBeInTheDocument();
    expect(requests).toBe(0);
  });
});
