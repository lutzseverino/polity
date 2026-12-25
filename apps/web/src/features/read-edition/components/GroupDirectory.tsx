import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Search } from "lucide-react";
import { useMemo, useRef } from "react";
import { AppButton } from "@/components/app/AppButton";
import { AppInput } from "@/components/app/AppInput";
import { AppText } from "@/components/app/AppText";
import { GroupFlag } from "./GroupFlag";
import type { Edition } from "../hooks/useEdition";
import type { Story } from "../model/ballot";
import { governmentRecord } from "../model/government";
import { EditionLink } from "./EditionLink";

export function GroupDirectory({ edition }: { edition: Edition }) {
  const { t, i18n } = useLingui();
  const {
    nav,
    community: { stories, charters },
  } = edition;
  const { directoryQuery, updateDirectoryQuery } = nav;
  const input = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => {
    const byGroup = new Map<string, Story[]>();
    for (const story of stories) {
      const entries = byGroup.get(story.groupId);
      if (entries) entries.push(story);
      else byGroup.set(story.groupId, [story]);
    }
    return Array.from(byGroup, ([id, entries]) => {
      const { population, open, decisions } = governmentRecord(entries, id);
      return {
        id,
        name: entries[0].group,
        description: charters?.[id]?.purpose ?? (open[0] ?? decisions[0]).title,
        population,
        votes: open.length,
        decisions: decisions.length,
      };
    }).sort((a, b) => a.name.localeCompare(b.name, i18n.locale));
  }, [stories, charters, i18n.locale]);
  const term = directoryQuery.trim().toLocaleLowerCase(i18n.locale);
  const matches = groups.filter(({ name, description }) =>
    [name, description].some((value) =>
      value.toLocaleLowerCase(i18n.locale).includes(term),
    ),
  );
  return (
    <section className="group-directory" aria-labelledby="directory-title">
      <header>
        <AppText as="h2" variant="editionTitle" id="directory-title">
          <Trans>All groups</Trans>
        </AppText>
        <label>
          <Search aria-hidden="true" />
          <AppInput
            data-edition-field=""
            ref={input}
            type="search"
            aria-label={t`Search groups`}
            placeholder={t`Search groups`}
            value={directoryQuery}
            onChange={(event) => updateDirectoryQuery(event.target.value)}
          />
        </label>
      </header>
      <AppText as="small" variant="editionNote" role="status">
        {term ? (
          <Plural
            value={matches.length}
            _0="No matching groups"
            one="# matching group"
            other="# matching groups"
          />
        ) : (
          <Plural
            value={matches.length}
            _0="No public groups yet"
            one="# public group"
            other="# public groups"
          />
        )}
      </AppText>
      {matches.length === 0 && term && (
        <AppButton
          onClick={() => {
            updateDirectoryQuery("");
            input.current?.focus();
          }}
        >
          <Trans>Clear search</Trans>
        </AppButton>
      )}
      <ul>
        {matches.map(
          ({ id, name, population, description, votes, decisions }) => (
            <li key={id}>
              <EditionLink
                nav={nav}
                page="group"
                id={id}
                anchorId={`directory-${id}`}
                className="directory-entry"
              >
                <GroupFlag name={name} design={edition.flags[id]} />
                <span>
                  <b>{name}</b>
                  {description}
                  <AppText as="small" variant="editionNote">
                    {population !== undefined && (
                      <>
                        <Plural
                          value={population}
                          one="# member"
                          other="# members"
                        />
                        {" · "}
                      </>
                    )}
                    {votes ? (
                      <strong>
                        <Plural
                          value={votes}
                          one="# open vote"
                          other="# open votes"
                        />
                      </strong>
                    ) : (
                      <Plural
                        value={decisions}
                        one="# decision"
                        other="# decisions"
                      />
                    )}
                  </AppText>
                </span>
                <ArrowRight className="read-mark" aria-hidden="true" />
              </EditionLink>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
