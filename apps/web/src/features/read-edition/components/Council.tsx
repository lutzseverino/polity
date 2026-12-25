import {
  type ReactNode,
  type CSSProperties,
  useLayoutEffect,
  useRef,
} from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Story } from "../model/ballot";
import {
  officeId,
  type CouncilPlace,
  type Institution,
} from "../model/institutions";
import { EditionLink, type LinkNavigation } from "./EditionLink";
import { CivicMark } from "./CivicMark";
import { Insignia } from "./Insignia";
import { useMotionLabels } from "./useMotionLabels";

type Props = {
  children?: ReactNode;
  institution: Institution;
  nav: LinkNavigation;
  stories: Story[];
  viewer: string;
  target?: string;
  place?: CouncilPlace;
  onChange: (value: CouncilPlace) => void;
};

// The register reflows between one and four columns, with a possible
// full-width first row. Follow the same column in the next visible row.
function adjacentRow(list: HTMLDivElement, index: number, step: 1 | -1) {
  const seats = Array.from(list.children, (seat) =>
    seat.getBoundingClientRect(),
  );
  const origin = seats[index];
  let next = index + step;
  while (seats[next]?.top === origin.top) next += step;
  if (!seats[next]) return next; // choose() wraps at either end.
  for (let i = next; seats[i]?.top === seats[next].top; i += step) {
    if (seats[i].left === origin.left) return i;
  }
  return next;
}

export function Council({
  children,
  institution,
  nav,
  stories,
  viewer,
  target,
  place,
  onChange,
}: Props) {
  const { t } = useLingui();
  const { status } = useMotionLabels();
  const list = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLDivElement>(null);
  const reveal = useRef<"seat" | "file" | null>(null);
  // Wait for the new row and its details to settle before scrolling.
  useLayoutEffect(() => {
    if (!reveal.current) return;
    file.current?.scrollIntoView?.({ block: "nearest" });
    if (reveal.current === "seat") {
      // Retain arrow-key navigation. On short screens keep the focused
      // button in view even if the whole file cannot fit below it.
      const seat = list.current?.querySelector<HTMLButtonElement>(
        '[aria-pressed="true"]',
      );
      seat?.focus({ preventScroll: true });
      seat?.scrollIntoView?.({ block: "nearest" });
    }
    reveal.current = null;
  }, [place]);
  const { offices } = institution;
  const count = offices.length;
  const own = offices.findIndex((o) => o.holder === viewer && !!viewer);
  const requested = target
    ? offices.findIndex((o) => officeId(o) === target)
    : -1;
  const selected =
    place && offices[place.selected]
      ? place.selected
      : requested >= 0
        ? requested
        : Math.max(own, 0);
  const expanded = !!place || requested >= 0 || own >= 0;
  const office = offices[selected];
  if (!office) return null;
  const motion = stories.find((s) => s.id === office.business?.motion);
  const choose = (index: number, target: "seat" | "file" = "file") => {
    const next = (index + count) % count;
    reveal.current = target;
    onChange({ selected: next });
  };
  return (
    <div
      className="council-floor"
      data-kind={institution.kind}
      data-short-roll={count <= 3 || undefined}
    >
      <div className="institution-brief">
        <CivicMark kind={institution.kind} />
        <AppText variant="editionSummary" className="institution-remit">
          {institution.powers} {institution.term}{" "}
          {institution.check && <strong>{institution.check.label}.</strong>}
        </AppText>
      </div>
      <div
        ref={list}
        className="office-index"
        role="toolbar"
        aria-label={institution.name}
        aria-orientation="vertical"
      >
        {offices.map(({ holder, role }, index) => (
          <AppButton
            key={index}
            className="council-seat"
            tabIndex={index === selected ? 0 : -1}
            aria-pressed={expanded && index === selected}
            onKeyDown={(e) => {
              if (
                list.current &&
                (e.key === "ArrowDown" || e.key === "ArrowUp")
              ) {
                e.preventDefault();
                const step = e.key === "ArrowDown" ? 1 : -1;
                choose(adjacentRow(list.current, index, step), "seat");
                return;
              }
              const keys: Record<string, number> = {
                ArrowRight: index + 1,
                ArrowLeft: index - 1,
                Home: 0,
                End: count - 1,
              };
              if (!Object.hasOwn(keys, e.key)) return;
              e.preventDefault();
              choose(keys[e.key], "seat");
            }}
            onClick={(event) =>
              choose(index, event.detail > 0 ? "file" : "seat")
            }
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>
              {holder}
              {own === index && <Trans> (you)</Trans>}
            </strong>
            <span className="role-label">{role}</span>
            <ChevronRight aria-hidden="true" />
          </AppButton>
        ))}
      </div>
      {expanded && (
        <div
          ref={file}
          className="seat-file"
          style={
            place || requested >= 0
              ? ({
                  "--seat-index": selected,
                  "--lead": count % 2,
                } as CSSProperties)
              : undefined
          }
        >
          <div className="seat-browse">
            <AppText
              as="small"
              variant="editionKicker"
              className="group-kicker"
            >
              {institution.name} ·{" "}
              {institution.kind === "council" ? (
                <Trans>
                  Seat {selected + 1} of {count}
                </Trans>
              ) : (
                <Trans>
                  Office {selected + 1} of {count}
                </Trans>
              )}
            </AppText>
            <AppButton
              aria-label={
                institution.kind === "council"
                  ? t`Previous seat in ${institution.name}`
                  : t`Previous office in ${institution.name}`
              }
              onClick={() => choose(selected - 1)}
            >
              <ChevronLeft aria-hidden="true" />
            </AppButton>
            <AppButton
              aria-label={
                institution.kind === "council"
                  ? t`Next seat in ${institution.name}`
                  : t`Next office in ${institution.name}`
              }
              onClick={() => choose(selected + 1)}
            >
              <ChevronRight aria-hidden="true" />
            </AppButton>
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {office.holder} · {office.role}. {office.remit}
          </span>
          <div key={selected} className="seat-bio">
            <header>
              <Insignia mark={office.insignia} />
              <AppText
                variant="edition"
                as="h4"
                id={`office-${officeId(office)}`}
                tabIndex={-1}
              >
                {office.holder}
                {selected === own && <Trans> (you)</Trans>}
                <span>{office.role}</span>
              </AppText>
            </header>
            <AppText variant="edition" as="p">
              {office.remit}
            </AppText>
            {motion && office.business && (
              <EditionLink
                nav={nav}
                page={motion.status === "Open" ? "story" : "decision"}
                id={motion.id}
                className="office-business"
                anchorId={`office-business-${officeId(office)}`}
              >
                <span>
                  <AppText
                    as="small"
                    variant="editionKicker"
                    className="group-kicker"
                  >
                    <Trans>Motion № {motion.id}</Trans> ·{" "}
                    {status[motion.status]}
                  </AppText>
                  {office.business.duty}
                </span>
                <ArrowRight aria-hidden="true" />
              </EditionLink>
            )}
            {office.writerId && nav.canLink("author", office.writerId) && (
              <EditionLink
                nav={nav}
                page="author"
                id={office.writerId}
                anchorId={`seat-writing-${office.writerId}`}
                className="officer-writing"
              >
                <Trans>Read {office.holder}’s writing</Trans>
                <ArrowRight aria-hidden="true" />
              </EditionLink>
            )}
          </div>
        </div>
      )}
      {children && <div className="council-work">{children}</div>}
    </div>
  );
}
