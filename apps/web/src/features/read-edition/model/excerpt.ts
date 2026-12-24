// Limit the teaser itself so a link never reads out an entire article.
export function excerpt(text: string, limit = 120) {
  const clean = text.trim();
  const first = clean.split(/\r?\n(?:[ \t]*\r?\n)+/, 1)[0].trim();
  const characters = Array.from(first);
  if (characters.length <= limit) return first;
  const prefix = characters.slice(0, limit).join("");
  const whole = /\s/u.test(characters[limit])
    ? prefix
    : prefix.replace(/[^.!?…\s]*$/u, "");
  const ending = whole.trimEnd() || prefix;
  return /[.!?…]$/u.test(ending) ? ending : ending + "…";
}

export function headlineSize(title: string) {
  const size = Array.from(title).length;
  return size > 120 ? "long" : size > 74 ? "medium" : undefined;
}
