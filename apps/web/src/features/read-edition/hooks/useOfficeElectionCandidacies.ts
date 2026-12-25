import { useState } from "react";

// Only filed statements are public. A pending edit never replaces the
// candidate's published statement until they sign and file it again.
type Entry = {
  groupId: string;
  election: string;
  candidate: string;
  statement: string;
};

export function useOfficeElectionCandidacies() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [drafts, setDrafts] = useState<Entry[]>([]);

  function forElection(groupId: string, election: string, candidate: string) {
    const inElection = (item: Entry) =>
      item.groupId === groupId && item.election === election;
    const own = (item: Entry) =>
      inElection(item) && item.candidate === candidate;
    const candidates = entries.filter(inElection);
    const filed = candidates.find(own);
    const draft = drafts.find(own)?.statement;
    function replace(list: Entry[], statement?: string) {
      const remaining = list.filter((item) => !own(item));
      return statement === undefined
        ? remaining
        : [...remaining, { groupId, election, candidate, statement }];
    }
    function discard() {
      setDrafts((previous) => replace(previous));
    }
    function revise(statement: string) {
      if (statement === (filed?.statement ?? "")) discard();
      else setDrafts((previous) => replace(previous, statement));
    }
    function file() {
      const statement = draft?.trim();
      if (!statement || !candidate) return;
      setEntries((previous) => replace(previous, statement));
      discard();
    }
    function withdraw() {
      setEntries((previous) => replace(previous));
      discard();
    }
    return { candidates, filed, draft, revise, discard, file, withdraw };
  }
  return {
    forElection,
    hasDraft: (candidate: string) =>
      drafts.some((item) => item.candidate === candidate),
    clearDrafts: (candidate: string) =>
      setDrafts((previous) =>
        previous.filter((item) => item.candidate !== candidate),
      ),
  };
}
