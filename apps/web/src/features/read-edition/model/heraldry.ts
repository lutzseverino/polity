export function heraldry(name: string) {
  // Keep the crest stable between the feed, the group directory and the printed edition.
  const key = name
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .replace(/^the /u, "");
  const seed = Array.from(key).reduce(
    (hash, ch) => Math.imul(hash ^ (ch.codePointAt(0) ?? 0), 16777619) >>> 0,
    2166136261,
  );
  return { key, seed };
}
