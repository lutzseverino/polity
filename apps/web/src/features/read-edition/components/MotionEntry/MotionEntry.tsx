import { Trans, useLingui } from "@lingui/react/macro";
import { AppText } from "@/components/app/AppText";

type EntryProps = Readonly<{
  title: string;
  body?: string;
  author?: string;
  source?: string;
  headingId?: string;
  foldCase?: boolean;
  filedAt?: number;
}>;
export function MotionEntry({
  title,
  body,
  author,
  source,
  headingId,
  foldCase,
  filedAt,
}: EntryProps) {
  const { i18n } = useLingui();
  const date = filedAt === undefined ? undefined : new Date(filedAt);
  const reason = body?.trim();
  const explanation = reason && (
    <AppText variant="edition" as="p" className="register-case">
      {reason}
    </AppText>
  );
  return (
    <div className="register-entry">
      <AppText variant="edition" className="register-field">
        {author ? (
          <span>
            <Trans>
              Proposed by <b>{author}</b>
            </Trans>
          </span>
        ) : (
          <Trans>Proposed rule</Trans>
        )}
        {date && (
          <time dateTime={date.toISOString()}>
            <Trans>
              Filed{" "}
              {i18n.date(date, { dateStyle: "medium", timeStyle: "short" })}
            </Trans>
          </time>
        )}
      </AppText>
      <AppText
        as={headingId ? "h2" : "h3"}
        id={headingId}
        variant={headingId ? "editionSection" : "edition"}
        className="register-rule"
      >
        {title.trim()}
      </AppText>
      {foldCase && reason && (reason.length > 120 || reason.includes("\n")) ? (
        <details className="register-reason">
          <summary>
            <Trans>Statement in support</Trans>
          </summary>
          {explanation}
        </details>
      ) : (
        explanation
      )}
      {source && (
        <AppText variant="editionSource" as="small" className="register-source">
          <Trans>Borrowed from {source}</Trans>
        </AppText>
      )}
    </div>
  );
}
