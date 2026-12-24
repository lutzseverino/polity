import { useDialogViewport } from "../hooks/useDialogViewport";
import { useState } from "react";
import { batchSize, LoadMore } from "./LoadMore";
import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Feather, Landmark } from "lucide-react";

import { useMotionLabels } from "./useMotionLabels";
import { AppButton } from "@/components/app/AppButton";
import { AppInput } from "@/components/app/AppInput";
import { AppText } from "@/components/app/AppText";
import { Seal } from "../edition/brand";
import type { Edition } from "../hooks/useEdition";
import {
  searchSuggestion,
  searchEdition,
  type SearchResult,
} from "../model/search";

type SearchPanelModel = {
  nav: Pick<Edition["nav"], "search" | "updateSearch" | "openPage">;
  community: Pick<Edition["community"], "posts" | "stories" | "charters">;
};

function ResultLabel({ result }: { result: SearchResult }) {
  const { t } = useLingui();
  switch (result.page) {
    case "author":
      return t`Author`;
    case "group":
      if (result.branch) return result.branch.group;
      if (result.office) {
        const { group, institution } = result.office;
        return t`${group} · ${institution}`;
      }
      return t`Group`;
    case "story":
      return t`${result.group} · Motion by ${result.author}`;
    case "decision":
      return t`${result.group} · Decision · ${result.author}`;
    case "post":
      return t`Writing · ${result.author}`;
  }
}

export function SearchPanel({ edition }: { edition: SearchPanelModel }) {
  const { t } = useLingui();
  const { search, updateSearch, openPage } = edition.nav;
  const input = useDialogViewport<HTMLInputElement>();
  const { posts, stories, charters } = edition.community;
  const { status } = useMotionLabels();
  const results = searchEdition(search.query, stories, posts, charters, status);
  const suggestion = results.length
    ? undefined
    : searchSuggestion(search.query, stories, posts, charters);
  const initial = results.find((result) => result.key === search.result);
  function openResult(result: SearchResult) {
    updateSearch({ query: search.query, result: result.key });
    if (result.page === "group" && (result.office || result.branch))
      openPage("group", result.id, {
        groupView: "government",
        office: result.office?.id,
        mapTarget: result.branch?.id,
      });
    else openPage(result.page, result.id);
  }

  return (
    <>
      <AppInput
        ref={input}
        data-edition-field=""
        data-first={initial ? undefined : ""}
        aria-label={t`Search Polity`}
        placeholder={t`Search this edition`}
        value={search.query}
        onKeyDown={(event) => {
          if (
            event.key !== "Enter" ||
            event.nativeEvent.isComposing ||
            !search.query.trim() ||
            !results[0]
          )
            return;
          event.preventDefault();
          openResult(results[0]);
        }}
        onChange={(event) => updateSearch({ query: event.target.value })}
      />
      <AppText as="small" variant="edition" role="status">
        <Plural
          value={results.length}
          _0="No matches"
          one="# match"
          other="# matches"
        />
      </AppText>
      <div className="search-scroll" key={search.query}>
        {suggestion && (
          <AppButton
            className="match"
            onClick={() => {
              updateSearch({ query: suggestion });
              input.current?.focus();
            }}
          >
            {t`Search for “${suggestion}” instead`}{" "}
            <ArrowRight aria-hidden="true" />
          </AppButton>
        )}
        {results.length ? (
          <SearchResults
            results={results}
            initial={initial}
            onOpen={openResult}
          />
        ) : (
          <AppButton
            onClick={() => {
              updateSearch({ query: "" });
              input.current?.focus();
            }}
          >
            <Trans>Clear search</Trans>
          </AppButton>
        )}
      </div>
    </>
  );
}

// A restored search must include the previously selected result on mount.
function SearchResults({
  results,
  initial,
  onOpen,
}: {
  results: SearchResult[];
  initial?: SearchResult;
  onOpen: (result: SearchResult) => void;
}) {
  const { t } = useLingui();
  const [limit, setLimit] = useState(() =>
    Math.max(batchSize, initial ? results.indexOf(initial) + 1 : 0),
  );
  return (
    <>
      <ul className="search-results">
        {results.slice(0, limit).map((result, index) => (
          <li key={result.key}>
            <AppButton
              className="match"
              data-first={result === initial ? "" : undefined}
              id={`edition-match-${index}`}
              onClick={() => onOpen(result)}
              onFocus={(event) =>
                event.currentTarget.scrollIntoView({ block: "nearest" })
              }
            >
              {result.page === "group" &&
                (result.office || result.branch ? (
                  <Landmark aria-hidden="true" />
                ) : (
                  <Seal name={result.title} mono />
                ))}
              {result.page === "author" && <Feather aria-hidden="true" />}
              <span>
                <AppText as="small" variant="edition">
                  <ResultLabel result={result} />
                  {(result.page === "story" || result.page === "decision") &&
                    ` · № ${result.id}`}
                </AppText>
                {result.page === "group" && result.office
                  ? t`${result.title} · ${result.office.role}`
                  : result.title}
              </span>
              <ArrowRight aria-hidden="true" />
            </AppButton>
          </li>
        ))}
      </ul>
      {limit < results.length && (
        <LoadMore
          firstNew={`edition-match-${limit}`}
          onMore={() => setLimit(limit + batchSize)}
        />
      )}
    </>
  );
}
