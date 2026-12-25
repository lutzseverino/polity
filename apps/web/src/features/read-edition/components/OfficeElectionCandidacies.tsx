import { AppText } from "@/components/app/AppText";
import { useId, useRef, useState } from "react";
import { Trans } from "@lingui/react/macro";
import { AppButton } from "@/components/app/AppButton";
import { AppTextarea } from "@/components/app/AppTextarea";
import type { useOfficeElectionCandidacies } from "../hooks/useOfficeElectionCandidacies";
import type { Election } from "../model/institutions";
import "./office-election-candidacies.css";

type Props = {
  groupId: string;
  election: Election;
  viewer: string;
  incumbent: boolean;
  register: ReturnType<typeof useOfficeElectionCandidacies>;
};
export function OfficeElectionCandidacies({
  groupId,
  election,
  viewer,
  incumbent,
  register,
}: Props) {
  const [mode, setMode] = useState<"closed" | "edit" | "discard" | "withdraw">(
    "closed",
  );
  const id = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const candidacy = register.forElection(groupId, election.id, viewer);
  const { candidates, filed, draft } = candidacy;
  const text = draft ?? filed?.statement ?? "";
  function close() {
    setMode("closed");
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }
  return (
    <div className="candidacies">
      <div aria-live="polite">
        {candidates.map((entry) => (
          <AppText
            as="p"
            variant="edition"
            className="candidacy-entry"
            key={entry.candidate}
          >
            <strong>
              <Trans>Candidate · {entry.candidate}</Trans>
            </strong>{" "}
            {entry.statement}
          </AppText>
        ))}
      </div>
      {viewer &&
        election.candidaciesOpen &&
        (mode === "closed" ? (
          <AppButton
            ref={opener}
            className="outline"
            onClick={() => setMode("edit")}
          >
            {draft !== undefined ? (
              <Trans>Continue nomination</Trans>
            ) : filed ? (
              <Trans>Edit nomination</Trans>
            ) : incumbent ? (
              <Trans>Stand again</Trans>
            ) : (
              <Trans>Stand for council</Trans>
            )}
          </AppButton>
        ) : mode === "edit" ? (
          <form
            className="group-charter"
            onSubmit={(event) => {
              event.preventDefault();
              if (text.trim() && draft !== undefined) {
                candidacy.file();
                close();
              }
            }}
          >
            <strong>
              <Trans>Nomination of {viewer}</Trans>
            </strong>
            <label htmlFor={id}>{election.prompt}</label>
            <AppTextarea
              className="ruled-field"
              ref={focusStatement}
              id={id}
              rows={3}
              maxLength={280}
              required
              value={text}
              onChange={(event) => candidacy.revise(event.target.value)}
              aria-describedby={id + "-notice"}
            />
            <AppText as="p" variant="edition" id={id + "-notice"}>
              <Trans>
                Drafts stay private. Filing adds your name and statement to the
                candidate list in this demo until you withdraw or reload.
              </Trans>{" "}
              {text.length} / 280
            </AppText>
            <div className="filing-actions">
              <AppButton
                type="submit"
                className="solid"
                disabled={!text.trim() || draft === undefined}
              >
                {filed ? (
                  <Trans>Save changes</Trans>
                ) : (
                  <Trans>File nomination</Trans>
                )}
              </AppButton>
              <AppButton type="button" onClick={close}>
                {draft !== undefined ? (
                  <Trans>Keep draft</Trans>
                ) : (
                  <Trans>Cancel</Trans>
                )}
              </AppButton>
              {draft !== undefined && (
                <AppButton type="button" onClick={() => setMode("discard")}>
                  <Trans>Discard draft</Trans>
                </AppButton>
              )}
              {filed && (
                <AppButton type="button" onClick={() => setMode("withdraw")}>
                  <Trans>Withdraw nomination</Trans>
                </AppButton>
              )}
            </div>
          </form>
        ) : (
          <div className="candidacy-confirm">
            <AppText
              as="p"
              variant="edition"
              tabIndex={-1}
              ref={focusStatement}
            >
              {mode === "withdraw" ? (
                <Trans>
                  Remove your name from the candidate list and discard any
                  edits?
                </Trans>
              ) : (
                <Trans>
                  Discard your private draft? Filed statements stay public.
                </Trans>
              )}
            </AppText>
            <div className="filing-actions">
              <AppButton type="button" onClick={() => setMode("edit")}>
                <Trans>Keep editing</Trans>
              </AppButton>
              <AppButton
                type="button"
                onClick={() => {
                  if (mode === "withdraw") candidacy.withdraw();
                  else candidacy.discard();
                  close();
                }}
              >
                {mode === "withdraw" ? (
                  <Trans>Confirm withdrawal</Trans>
                ) : (
                  <Trans>Confirm discard</Trans>
                )}
              </AppButton>
            </div>
          </div>
        ))}
    </div>
  );
}

function focusStatement(field: HTMLElement | null) {
  field?.focus();
}
