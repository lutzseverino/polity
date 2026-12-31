import { fireEvent, render, waitFor } from "@testing-library/react";
import { useRef, StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  groupSurroundings,
  openReading,
  returningReading,
  takeColumns,
} from "./readingTransition";
import { useReadingMotion, type ReadingEntry } from "./useReadingMotion";

function Reader({ entry }: { entry?: ReadingEntry }) {
  const scope = useRef<HTMLDivElement>(null);
  useReadingMotion(scope, entry);
  return (
    <div ref={scope}>
      <div className="group-credit">
        <a id="group-130" className="by" href="#group">
          <svg className="polity-seal" />
          Field Notes
        </a>
      </div>
      <main data-print-page="">
        <h2 data-print="headline">A morning edition</h2>
        <p data-print="paragraph">From the pitch.</p>
      </main>
    </div>
  );
}

function openArticle(reduced = false) {
  const preference = Object.assign(new EventTarget(), { matches: reduced });
  vi.stubGlobal("matchMedia", () => preference);
  const article = (
    <StrictMode>
      <Reader
        entry={{
          page: "post",
          headline: {
            top: 200,
            left: 150,
            fontSize: 24,
            height: 40,
            width: 220,
          },
        }}
      />
    </StrictMode>
  );
  const { getByRole, rerender, unmount } = render(article);
  const page = getByRole("main");
  const title = getByRole("heading");
  function expectClean() {
    expect(page).not.toHaveAttribute("data-printing");
    expect(title.style.transform).toBe("");
    expect(title.style.getPropertyValue("--ink-pass")).toBe("");
  }
  return {
    page,
    preference,
    expectClean,
    restore: () =>
      rerender(
        <StrictMode>
          <Reader />
        </StrictMode>,
      ),
    unmount,
  };
}

describe("reading entrances", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("returns from the visible detail to the restored link, then clears the ink on interruption", () => {
    const preference = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => preference);
    const { getByRole, unmount } = render(
      <main id="reading" data-page="story">
        <h2 data-print="headline">A morning edition</h2>
      </main>,
    );
    const heading = getByRole("heading");
    heading.style.fontSize = "48px";
    vi.spyOn(heading, "getBoundingClientRect").mockReturnValue(
      new DOMRect(320, 140, 540, 96),
    );
    const entry = returningReading(
      { page: "story", origin: { key: 3, id: "m1" } },
      3,
    );
    unmount();

    function Feed({ journey }: { journey?: ReadingEntry }) {
      const scope = useRef<HTMLDivElement>(null);
      useReadingMotion(scope, journey);
      return (
        <div ref={scope}>
          <article className="motion-article" id="m1">
            <div className="story-lead" data-preview="motion">
              <a
                href="#motion"
                data-preview-part="headline"
                className="headline"
              >
                A morning edition
              </a>
            </div>
          </article>
        </div>
      );
    }
    const feed = render(<Feed />);
    const link = feed.getByRole("link");
    link.style.fontSize = "48px";
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(
      new DOMRect(180, 400, 540, 96),
    );
    feed.rerender(<Feed journey={entry} />);
    expect(link.parentElement?.style.transform).toContain("140px, -260px");
    expect(link.style.getPropertyValue("--ink-pass")).not.toBe("");
    fireEvent.keyDown(link, { key: "Tab" });
    expect(link.parentElement?.style.transform).toBe("");
    expect(link.style.getPropertyValue("--ink-pass")).toBe("");
    expect(feed.getByRole("article")).not.toHaveAttribute("data-returning");
  });

  it("takes the article title and summary together, leaving the byline in place", () => {
    vi.stubGlobal("matchMedia", () =>
      Object.assign(new EventTarget(), { matches: false }),
    );
    function Stream({ journey }: { journey?: ReadingEntry }) {
      const scope = useRef<HTMLDivElement>(null);
      useReadingMotion(scope, journey);
      return (
        <div ref={scope}>
          <article className="backchat-post" id="dispatch-2">
            <span>Ada · Article</span>
            <div data-preview="article">
              <h2>
                <a href="#article">
                  <span data-preview-part="headline">Field notes</span>
                </a>
              </h2>
              <span data-preview-part="lead">Late again.</span>
            </div>
          </article>
        </div>
      );
    }
    const stream = render(<Stream />);
    const title = stream.getByText("Field notes");
    const lead = stream.getByText("Late again.");
    title.style.fontSize = "36px";
    vi.spyOn(title, "getBoundingClientRect").mockReturnValue(
      new DOMRect(80, 400, 320, 45),
    );
    vi.spyOn(lead, "getBoundingClientRect").mockReturnValue(
      new DOMRect(80, 460, 440, 64),
    );
    let entry: ReadingEntry | undefined;
    openReading("post", stream.getByRole("link"), 2, (visit) => {
      entry = visit;
    });
    expect(entry).toMatchObject({
      headline: { top: 400 },
      excerpt: { top: 460 },
      origin: { id: "dispatch-2" },
    });
    stream.rerender(
      <Stream
        journey={{
          page: "post",
          returning: "dispatch-2",
          headline: {
            left: 200,
            top: 100,
            fontSize: 36,
            width: 320,
            height: 45,
          },
        }}
      />,
    );
    const preview = lead.parentElement!;
    expect(preview).toContainElement(title);
    expect(preview.style.transform).toContain("120px, -300px");
    expect(stream.getByRole("article").style.transform).toBe("");
    fireEvent.wheel(window);
    expect(preview.style.transform).toBe("");
  });

  it("moves the correspondence paper in both directions without separating the sticker or copy", () => {
    const preference = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => preference);
    function Letter({ entry }: { entry?: ReadingEntry }) {
      const scope = useRef<HTMLDivElement>(null);
      useReadingMotion(scope, entry);
      return (
        <div ref={scope}>
          <main data-print-page="" id="reading" data-page="post">
            <article id="dispatch-6" className="backchat-post">
              <div className="correspondence" data-preview="letter">
                <a className="post-excerpt" href="#letter">
                  <svg className="reaction-sticker" />
                  <span className="letter-copy">From the pitch.</span>
                </a>
              </div>
            </article>
          </main>
        </div>
      );
    }
    const { getByRole, rerender } = render(<Letter />);
    const link = getByRole("link");
    const sheet = link.parentElement!;
    const bounds = vi.spyOn(sheet, "getBoundingClientRect");
    const feed = new DOMRect(80, 400, 480, 200);
    const detail = new DOMRect(200, 100, 480, 200);
    bounds.mockReturnValue(feed);
    let visit: ReadingEntry | undefined;
    openReading("post", link, 2, (entry) => {
      visit = entry;
    });
    function expectPaper(offset: string) {
      expect(sheet.style.transform).toContain(offset);
      expect(sheet.style.getPropertyValue("--ink-pass")).not.toBe("");
      expect(sheet.querySelector("[style]")).toBeNull();
      fireEvent.wheel(window);
      expect(sheet.style.transform).toBe("");
      expect(sheet.style.getPropertyValue("--ink-pass")).toBe("");
    }
    bounds.mockReturnValue(detail);
    rerender(<Letter entry={visit} />);
    expectPaper("-120px, 300px");
    const back = returningReading(visit, 2);
    bounds.mockReturnValue(feed);
    rerender(<Letter entry={back} />);
    expectPaper("120px, -300px");
  });

  it("returns to the matching row without transforming the seal", () => {
    const preference = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => preference);
    const { getByRole, rerender } = render(<Reader />);
    const link = getByRole("link");
    let visit: ReadingEntry | undefined;
    openReading("group", link, 3, (entry) => {
      visit = entry;
    });
    expect(returningReading(visit, 4)).toBeUndefined();
    preference.matches = true;
    expect(returningReading(visit, 3)).toBeUndefined();
    preference.matches = false;
    rerender(<Reader entry={returningReading(visit, 3)} />);
    expect(link.style.transform).toContain("-36px");
    expect(link.querySelector("svg")?.style.transform).toBe("");
    fireEvent.wheel(window);
    expect(link.style.transform).toBe("");
  });
  it("leaves static text after the real timeline completes", async () => {
    const { page, expectClean } = openArticle();
    expect(page).toHaveAttribute("data-printing");
    expect(page.querySelector("h2")?.style.transform).toContain("150px, 200px");
    expect(page.querySelector("p")?.style.transform).toBe("");
    await waitFor(expectClean, { timeout: 2500 });
  });
  it("does not start for reduced motion", () =>
    openArticle(true).expectClean());
  for (const interrupt of [
    "pointer",
    "key",
    "preference",
    "restore",
    "unmount",
  ]) {
    it("cleans up on " + interrupt, () => {
      const { page, preference, restore, unmount, expectClean } = openArticle();
      expect(page).toHaveAttribute("data-printing");
      switch (interrupt) {
        case "key":
          fireEvent.keyDown(page, { key: "Tab" });
          break;
        case "pointer":
          fireEvent.pointerDown(page);
          break;
        case "preference":
          preference.matches = true;
          preference.dispatchEvent(new Event("change"));
          break;
        case "restore":
          restore();
          break;
        case "unmount":
          unmount();
          break;
      }
      expectClean();
    });
  }

  it.each(["story", "decision"] as const)(
    "carries the surrounding group feed away and back for a %s",
    (page) => {
      vi.stubGlobal("matchMedia", () => ({ matches: false }));
      const { getByRole } = render(
        <main className="destination" data-page="group">
          <div className="story-nav">
            <button>Back</button>
          </div>
          <section className="edition-group">
            <header>Field Notes</header>
            <nav className="group-sections" data-pinned="">
              Votes
            </nav>
            <div className="group-preview" data-preview="motion">
              <a href="#motion" id="motion-1">
                <span data-preview-part="headline">A morning edition</span>
              </a>
            </div>
          </section>
        </main>,
      );
      const link = getByRole("link");
      vi.spyOn(
        getByRole("navigation"),
        "getBoundingClientRect",
      ).mockReturnValue(new DOMRect(30, 44, 320, 44));
      vi.spyOn(
        link.querySelector("span")!,
        "getBoundingClientRect",
      ).mockReturnValue(new DOMRect(30, 200, 320, 48));
      let visit: ReadingEntry | undefined;
      openReading(page, link, 2, (entry) => {
        visit = entry;
      });
      expect(visit?.headline?.top).toBe(200);
      const forward = takeColumns(visit!);
      expect(forward).toHaveTextContent("Field Notes");
      expect(forward?.querySelector(".story-nav")).toBeNull();
      expect(
        forward?.querySelector<HTMLElement>(".destination")?.style.clipPath,
      ).toBe("inset(88px 0px 0px)");
      expect(forward?.querySelector("[data-lift]")).toHaveTextContent(
        "A morning edition",
      );
      expect(forward?.querySelector("[id], [href]")).toBeNull();

      const banner = document.querySelector("header")!;
      const preview = document.querySelector<HTMLElement>(".group-preview")!;
      vi.spyOn(banner, "getBoundingClientRect").mockReturnValue(
        new DOMRect(30, 30, 320, 100),
      );
      expect(groupSurroundings(preview)).toEqual([banner]);
      expect(
        takeColumns({ page, returning: link.id, headline: visit?.headline }),
      ).toBeUndefined();
    },
  );

  it("keeps the visible story but skips the rail and rows behind phone navigation on exit", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const { getByRole, getAllByRole } = render(
      <div>
        <nav className="phone-nav" />
        <div className="columns">
          <main>
            <article className="motion-article" id="motion-1">
              <div className="story-lead" data-preview="motion">
                <a
                  className="headline"
                  data-preview-part="headline"
                  href="#vote"
                >
                  Open story
                </a>
              </div>
            </article>
            <article className="motion-article">
              <span>Next story</span>
            </article>
          </main>
          <aside>
            <span>Offscreen rail</span>
          </aside>
        </div>
      </div>,
    );
    function place(el: Element, top: number, height: number) {
      vi.spyOn(el, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, top, 390, height),
      );
    }
    const link = getByRole("link");
    place(getByRole("navigation"), 600, 60);
    place(getByRole("main"), 0, 900);
    place(link, 100, 50);
    place(getAllByRole("article")[0], 30, 570);
    place(getAllByRole("article")[1], 600, 300);
    place(getByRole("complementary"), 900, 800);
    let layer: HTMLElement | undefined;
    openReading("story", link, 1, (entry) => {
      layer = takeColumns(entry);
    });
    expect(layer).toHaveTextContent("Open story");
    expect(layer).not.toHaveTextContent("Next story");
    expect(layer).not.toHaveTextContent("Offscreen rail");
    expect(layer?.querySelector("aside")?.style.height).toBe("800px");
  });
});
