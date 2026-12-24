import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { useWriting } from "../hooks/useWriting";
import { blank } from "../model/ballot";
import * as demo from "../model/demoEdition";
import { demoPosts } from "../model/posts";
import type { EditionLocation, EditionNavigation } from "../model/navigation";
import { ExtraEdition } from "./ExtraEdition";

const dispatches = demoPosts(0);

const i18n = setupI18n({ locale: "en", messages: { en: {} } });
function Wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}

function open(
  page: "writer" | "story" | "post" | "group",
  id?: number | string,
) {
  const entries: EditionLocation[] = [{ page, id, section: "Home", g: "" }];
  let restore: (entry: EditionLocation) => void;
  const navigation: EditionNavigation = {
    read: () => entries.at(-1),
    href: () => "/extra",
    write: (next, replace) => {
      if (replace) entries.pop();
      entries.push(next);
    },
    listen: (listener) => {
      restore = listener;
      return () => {};
    },
    back: () => {
      if (entries.length > 1) entries.pop();
      restore(entries[entries.length - 1]);
    },
    go: vi.fn(),
  };
  const initial = demo.demoEdition();
  const factory = vi.spyOn(demo, "demoEdition").mockReturnValue({
    ...initial,
    name: "Scout",
    profiles: { ...initial.profiles, Scout: blank("scout") },
  });
  try {
    render(<ExtraEdition navigation={navigation} />, { wrapper: Wrapper });
  } finally {
    factory.mockRestore();
  }
  return userEvent.setup();
}

const button = (name: string) => screen.getByRole("button", { name });
async function keepEditOnLogout(user: ReturnType<typeof userEvent.setup>) {
  const account = within(screen.getByRole("banner")).getByRole("button", {
    name: "Scout",
  });
  await user.click(account);
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  expect(
    await screen.findByRole("button", { name: "Discard and log out" }),
  ).toBeVisible();
  await user.click(button("Stay logged in"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}
const destination = () => screen.getByRole("combobox", { name: "Post to" });
const field = (name: string) => screen.getByRole("textbox", { name });
const longBody = "A".repeat(5117) + "THE END";
const longTitle = "T".repeat(100) + "!";
const longReply = "R".repeat(350) + "!";

it("keeps a short name and byline on a long teaser and opens the complete post", async () => {
  const user = open("writer");
  const lead = "A".repeat(119) + "🌍";
  const article = lead + "B".repeat(4800) + " The last word.";
  fireEvent.change(field("Your post"), { target: { value: article } });
  await user.click(button("Publish post"));
  await user.click(button("Home"));
  const teaser = button(lead + "… By Scout");
  await user.click(teaser);
  expect(await screen.findByText(article)).toBeVisible();
});

it("keeps the letterhead with notes only and preserves the text through a format change", async () => {
  const user = open("writer");
  const body = field("Your post");
  const note = () =>
    document.querySelector(
      "[role=dialog] .backchat-letterhead,.backchat-detail .backchat-letterhead",
    );
  expect(note()).toBeVisible();
  await user.type(body, "From the night train");
  await user.click(button("Write an article"));
  expect(note()).toBeNull();
  expect(button("Publish article")).toBeDisabled();
  expect(field("Article title")).toBeVisible();
  expect(body).toHaveValue("From the night train");
  await user.click(button("Hide title"));
  expect(note()).toBeVisible();
  await user.click(button("Publish post"));
  expect(await screen.findByText("From the night train")).toBeVisible();
  expect(note()).toBeVisible();
});

it("preserves a 5,124-character paste and checks both fields on publish and edit", async () => {
  const user = open("writer");
  const body = field("Your post");
  await user.click(body);
  await user.paste(longBody);
  expect(body).toHaveValue(longBody);
  expect(body).toBeInvalid();
  expect(body).toHaveAccessibleDescription(
    /Remove 124 characters to continue\. 5124 \/ 5000/,
  );
  expect(button("Publish post")).toBeDisabled();

  await user.click(button("Write an article"));
  const title = field("Article title");
  await user.click(title);
  await user.paste(longTitle);
  expect(title).toHaveValue(longTitle);
  expect(title).toHaveAccessibleDescription(
    /Remove 1 character to continue\. 101 \/ 100/,
  );
  const corrected = "A".repeat(4999) + "🌍";
  fireEvent.change(body, { target: { value: corrected } });
  expect(body).toHaveAccessibleDescription("5000 / 5000");
  expect(button("Publish article")).toBeDisabled();
  fireEvent.change(title, { target: { value: longTitle.slice(1) } });
  await user.click(button("Publish article"));
  await user.click(button("Edit post"));
  expect(field("Your article")).toHaveValue(corrected);
  await user.click(field("Article title"));
  await user.paste("!");
  expect(button("Save changes")).toBeDisabled();
  fireEvent.change(field("Article title"), {
    target: { value: "A new title" },
  });
  fireEvent.change(field("Your article"), { target: { value: longBody } });
  expect(button("Save changes")).toBeDisabled();
  expect(field("Your article")).toHaveValue(longBody);
  fireEvent.change(field("Your article"), { target: { value: corrected } });
  expect(button("Save changes")).toBeEnabled();
});

it.each([
  ["story", 126],
  ["post", 3],
] as const)(
  "keeps %s replies editable over the limit, including revisions",
  async (page, id) => {
    const user = open(page, id);
    const reply = field("Reply as Scout");
    await user.click(reply);
    await user.paste(longReply);
    expect(reply).toHaveValue(longReply);
    expect(reply).toBeInvalid();
    expect(reply).toHaveAccessibleDescription(
      /Public in this demo.*Remove 1 character to continue\. 351 \/ 350/,
    );
    expect(button("Post reply")).toBeDisabled();
    await user.keyboard("{Backspace}");
    expect(reply).toBeValid();
    await user.click(button("Post reply"));
    await user.click(button("Edit reply"));
    const edit = field("Edit reply");
    await user.paste("🌍");
    expect(edit).toHaveAccessibleDescription(
      "Remove 1 character to continue. 351 / 350",
    );
    expect(button("Save changes")).toBeDisabled();
    fireEvent.change(edit, { target: { value: "R".repeat(349) + "🌍" } });
    expect(edit).toBeValid();
    expect(button("Save changes")).toBeEnabled();
  },
);

it("keeps a cleared post until the writer confirms discard", async () => {
  const user = open("writer");
  await user.type(field("Your post"), "Supper");
  await user.click(button("Publish post"));
  await user.click(button("Edit post"));
  const body = field("Your post");
  await user.clear(body);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(button("Keep editing")).toHaveFocus());
  await user.keyboard("{Escape}");
  await waitFor(() => expect(body).toHaveFocus());
  expect(body).toHaveValue("");
  await keepEditOnLogout(user);
  expect(body).toHaveValue("");
  await user.click(button("Write an article"));
  await waitFor(() => expect(field("Article title")).toHaveFocus());
  await user.click(button("Hide title"));
  await user.click(button("Cancel"));
  await waitFor(() => expect(button("Keep editing")).toHaveFocus());
  await user.click(button("Keep editing"));
  await waitFor(() => expect(body).toHaveFocus());
  expect(body).toHaveValue("");
  await user.keyboard("{Escape}");
  await user.click(button("Discard changes"));
  await waitFor(() => expect(button("Edit post")).toHaveFocus());
  await user.click(button("Edit post"));
  expect(field("Your post")).toHaveValue("Supper");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(button("Edit post")).toHaveFocus());
});

it("keeps an edited article title on Cancel until it is reverted", async () => {
  const user = open("writer");
  await user.type(field("Your post"), "Supper");
  await user.click(button("Write an article"));
  await user.type(field("Article title"), "At seven");
  await user.click(button("Publish article"));
  await user.click(button("Edit post"));
  const title = field("Article title");
  await user.type(title, "?");
  await user.click(button("Cancel"));
  expect(
    screen.getByRole("dialog", { name: "Discard changes?" }),
  ).toBeVisible();
  await waitFor(() => expect(button("Keep editing")).toHaveFocus());
  await user.keyboard("{Enter}");
  await waitFor(() => expect(title).toHaveFocus());
  expect(title).toHaveValue("At seven?");
  await user.keyboard("{Backspace}");
  expect(title).toHaveValue("At seven");
  await user.click(button("Cancel"));
  await waitFor(() => expect(button("Edit post")).toHaveFocus());
  expect(screen.queryByRole("dialog")).toBeNull();
});

it.each([
  ["story", 126],
  ["post", 3],
] as const)("guards %s edits on Escape and Cancel", async (page, id) => {
  const user = open(page, id);
  await user.type(field("Reply as Scout"), "At seven");
  await user.click(button("Post reply"));
  await user.click(button("Edit reply"));
  const edit = field("Edit reply");
  await user.paste(longReply);
  fireEvent.keyDown(edit, { key: "Escape", isComposing: true });
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.keyboard("{Escape}");
  await user.click(button("Keep editing"));
  await waitFor(() => expect(edit).toHaveFocus());
  expect(edit).toHaveValue("At seven" + longReply);
  await keepEditOnLogout(user);
  expect(edit).toHaveValue("At seven" + longReply);
  await user.click(button("Cancel"));
  await waitFor(() => expect(button("Keep editing")).toHaveFocus());
  await user.keyboard("{Escape}");
  await waitFor(() => expect(edit).toHaveFocus());
  expect(edit).toHaveValue("At seven" + longReply);
  await user.click(button("Cancel"));
  await user.click(button("Discard changes"));
  await waitFor(() => expect(button("Edit reply")).toHaveFocus());
  await user.click(button("Edit reply"));
  expect(field("Edit reply")).toHaveValue("At seven");
  await user.click(button("Cancel"));
  await waitFor(() => expect(button("Edit reply")).toHaveFocus());
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("rejects overlong writes before recording activity or clearing drafts", () => {
  const record = vi.fn();
  const post = {
    ...dispatches[0],
    replies: [
      { ...dispatches[0].replies[0], writerId: dispatches[0].writerId },
    ],
  };
  const { result } = renderHook(
    () =>
      useWriting(
        [post],
        record,
        post.replies[0].author,
        post.writerId,
        vi.fn(),
      ),
    { wrapper: Wrapper },
  );
  const thread = () =>
    result.current.discussion.forThread(result.current.posts[0]);
  act(() => {
    result.current.editPost({ body: longBody, title: "" });
    thread().onReply(longReply);
  });
  act(() => {
    result.current.publishPost();
    result.current.revisePost(post.id, { body: "New", title: longTitle });
    thread().submit();
    thread().onEditReply(0, longReply);
  });
  expect(record).not.toHaveBeenCalled();
  expect(result.current.draftPost.body).toBe(longBody);
  expect(thread().reply).toBe(longReply);
  expect(result.current.posts).toEqual([post]);
});

it.each([
  ["story", 126, "Theo"],
  ["post", 3, "Inez"],
] as const)(
  "keeps a %s response connected to its parent",
  async (page, id, author) => {
    const user = open(page, id);
    const fieldNode = field("Reply as Scout");
    const replyTo = button(`Reply to ${author}`);
    await user.click(replyTo);
    expect(fieldNode).toHaveFocus();
    expect(fieldNode).toHaveAccessibleDescription(
      new RegExp(`Replying to ${author}`),
    );
    await user.type(fieldNode, "Ask me again tomorrow.");
    await user.click(button("Clear reply recipient"));
    expect(fieldNode).toHaveValue("Ask me again tomorrow.");
    await user.click(replyTo);
    await user.click(button("Post reply"));
    expect(
      screen.queryByRole("button", { name: "Clear reply recipient" }),
    ).toBeNull();
    const context = screen.getByRole("link", {
      name: new RegExp(`Replying to ${author}`),
    });
    await user.click(context);
    expect(document.activeElement).toHaveAttribute(
      "id",
      replyTo.getAttribute("aria-describedby"),
    );
    expect(
      screen
        .getByText("Ask me again tomorrow.")
        .parentElement?.querySelector("time"),
    ).toHaveAttribute("datetime");
  },
);

it("links only participants with a writer destination", async () => {
  const user = open("story", 126);
  const thread = within(screen.getByRole("list", { name: "Reader replies" }));
  expect(thread.getAllByRole("link", { name: /View posts/ })).toHaveLength(2);
  expect(thread.getByRole("link", { name: "Noor View posts" })).toBeVisible();
  expect(thread.getByText("Inez").closest("a, button")).toBeNull();
  expect(thread.getByText("2m ago")).toBeVisible();
  await user.click(thread.getByRole("link", { name: "Theo View posts" }));
  expect(
    await screen.findByRole("heading", { name: "Theo", level: 2 }),
  ).toBeVisible();
});

it("removes the parent excerpt until its writer undoes deletion", async () => {
  const user = open("post", 3);
  const composer = field("Reply as Scout");
  await user.type(composer, "Tomorrow?");
  await user.click(button("Post reply"));
  expect(screen.getByText("Just now", { selector: "time" })).toBeVisible();
  await user.click(button("Reply to Scout"));
  await user.type(composer, "After lunch.");
  await user.click(button("Post reply"));
  await user.click(screen.getAllByRole("button", { name: "Delete reply" })[1]);
  expect(screen.getByText("Original reply deleted")).toBeVisible();
  expect(screen.queryByText("Tomorrow?")).toBeNull();
  await user.click(button("Undo"));
  await waitFor(() =>
    expect(screen.getByText("Tomorrow?", { selector: "p" })).toHaveFocus(),
  );
  expect(
    screen.getByRole("button", { name: /Replying to Scout/ }),
  ).toHaveTextContent("Tomorrow?");
});

it("records the parent ID and isolates the recipient by thread", () => {
  const record = vi.fn();
  const { result } = renderHook(
    () => useWriting(dispatches, record, "Inez", "writer-2", vi.fn()),
    { wrapper: Wrapper },
  );
  const thread = (index = 0) =>
    result.current.discussion.forThread(result.current.posts[index]);
  act(() => {
    thread().onRecipient(1);
    thread().onReply("I’ll drive.");
    thread().onEditReply(0, "Wrong writer");
  });
  expect(record).not.toHaveBeenCalled();
  expect(thread(1).parent).toBeUndefined();
  act(() => thread().submit());
  expect(record).toHaveBeenCalledWith({
    type: "reply.create",
    thread: { kind: "post", id: 3 },
    id: result.current.posts[0].replies[0].id,
    parentId: 1,
    text: "I’ll drive.",
  });
  expect(result.current.posts[0].replies[0]).toMatchObject({
    parentId: 1,
    writerId: "writer-2",
  });
  expect(result.current.posts[0].replies[0].createdAt).toBeTypeOf("number");
  expect(thread().parent).toBeUndefined();
});

it("publishes an article in the selected group and starts fresh on the profile", async () => {
  const user = open("writer");
  expect(destination()).toHaveDisplayValue("Your profile");
  await user.type(field("Your post"), "Our first meeting");
  await user.selectOptions(destination(), "flat-6");
  await user.click(button("Write an article"));
  await user.type(field("Article title"), "News from the flat");
  expect(destination()).toHaveDisplayValue("Flat 6");
  await user.click(button("Publish article"));
  const group = screen.getByRole("link", { name: "Posted in Flat 6" });
  expect(group.querySelector(".polity-seal")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await user.click(group);
  expect(
    await screen.findByRole("button", { name: "News from the flat" }),
  ).toBeVisible();
  await user.click(button("Home"));
  await user.click(button("Write a post"));
  expect(destination()).toHaveDisplayValue("Your profile");
});

it("resumes a profile draft when switching tabs inside a group", async () => {
  const user = open("group", "flat-6");
  await user.click(button("Write a post"));
  expect(destination()).toHaveDisplayValue("Flat 6");
  await user.selectOptions(destination(), "Your profile");
  await user.type(field("Your post"), "Saving this for later");
  await user.click(button("Motion"));
  await user.click(screen.getByRole("button", { name: /^Post\s*Draft$/ }));
  expect(destination()).toHaveDisplayValue("Your profile");
  expect(field("Your post")).toHaveValue("Saving this for later");
});

it("keeps a public group post in its feed without requiring a motion link", async () => {
  const user = open("group", "flat-6");
  await user.click(button("Write a post"));
  const body = field("Your post");
  await user.type(body, "Coffee at noon?");
  expect(button("Publish post")).toHaveAccessibleDescription(
    /Public in Flat 6/,
  );
  await user.click(button("Attach motion"));
  const links = screen.getByRole("group", {
    name: "Attach a motion or result",
  });
  expect(
    within(links).getByRole("button", { name: /Flat 6.*Motion № .*Open/ }),
  ).toBeVisible();
  expect(
    within(links).queryByRole("button", { name: /Lisbon NO FLAKING/ }),
  ).toBeNull();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(button("Attach motion")).toHaveFocus());
  await user.click(button("Motion"));
  await user.click(screen.getByRole("button", { name: /^Post\s*Draft$/ }));
  expect(field("Your post")).toHaveValue("Coffee at noon?");
  await user.click(button("Publish post"));
  await user.click(button("Edit post"));
  await user.click(button("Attach motion"));
  expect(
    screen.queryByRole("button", { name: /Lisbon NO FLAKING.*Motion №/ }),
  ).toBeNull();
  // Return to the text before the picker's focus recovery frame runs.
  fireEvent.click(button("Back to draft"));
  const editor = field("Your post");
  editor.focus();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  expect(editor).toHaveFocus();
  await user.keyboard(" My treat.");
  await user.click(button("Save changes"));
  await user.click(screen.getByRole("link", { name: "Posted in Flat 6" }));
  expect(
    await screen.findByRole("button", { name: /^Coffee at noon.*My treat/ }),
  ).toBeVisible();
});
it("finds a motion by words or number without publishing or losing the draft", async () => {
  const user = open("writer");
  await user.type(field("Your post"), "is this legally binding");
  await user.click(button("Attach motion"));
  const search = field("Search motions and results");
  await user.type(search, "no results for this");
  expect(screen.getByText(/No matches. Try/)).toBeVisible();
  await user.keyboard("{Enter}");
  await user.clear(search);
  await user.type(search, "#126 lisbon trip");
  await user.keyboard("{ArrowDown}{Enter}");
  expect(field("Your post")).toHaveValue("is this legally binding");
  expect(
    screen.getByRole("button", { name: /Change attachment № 126/ }),
  ).toBeVisible();
  expect(destination()).toHaveDisplayValue("Your profile");
  expect(button("Publish post")).toHaveAccessibleDescription(/Public as Scout/);
  expect(screen.getByRole("option", { name: "Flat 6" })).toBeDisabled();
  await user.selectOptions(destination(), "away-committee");
  expect(button("Publish post")).toHaveAccessibleDescription(
    /Public in .+ as Scout/,
  );
  await user.selectOptions(destination(), "Your profile");
  expect(
    screen.getByRole("button", { name: /Change attachment № 126/ }),
  ).toBeVisible();
  await user.click(button("Remove attachment"));
  expect(screen.getByRole("option", { name: "Flat 6" })).toBeEnabled();
  await waitFor(() => expect(button("Attach motion")).toHaveFocus());
  expect(field("Your post")).toHaveValue("is this legally binding");
});
