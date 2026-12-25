import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useOfficeElectionCandidacies } from "./useOfficeElectionCandidacies";

it("keeps private drafts scoped to the viewer, group and election", () => {
  const { result } = renderHook(useOfficeElectionCandidacies);
  const candidacy = (name = "Nia", group = "society", election = "spring") =>
    result.current.forElection(group, election, name);
  act(() => candidacy().revise("Piano screenings"));
  expect(candidacy("Finn").draft).toBeUndefined();
  expect(candidacy("Nia", "other").draft).toBeUndefined();
  expect(candidacy("Nia", "society", "autumn").draft).toBeUndefined();
  expect(candidacy("").candidates).toEqual([]);
  act(() => candidacy("Finn").revise("More subtitles"));
  act(() => result.current.clearDrafts("Nia"));
  expect(candidacy().draft).toBeUndefined();
  expect(candidacy("Finn").draft).toBe("More subtitles");
});

it("keeps a filed statement public through edits, discard and logout until withdrawn", () => {
  const { result } = renderHook(useOfficeElectionCandidacies);
  const candidacy = () =>
    result.current.forElection("society", "spring", "Nia");
  const published = () =>
    result.current
      .forElection("society", "spring", "")
      .candidates.map((entry) => entry.statement);
  act(() => candidacy().revise("  Programme A  "));
  act(() => candidacy().file());
  expect(candidacy().draft).toBeUndefined();
  act(() => candidacy().revise("Programme B"));
  expect(published()).toEqual(["Programme A"]);
  act(() => candidacy().discard());
  expect(published()).toEqual(["Programme A"]);
  act(() => candidacy().revise("Programme C"));
  act(() => candidacy().file());
  act(() => result.current.clearDrafts("Nia"));
  expect(published()).toEqual(["Programme C"]);
  act(() => candidacy().revise("Programme D"));
  act(() => candidacy().withdraw());
  expect(candidacy().draft).toBeUndefined();
  expect(published()).toEqual([]);
});
