import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, it, expect, vi } from "vitest";
import { useCommunity } from "../hooks/useCommunity";
import type { CommunityService, EditionData } from "../model/community";
import { blank } from "../model/ballot";
import { openMotion, startProposal } from "../model/proposal";
import type { EditionLocation, EditionNavigation } from "../model/navigation";
import { ExtraEdition, LoadedEdition } from "./ExtraEdition";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });
function Wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}
const navigation: EditionNavigation = {
  read: () => undefined,
  href: ({ page, id }) => `/${page}/${id}`,
  write: vi.fn(),
  listen: () => () => {},
  back: vi.fn(),
  go: vi.fn(),
};

function setup(name = "Scout") {
  const motion = openMotion(
    { ...startProposal("Make breakfast together"), group: "Lanterns" },
    "Lou",
    812,
    { groupId: "club-42", members: ["Lou"] },
  );
  const data: EditionData = {
    name,
    profiles: { "": blank(), Scout: blank("scout") },
    stories: [
      {
        ...motion,
        shareable: true,
        replies: [
          { id: 234, createdAt: Date.now(), author: "Lou", text: "Saturday?" },
        ],
      },
    ],
    posts: [
      {
        id: 922,
        writerId: "user-45",
        author: "Lou",
        body: "Sunday works.",
        title: "Dates",
        likes: 0,
        replies: [],
        createdAt: Date.now(),
        shareable: true,
      },
    ],
  };
  const service = {
    load: vi.fn<CommunityService["load"]>().mockResolvedValue(data),
    record: vi.fn<CommunityService["record"]>().mockResolvedValue(undefined),
    publish: vi.fn<CommunityService["publish"]>(),
    vote: vi.fn<CommunityService["vote"]>(),
  };
  return { data, service };
}

it("keeps the result on the ballot until the member reads and shares the decision", async () => {
  const user = userEvent.setup();
  render(<ExtraEdition navigation={navigation} />, { wrapper: Wrapper });
  const click = async (name: string) =>
    user.click(await screen.findByRole("button", { name }));

  expect(screen.queryByRole("button", { name: /Break the tie/ })).toBeNull();
  await click("Log in");
  await click("Log in as Mina");
  await click("Cast your vote");
  const ballot = within(await screen.findByRole("dialog"));
  const motion = ballot.getByText("Stop calling the sofa a spare room.");
  await click("Vote nay");
  await click("Cast final vote · Nay");
  expect(await ballot.findByText("Motion rejected")).toBeVisible();
  expect(motion).toBeVisible();
  expect(ballot.getByText(/You voted nay/)).toBeVisible();
  expect(ballot.getByText("2 aye, 3 nay")).toBeInTheDocument();
  expect(
    ballot.queryByRole("button", { name: /clipping|copy result/i }),
  ).toBeNull();

  await click("Read the result");
  expect(await screen.findByText("5 of 5 members voted")).toBeVisible();
  await user.click(screen.getByText("Roll call · Members only"));
  const roll = screen
    .getByText("Individual votes stay out of shared results.")
    .closest("details")!;
  expect(within(roll).getByText("Mina")).toBeVisible();
  expect(within(roll).getByText("Kit")).toBeVisible();
  await click("Share result");
  const share = within(await screen.findByRole("dialog"));
  expect(
    share.getByRole("button", { name: "Save clipping as PNG" }),
  ).toBeVisible();
  expect(share.getByRole("button", { name: "Copy result" })).toBeVisible();
  expect(share.queryByText(/Mina|Kit|Lou|Theo|Sal/)).toBeNull();
  const copy = share.getByLabelText("Copy result text");
  expect(copy).toHaveValue(
    "Polity • Flat 6\nStop calling the sofa a spare room.\nRejected · 2 aye, 3 nay. Demo vote.",
  );
});

describe("edition service", () => {
  it("keeps live membership requests separate from demo signup", async () => {
    const { data, service } = setup("");
    const user = userEvent.setup();
    render(
      <LoadedEdition
        initial={data}
        navigation={{
          ...navigation,
          read: () => ({
            section: "Home",
            g: "",
            page: "group",
            id: "club-42",
          }),
        }}
        service={service}
        accountLink={<a href="/account">My account</a>}
      />,
      { wrapper: Wrapper },
    );
    await user.click(
      await screen.findByRole("button", { name: "Sign up to join" }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("link", { name: "My account" })).toBeVisible();
    expect(dialog.queryByLabelText("Pen name")).toBeNull();
    expect(service.record).not.toHaveBeenCalled();
  });
  it("reads stories, links and polls from the supplied edition", async () => {
    const { data, service } = setup();
    const user = userEvent.setup();
    render(
      <LoadedEdition
        initial={data}
        navigation={navigation}
        service={service}
      />,
      {
        wrapper: Wrapper,
      },
    );
    expect(
      await screen.findByRole("link", { name: /Make breakfast together/ }),
    ).toHaveAttribute("href", "/story/812");
    expect(screen.getAllByRole("link", { name: /Dates/ })[0]).toHaveAttribute(
      "href",
      "/post/922",
    );
    expect(screen.queryByText(/Whoever cancels last/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "For" }));
    expect(service.record.mock.calls[0][0].activity).toEqual({
      type: "opinion",
      id: 812,
      side: "Aye",
      question: "motion",
    });
  });
  it("renders an empty publication without falling back to demo content", async () => {
    const { service, data } = setup();
    render(
      <LoadedEdition
        navigation={navigation}
        service={service}
        initial={{ ...data, stories: [], posts: [] }}
      />,
      { wrapper: Wrapper },
    );
    expect(await screen.findByText("No stories yet.")).toBeVisible();
  });
  it("keeps an edit and undo behind the same failed create until retried", async () => {
    const { service, data } = setup();
    service.record.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useCommunity(data, service), {
      wrapper: Wrapper,
    });
    act(() => result.current.editPost({ body: "Sunday", title: "" }));
    act(() => {
      result.current.publishPost();
    });
    await waitFor(() => expect(result.current.syncStatus).toBe("failed"));
    const post = result.current.posts[0];
    act(() =>
      result.current.revisePost(post.id, { body: "Saturday", title: "" }),
    );
    act(() => result.current.deletePost(result.current.posts[0]));
    act(() => result.current.undo?.restore());
    expect(service.record).toHaveBeenCalledTimes(1);
    await act(() => result.current.retry());
    expect(service.record.mock.calls[0][0]).toEqual(
      service.record.mock.calls[1][0],
    );
    expect(
      service.record.mock.calls.slice(1).map(([req]) => req.activity.type),
    ).toEqual(["post.create", "post.edit", "post.delete", "post.restore"]);
    expect(result.current.posts[0]).toMatchObject({
      id: 923,
      body: "Saturday",
    });
  });
  it("uses distinct reply IDs and cancels outstanding changes on unmount", async () => {
    const { service, data } = setup();
    service.record.mockReturnValue(new Promise(() => {}));
    const { result, unmount } = renderHook(() => useCommunity(data, service), {
      wrapper: Wrapper,
    });
    const thread = () =>
      result.current.motionDiscussion(result.current.stories[0]);
    act(() => thread().onReply("Count me in."));
    act(() => thread().submit());
    const [request, signal] = service.record.mock.calls[0];
    expect(request.activity).toEqual({
      type: "reply.create",
      thread: { kind: "motion", id: 812 },
      id: result.current.stories[0].replies[0].id,
      text: "Count me in.",
    });
    expect(result.current.stories[0].replies[0].id).toBeGreaterThan(234);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});

describe("signed-out reading", () => {
  function read(location: Partial<EditionLocation> = {}) {
    render(
      <ExtraEdition
        navigation={{
          ...navigation,
          read: () => ({ section: "Home", g: "", ...location }),
        }}
      />,
      { wrapper: Wrapper },
    );
    return userEvent.setup();
  }

  async function expectSignup() {
    const signup = within(await screen.findByRole("dialog"));
    expect(await signup.findByLabelText("Pen name")).toBeVisible();
    expect(
      signup.getByRole("button", { name: "Create demo account" }),
    ).toBeVisible();
  }

  it.each(["writer", "write"] as const)(
    "opens signup for a direct %s link without exposing a draft form",
    async (page) => {
      read({ page });
      await expectSignup();
      expect(
        screen.queryByRole("textbox", { name: "Your post", hidden: true }),
      ).toBeNull();
      expect(
        screen.queryByRole("button", { name: "Review draft", hidden: true }),
      ).toBeNull();
    },
  );

  it.each(["Following", "Saved"] as const)(
    "opens signup for a direct link to %s",
    async (section) => {
      read({ section });
      await expectSignup();
    },
  );

  it.each([
    "Following",
    "Saved",
    "Write a post",
    "Save motion 126",
    "Follow Flat 6",
  ])("asks readers to sign up when they choose %s", async (name) => {
    const user = read();
    await user.click(screen.getByRole("button", { name }));
    await expectSignup();
  });

  it.each([
    ["story", 126],
    ["post", 3],
  ] as const)(
    "shows the %s discussion but requires signup to reply",
    async (page, id) => {
      const user = read({ page, id });
      expect(
        screen.getByRole("list", {
          name: page === "story" ? "Reader replies" : "Post replies",
        }),
      ).toBeVisible();
      expect(screen.queryByRole("textbox", { name: /^Reply as/ })).toBeNull();
      await user.click(
        screen.getByRole("button", { name: "Sign up to reply" }),
      );
      await expectSignup();
    },
  );

  it("requires signup to reply to a particular reader", async () => {
    const user = read({ page: "story", id: 126 });
    await user.click(screen.getByRole("button", { name: "Reply to Theo" }));
    await expectSignup();
  });

  it("requires signup before editing the group flag", async () => {
    const user = read({ page: "group", id: "flat-6" });
    await user.click(
      screen.getByRole("button", { name: "Try a flag design for Flat 6" }),
    );
    await expectSignup();
    expect(screen.queryByRole("button", { name: "Use flag" })).toBeNull();
  });

  it.each(["For", "Follow Lou", /^Like\s*0$/, /^Save post ·/])(
    "offers an account link for %s without recording a guest action",
    async (name) => {
      const { data, service } = setup("");
      const user = userEvent.setup();
      render(
        <LoadedEdition
          initial={data}
          service={service}
          navigation={navigation}
          accountLink={<a href="/account">My account</a>}
        />,
        { wrapper: Wrapper },
      );
      const action = await screen.findByRole("button", { name });
      await user.click(action);
      const dialog = within(await screen.findByRole("dialog"));
      expect(dialog.getByRole("link", { name: "My account" })).toBeVisible();
      expect(action).toHaveAttribute("aria-pressed", "false");
      expect(service.record).not.toHaveBeenCalled();
    },
  );
});

describe("phone navigation", () => {
  beforeEach(() => {
    const width = window.innerWidth;
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) =>
      Object.defineProperty(matchMedia(query), "matches", {
        value: query === "(max-width: 767px)" || query === "(max-width: 950px)",
      });
    window.innerWidth = 390;
    return () => {
      window.innerWidth = width;
      window.matchMedia = matchMedia;
    };
  });

  it("places the only Home writing entry in the centre of the bottom bar", async () => {
    render(<ExtraEdition navigation={navigation} />, { wrapper: Wrapper });
    const bar = within(screen.getByRole("navigation", { name: "Sections" }));
    const create = bar.getByRole("button", { name: "Create a post or motion" });
    expect(bar.getAllByRole("button")[2]).toBe(create);
    expect(create).toHaveTextContent("Create");
    expect(
      screen.queryByRole("group", { name: "What are you writing?" }),
    ).toBeNull();
    await userEvent.setup().click(create);
    expect(await screen.findByLabelText("Pen name")).toBeVisible();
  });

  it("offers both guest actions from the phone account button", async () => {
    const user = userEvent.setup();
    render(<ExtraEdition navigation={navigation} />, { wrapper: Wrapper });
    const masthead = within(screen.getByRole("banner"));
    const account = await masthead.findByRole("button", {
      name: "Account · Log in or sign up",
    });
    expect(masthead.queryByRole("button", { name: "Log in" })).toBeNull();
    expect(masthead.queryByRole("button", { name: "Sign up" })).toBeNull();
    await user.click(account);
    const sheet = within(await screen.findByRole("dialog"));
    expect(sheet.getByRole("button", { name: "Log in" })).toBeVisible();
    await user.click(sheet.getByRole("button", { name: "Sign up" }));
    expect(await screen.findByLabelText("Pen name")).toBeVisible();
  });
});

it("lists every public group once and searches names and charter descriptions", async () => {
  const user = userEvent.setup();
  render(<ExtraEdition navigation={navigation} />, { wrapper: Wrapper });
  const index = within(screen.getByRole("navigation", { name: "Sections" }));
  await user.click(index.getByRole("link", { name: "All groups" }));
  const directory = within(screen.getByRole("region", { name: "All groups" }));
  expect(directory.getAllByRole("link")).toHaveLength(5);
  expect(
    directory.getByRole("link", { name: /Lisbon NO FLAKING/ }),
  ).toHaveAttribute("href", "/group/away-committee");
  const field = directory.getByRole("searchbox", { name: "Search groups" });
  await user.type(field, "  FOOTBALL ");
  expect(directory.getAllByRole("link")).toHaveLength(1);
  expect(
    directory.getByRole("link", { name: /Expected Regrets FC/ }),
  ).toHaveTextContent("1 decision");
  await user.type(field, "film");
  await user.click(directory.getByRole("button", { name: "Clear search" }));
  expect(field).toHaveFocus();
  await user.type(field, "flat");
  await user.click(directory.getByRole("link", { name: /Flat 6/ }));
  expect(
    screen.getByRole("heading", { name: "Flat 6", level: 2 }),
  ).toBeVisible();
});

it("restores each reader comparison on Back from a motion", async () => {
  const user = userEvent.setup();
  const votes: EditionLocation = {
    section: "Home",
    g: "",
    page: "group",
    id: "night-screen",
    groupView: "votes",
  };
  let current = votes;
  let restore: (entry: EditionLocation) => void;
  const history: EditionNavigation = {
    ...navigation,
    read: () => current,
    write: (entry) => {
      current = entry;
    },
    listen: (listener) => {
      restore = listener;
      return () => {};
    },
    back: () => {
      current = votes;
      restore(votes);
    },
  };
  const edition = <ExtraEdition navigation={history} includeCommunities />;
  const { unmount } = render(edition, { wrapper: Wrapper });
  const summaries = () => screen.getAllByText("Compare reader opinion");
  const comparisons = () => screen.getAllByText(/readers are for it\./);
  const back = screen.getByRole("button", { name: "Back" });
  async function visitMotion() {
    await user.click(screen.getByRole("link", { name: /^Pay for captions/ }));
    await screen.findByRole("heading", { name: "Discussion" });
    expect(screen.getByRole("button", { name: "Back" })).toBe(back);
    await user.click(back);
    await screen.findByRole("region", { name: "Open motions" });
    expect(screen.getByRole("button", { name: "Back" })).toBe(back);
  }
  await user.click(summaries()[0]);
  await visitMotion();
  expect(comparisons()[0]).toBeVisible();
  expect(comparisons()[1]).not.toBeVisible();

  await user.click(summaries()[0]);
  await user.click(summaries()[1]);
  await visitMotion();
  expect(comparisons()[0]).not.toBeVisible();
  expect(comparisons()[1]).toBeVisible();

  unmount();
  render(edition, { wrapper: Wrapper });
  expect(comparisons()[1]).not.toBeVisible();
});

it("distinguishes the citizen vote from both co-op duties in the feed", async () => {
  render(
    <ExtraEdition
      navigation={{
        ...navigation,
        read: () => ({ section: "Home", g: "", page: "group", id: "spoke" }),
      }}
      includeCommunities
    />,
    { wrapper: Wrapper },
  );
  expect(screen.getByText("1,847 citizens").parentElement).toHaveTextContent(
    "1,847 citizens vote on rules. One vote each.",
  );
  expect(
    screen.getByRole("link", { name: /Nell\s+Opening mechanic/ }),
  ).toBeVisible();
  const link = screen.getByRole("link", { name: /Ari\s+Loan mechanic/ });
  await userEvent.setup().click(link);
  expect(document.getElementById("office-loan-mechanic")).toHaveFocus();
});

it("opens and focuses a public office, including a second search within Government", async () => {
  const user = userEvent.setup();
  render(<ExtraEdition navigation={navigation} includeCommunities />, {
    wrapper: Wrapper,
  });
  async function findOffice(term: string, label: RegExp, target: string) {
    await user.click(
      screen.getByRole("button", { name: "Search motions, groups and posts" }),
    );
    const search = within(await screen.findByRole("dialog"));
    await user.type(search.getByLabelText("Search Polity"), term);
    await user.click(search.getByRole("button", { name: label }));
    await waitFor(() => expect(document.getElementById(target)).toHaveFocus());
  }
  await findOffice("Finn", /Finn · Treasurer/, "office-treasurer");
  await user.click(
    screen.getByRole("button", { name: "Next seat in Screening council" }),
  );
  expect(document.getElementById("office-secretary")).toBeInTheDocument();
  await findOffice("Treasurer", /Finn · Treasurer/, "office-treasurer");
  await findOffice("Ombud", /Zoe · Ombud/, "office-ombud");
});

it("opens a public Government link on its named seat without a search dialog", () => {
  render(
    <ExtraEdition
      navigation={{
        ...navigation,
        read: () => ({
          section: "Home",
          g: "",
          page: "group",
          id: "night-screen",
          groupView: "government",
          office: "treasurer",
        }),
      }}
      includeCommunities
    />,
    { wrapper: Wrapper },
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.getElementById("office-treasurer")).toHaveFocus();
});

it("previews a group flag, keeps a saved choice and discards an unfinished change", async () => {
  const user = userEvent.setup();
  render(
    <ExtraEdition
      includeCommunities
      navigation={{
        ...navigation,
        read: () => ({ section: "Home", g: "", page: "group", id: "flat-6" }),
      }}
    />,
    { wrapper: Wrapper },
  );
  await user.click(screen.getByRole("button", { name: "Log in" }));
  await user.click(
    await screen.findByRole("button", { name: "Log in as Mina" }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const flag = screen.getByRole("button", {
    name: "Try a flag design for Flat 6",
  });
  await user.click(flag);
  const design = within(await screen.findByRole("dialog"));
  await user.click(design.getByRole("radio", { name: "Rounded" }));
  await user.click(design.getByRole("radio", { name: "Blue" }));
  await user.click(design.getByRole("button", { name: "Use flag" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(flag);
  await user.click(await screen.findByRole("button", { name: "Reset" }));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(flag);
  expect(await screen.findByRole("radio", { name: "Rounded" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Blue" })).toBeChecked();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(screen.getByRole("button", { name: "Mina" }));
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  await user.click(await screen.findByRole("button", { name: "Log in" }));
  await user.click(
    await screen.findByRole("button", { name: "Log in as Finn" }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(screen.getAllByRole("link", { name: "All groups" })[0]);
  await user.click(await screen.findByRole("link", { name: /Flat 6/ }));
  await user.click(
    await screen.findByRole("button", { name: "Try a flag design for Flat 6" }),
  );
  expect(await screen.findByRole("radio", { name: "Blue" })).not.toBeChecked();
});

async function openSocietyGovernment(viewer: string) {
  const user = userEvent.setup();
  render(
    <ExtraEdition
      navigation={{
        ...navigation,
        read: () => ({
          section: "Home",
          g: "",
          page: "group",
          id: "night-screen",
          groupView: "government",
        }),
      }}
      includeCommunities
    />,
    { wrapper: Wrapper },
  );
  const click = async (name: string) =>
    user.click(await screen.findByRole("button", { name }));
  await click("Log in");
  await click(`Log in as ${viewer}`);
  return { user, click };
}

it("keeps the electorate and deadline in the ballot heading when moving to the next vote", async () => {
  const { click, user } = await openSocietyGovernment("Finn");
  await click("Vote on № 133");
  expect(
    await screen.findByRole("dialog", { name: "Council vote 9h left" }),
  ).toBeVisible();
  await click("Vote aye");
  await click("Cast final vote · Aye");
  await user.click(await screen.findByRole("button", { name: /Next ballot/ }));
  const ballot = await screen.findByRole("dialog", {
    name: "Citizen vote 17h left",
  });
  expect(
    within(ballot).getByRole("button", { name: "Cast final vote" }),
  ).toBeDisabled();
});

it("offers a sitting councillor the option to stand again", async () => {
  const { click, user } = await openSocietyGovernment("Finn");
  await user.click(screen.getByRole("link", { name: /^Screening council/ }));
  await click("Stand again");
  expect(await screen.findByText("Nomination of Finn")).toBeVisible();
});

it("names the chosen electorate when reviewing and filing a motion", async () => {
  const { click, user } = await openSocietyGovernment("Nia");
  await click("Propose a rule");
  await click("Give me an idea");
  await click("Review draft");
  const review = await screen.findByRole("button", {
    name: "Review who votes",
  });
  expect(review).toHaveAccessibleDescription(/for a citizen vote/);
  expect(screen.getByText(/chat poll or a citizen vote/)).toBeVisible();
  await user.click(review);
  expect(
    await screen.findByText(/Filing opens the citizen vote/),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: /^Screening council/ }));
  expect(await screen.findByText(/opens a council vote/)).toBeVisible();
  await click("Start a new group");
  expect(await screen.findByText(/Filing opens the member vote/)).toBeVisible();
});

it("resumes a council nomination after changing tabs and warns before logout", async () => {
  const { click, user } = await openSocietyGovernment("Nia");
  await user.click(screen.getByRole("link", { name: /^Screening council/ }));
  await click("Stand for council");
  const prompt = "What would you bring to the screening programme?";
  await user.type(await screen.findByLabelText(prompt), "Piano");
  await user.click(screen.getByRole("link", { name: "Record" }));
  await user.click(screen.getByRole("link", { name: "Government" }));
  await user.click(screen.getByRole("link", { name: /^Screening council/ }));
  await click("Continue nomination");
  expect(screen.getByLabelText(prompt)).toHaveValue("Piano");
  await click("Keep draft");
  expect(
    window.dispatchEvent(new Event("beforeunload", { cancelable: true })),
  ).toBe(false);
  await click("Nia");
  await click("Log out");
  expect(
    await screen.findByRole("button", { name: "Discard and log out" }),
  ).toBeVisible();
  await click("Stay logged in");
  await click("Continue nomination");
  await click("Discard draft");
  await click("Keep editing");
  expect(screen.getByLabelText(prompt)).toHaveValue("Piano");
  await click("Discard draft");
  await click("Confirm discard");
  expect(
    await screen.findByRole("button", { name: "Stand for council" }),
  ).toBeVisible();
});

it("revalidates the edition from the masthead and keeps the last issue after a failed refresh", async () => {
  const user = userEvent.setup();
  const { service, data } = setup();
  render(
    <LoadedEdition initial={data} navigation={navigation} service={service} />,
    {
      wrapper: Wrapper,
    },
  );
  const logo = await screen.findByRole("button", {
    name: "Polity home, refresh edition",
  });
  service.load.mockResolvedValueOnce({
    ...data,
    stories: data.stories.map((story) => ({
      ...story,
      title: "Return the spare keys",
    })),
  });
  await user.click(logo);
  expect(
    await screen.findByRole("link", { name: /Return the spare keys/ }),
  ).toBeVisible();
  expect(await screen.findByText("Edition refreshed.")).toHaveClass("sr-only");
  service.load.mockRejectedValueOnce(new Error("offline"));
  await user.click(logo);
  expect(await screen.findByText(/Couldn’t refresh/)).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /Return the spare keys/ }),
  ).toBeVisible();
});

it("never overwrites a newer reader action with an in-flight edition", async () => {
  const { service, data } = setup();
  const { result } = renderHook(() => useCommunity(data, service), {
    wrapper: Wrapper,
  });
  let resolve: (edition: EditionData) => void = () => {};
  service.load.mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  const pending = result.current.reload(service);
  act(() => result.current.take(data.stories[0], "Aye"));
  expect(service.load.mock.calls[0][0].aborted).toBe(true);
  await act(async () => {
    resolve(data);
    await pending;
  });
  expect(result.current.me.takes[812]).toBe("Aye");
});

it("keeps keyboard focus on a surviving Saved entry and then on Back to Home", async () => {
  const { data, service } = setup();
  data.profiles.Scout.saved = [812];
  data.profiles.Scout.savedPosts = [922];
  const user = userEvent.setup();
  render(
    <LoadedEdition
      initial={data}
      navigation={{
        ...navigation,
        read: () => ({ section: "Saved", g: "" }),
      }}
      service={service}
    />,
    { wrapper: Wrapper },
  );
  const motion = await screen.findByRole("button", {
    name: "Saved motion 812",
  });
  motion.focus();
  await user.keyboard("{Enter}");
  expect(await screen.findByText("Removed from Saved")).toHaveAttribute(
    "role",
    "status",
  );
  await waitFor(() =>
    expect(document.getElementById("post-922")).toHaveFocus(),
  );
  await user.click(screen.getByRole("button", { name: /^Saved post ·/ }));
  const back = await screen.findByRole("button", { name: "Back to Home" });
  await waitFor(() => expect(back).toHaveFocus());
});

it("announces both save states on group motions", async () => {
  const { data, service } = setup();
  const user = userEvent.setup();
  render(
    <LoadedEdition
      initial={data}
      navigation={{
        ...navigation,
        read: () => ({ section: "Home", g: "", page: "group", id: "club-42" }),
      }}
      service={service}
    />,
    { wrapper: Wrapper },
  );
  const save = await screen.findByRole("button", { name: "Save motion 812" });
  await user.click(save);
  expect(await screen.findByText("Saved for later")).toHaveAttribute(
    "role",
    "status",
  );
  await user.click(save);
  expect(await screen.findByText("Removed from Saved")).toHaveAttribute(
    "role",
    "status",
  );
  expect(save).toHaveFocus();
});
