import type { EditionLocation } from "@/features/read-edition";
const sections = {
  home: "Home",
  posts: "Posts",
  articles: "Articles",
  motions: "Motions",
  open: "Open votes",
  results: "Results",
  following: "Following",
  saved: "Saved",
} as const;
export function readEditionLocation(search: string): EditionLocation {
  const parameters = new URLSearchParams(search);
  const key = parameters.get("section") ?? "home";
  const section = Object.hasOwn(sections, key)
    ? sections[key as keyof typeof sections]
    : "Home";
  const location = { section, g: "" };
  if (parameters.has("backchat")) return { ...location, page: "backchat" };
  if (parameters.has("groups")) return { ...location, page: "groups" };
  if (parameters.has("desk")) return { ...location, page: "desk" };
  if (parameters.has("write")) return { ...location, page: "writer" };
  if (parameters.has("new")) return { ...location, page: "write" };
  for (const [key, page] of [
    ["motion", "story"],
    ["decision", "decision"],
    ["post", "post"],
    ["author", "author"],
    ["replies", "reply"],
    ["group", "group"],
  ] as const) {
    const value = parameters.get(key);
    const view = parameters.get("view");
    if (
      page === "group" &&
      value &&
      /^[a-z]/.test(value) &&
      (view === "government" || view === "votes" || view === "record")
    ) {
      const office = parameters.get("office");
      if (view === "government") {
        const mapTarget = parameters.get("branch") || undefined;
        return {
          ...location,
          page,
          id: value,
          groupView: view,
          mapTarget,
          office: office || undefined,
        };
      }
      return { ...location, page, id: value, groupView: view };
    }
    // Keep supporting numeric links shared from older editions.
    if (
      (page === "author" || page === "group") &&
      value &&
      /^[a-z]/.test(value)
    )
      return { ...location, page, id: value };
    const id = Number(value);
    if (Number.isSafeInteger(id) && id > 0) {
      if (page === "post" && (view === "replies" || view === "reply"))
        return { ...location, page, id, postView: view };
      const comment = parameters.get("comment");
      if (
        (page === "reply" || page === "post") &&
        comment &&
        Number.isSafeInteger(Number(comment))
      )
        return { ...location, page, id, replyId: Number(comment) };
      return { ...location, page, id };
    }
  }
  return location;
}
export function editionSearch({
  section,
  page,
  id,
  replyId,
  localSession,
  localReply,
  postView,
  groupView,
  mapTarget,
  office,
}: EditionLocation) {
  const params = new URLSearchParams();
  const key = Object.entries(sections).find(
    ([, label]) => label === section,
  )?.[0];
  if (key && key !== "home") params.set("section", key);
  if (localSession) return params.toString();
  if (page === "desk") params.set("desk", "1");
  else if (page === "groups") params.set("groups", "1");
  else if (page === "writer") params.set("write", "1");
  else if (page === "backchat") params.set("backchat", "1");
  else if ((page === "post" || page === "author" || page === "decision") && id)
    params.set(page, String(id));
  else if (page === "story" || page === "reply" || page === "group") {
    if (id)
      params.set(
        page === "story" ? "motion" : page === "group" ? "group" : "replies",
        String(id),
      );
  } else if (page) params.set("new", "1");
  if (
    (page === "reply" || page === "post") &&
    replyId !== undefined &&
    !localReply
  )
    params.set("comment", String(replyId));
  if (page === "post" && postView) params.set("view", postView);
  if (page === "group" && groupView) {
    params.set("view", groupView);
    if (groupView === "government" && mapTarget)
      params.set("branch", mapTarget);
    if (groupView === "government" && office) params.set("office", office);
  }
  return params.toString();
}
