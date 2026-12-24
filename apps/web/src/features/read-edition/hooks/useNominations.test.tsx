import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useNominations } from "./useNominations";

it("keeps private drafts scoped to the viewer, group and election", () => {
  const { result } = renderHook(useNominations);
  const nomination = (name = "Nia", group = "society", election = "spring") =>
    result.current.forElection(group, election, name);
  act(() => nomination().revise("Piano screenings"));
  expect(nomination("Finn").draft).toBeUndefined();
  expect(nomination("Nia", "other").draft).toBeUndefined();
  expect(nomination("Nia", "society", "autumn").draft).toBeUndefined();
  expect(nomination("").candidates).toEqual([]);
  act(() => nomination("Finn").revise("More subtitles"));
  act(() => result.current.clearDrafts("Nia"));
  expect(nomination().draft).toBeUndefined();
  expect(nomination("Finn").draft).toBe("More subtitles");
});

it("keeps a filed statement public through edits, discard and logout until withdrawn", () => {
  const { result } = renderHook(useNominations);
  const nomination = () =>
    result.current.forElection("society", "spring", "Nia");
  const published = () =>
    result.current
      .forElection("society", "spring", "")
      .candidates.map((entry) => entry.statement);
  act(() => nomination().revise("  Programme A  "));
  act(() => nomination().file());
  expect(nomination().draft).toBeUndefined();
  act(() => nomination().revise("Programme B"));
  expect(published()).toEqual(["Programme A"]);
  act(() => nomination().discard());
  expect(published()).toEqual(["Programme A"]);
  act(() => nomination().revise("Programme C"));
  act(() => nomination().file());
  act(() => result.current.clearDrafts("Nia"));
  expect(published()).toEqual(["Programme C"]);
  act(() => nomination().revise("Programme D"));
  act(() => nomination().withdraw());
  expect(nomination().draft).toBeUndefined();
  expect(published()).toEqual([]);
});
