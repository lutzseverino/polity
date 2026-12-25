import { Plural, useLingui } from "@lingui/react/macro";
import { ArrowLeft, Paperclip, Search, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { motionMatcher } from "../model/search";
import { AppButton } from "@/components/app/AppButton";
import { AppInput } from "@/components/app/AppInput";
import type { Story } from "../model/ballot";
import { MotionQuote } from "./MotionQuote";
import { useMotionLabels } from "./useMotionLabels";

export function MotionReference({
  stories,
  linked,
  onChange,
}: {
  stories: Story[];
  linked?: number;
  onChange: (id?: number) => void;
}) {
  const { t } = useLingui();

  const trigger = useRef<HTMLButtonElement>(null);
  const [searching, setSearching] = useState(false);
  const selected = stories.find((story) => story.id === linked);
  function close() {
    setSearching(false);
    // The modal also restores focus when its focused search field unmounts.
    // Wait for that recovery before focusing the button in the draft.
    requestAnimationFrame(() => {
      const button = trigger.current;
      if (!button) return;
      const dialog = button.closest('[role="dialog"]');
      // Keep focus if the writer already moved to another control.
      if (
        document.activeElement !== document.body &&
        document.activeElement !== dialog
      )
        return;
      button.focus();
      if (dialog)
        requestAnimationFrame(() => {
          if (document.activeElement === dialog) button.focus();
        });
    });
  }
  if (searching)
    return (
      <MotionSearch
        stories={stories}
        linked={linked}
        cancel={close}
        select={(id) => {
          onChange(id);
          close();
        }}
      />
    );
  return (
    <div
      className="motion-reference"
      data-attached={linked !== undefined || undefined}
    >
      <AppButton
        ref={trigger}
        className={selected ? "motion-slip" : undefined}
        aria-label={
          linked !== undefined
            ? t`Change attachment № ${linked} · ${selected?.title ?? ""}`
            : undefined
        }
        type="button"
        onClick={() => setSearching(true)}
      >
        {selected ? (
          <MotionQuote story={selected} />
        ) : linked !== undefined ? (
          t`Motion unavailable`
        ) : (
          <>
            <Paperclip aria-hidden="true" />
            {t`Attach motion`}
          </>
        )}
      </AppButton>
      {linked !== undefined && (
        <AppButton
          type="button"
          aria-label={t`Remove attachment`}
          onClick={() => {
            onChange();
            close();
          }}
        >
          <X />
        </AppButton>
      )}
    </div>
  );
}

function MotionSearch({
  stories,
  linked,
  cancel,
  select,
}: {
  stories: Story[];
  linked?: number;
  cancel: () => void;
  select: (id: number) => void;
}) {
  const { t } = useLingui();
  const { status } = useMotionLabels();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const matches = stories.filter(motionMatcher(query, status));
  useLayoutEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <div
      className="motion-search"
      role="group"
      aria-label={t`Attach a motion or result`}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          cancel();
          return;
        }
        if (event.key === "Enter" && event.target === input.current) {
          event.preventDefault();
          if (matches[0]) select(matches[0].id);
          return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const options = Array.from(
          list.current?.querySelectorAll("button") ?? [],
        );
        const index = options.findIndex((option) => option === event.target);
        event.preventDefault();
        const next =
          event.key === "ArrowDown"
            ? Math.min(options.length - 1, index + 1)
            : index - 1;
        (options[next] ?? input.current)?.focus();
      }}
    >
      <AppButton type="button" onClick={cancel}>
        <ArrowLeft />
        {t`Back to draft`}
      </AppButton>
      <div className="reference-query">
        <Search aria-hidden="true" />
        <AppInput
          data-edition-field=""
          ref={input}
          aria-label={t`Search motions and results`}
          placeholder={t`Title, group or motion number`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (list.current) list.current.scrollTop = 0;
          }}
        />
      </div>
      <span role="status" className={matches.length ? "sr-only" : undefined}>
        <Plural
          value={matches.length}
          _0="No matches. Try another title or number."
          one="1 motion"
          other="# motions"
        />
      </span>
      <ul ref={list}>
        {matches.map((story) => (
          <li key={story.id}>
            <AppButton
              type="button"
              aria-pressed={linked === story.id}
              onClick={() => select(story.id)}
            >
              <MotionQuote story={story} compact />
            </AppButton>
          </li>
        ))}
      </ul>
    </div>
  );
}
