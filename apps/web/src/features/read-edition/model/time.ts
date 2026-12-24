export const minute = 60_000;
export const hour = 60 * minute;

export function closingIn(now: number, hours: number) {
  return { closesAt: now + hours * hour };
}
