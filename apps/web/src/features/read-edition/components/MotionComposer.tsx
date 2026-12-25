import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Dices, MessageCircle, PenLine, Vote } from "lucide-react";
import { useId, useRef } from "react";

import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { AppTextarea } from "@/components/app/AppTextarea";

import { measureProposal, type ProposalField } from "../model/proposal";
import { useMotionViewport } from "../hooks/useWritingViewport";
import { WritingLimit } from "./WritingLimit";
import { MotionEntry } from "./MotionEntry";
import { MotionSheet } from "./MotionSheet";

type MotionComposerProps = Readonly<{
  draft: string;
  reason: string;
  source: string;
  author: string;
  choosing: boolean;
  prompt: string;
  destination: string;
  citizenVote?: boolean;
  petition?: { name: string; prompt: string };
  restrictedGroup?: string;
  onDraft: (value: string) => void;
  onReason: (value: string) => void;
  onIdea: () => void;
  onContinue: (field: HTMLTextAreaElement | null) => void;
  onEdit: (field: ProposalField) => void;
  onPoll: () => void;
  onPublish: () => void;
}>;

export function MotionComposer({
  draft,
  reason,
  source,
  author,
  choosing,
  onDraft,
  onReason,
  onIdea,
  onContinue,
  prompt,
  destination,
  citizenVote,
  petition,
  restrictedGroup,
  onEdit,
  onPoll,
  onPublish,
}: MotionComposerProps) {
  const { t } = useLingui();
  const id = useId();
  const desk = useMotionViewport(choosing);
  // Review can take focus before submit, including when reached with Tab.
  const lastField = useRef<HTMLTextAreaElement | null>(null);

  const { rule, explanation, ready } = measureProposal({ draft, reason });
  const rulePrompt = t`I move that…`;
  const casePrompt = petition ? t`I’m asking because…` : t`This rule would…`;

  return (
    <div ref={desk} className="motion-desk">
      <div className="motion-intro">
        <AppText as="h2" variant="editionSection">
          {choosing ? (
            <Trans>Review your motion</Trans>
          ) : (
            <Trans>Draft a motion</Trans>
          )}
        </AppText>
        <AppText
          as="p"
          variant="edition"
          className="motion-prompt"
          id={id + "-prompt"}
        >
          {prompt}
        </AppText>
      </div>
      {choosing && (
        <div className="proof-edits">
          <AppButton type="button" onClick={() => onEdit("rule")}>
            <PenLine aria-hidden="true" />
            <Trans>Edit rule</Trans>
          </AppButton>
          <AppButton type="button" onClick={() => onEdit("case")}>
            {reason.trim() ? t`Edit reasons` : t`Add reasons`}
          </AppButton>
        </div>
      )}
      <MotionSheet
        group={destination}
        heading={petition ? t`Petition to the ${petition.name}` : undefined}
      >
        {petition && !choosing && (
          <AppText
            as="p"
            variant="editionSource"
            className="register-source"
            id={id + "-remit"}
          >
            {petition.prompt}
          </AppText>
        )}
        {restrictedGroup && (
          <AppText
            as="p"
            variant="editionSource"
            className="register-source"
            id={id + "-access"}
          >
            <Trans>
              Only members can file a motion in {restrictedGroup}. You can draft
              privately and poll your friends in a chat.
            </Trans>
          </AppText>
        )}
        {choosing ? (
          <MotionEntry
            author={author}
            title={draft}
            body={reason}
            source={source}
          />
        ) : (
          <form
            id={id + "-form"}
            className="motion-fields"
            onFocus={({ target }) => {
              if (target instanceof HTMLTextAreaElement)
                lastField.current = target;
            }}
            onSubmit={(event) => {
              event.preventDefault();
              if (ready) onContinue(lastField.current);
            }}
          >
            <div className="motion-field">
              <div className="motion-label">
                <label htmlFor={id + "-rule"}>
                  <Trans>Proposed rule</Trans>
                </label>
                <span id={id + "-rule-count"}>
                  {rule.length} / {rule.limit}
                </span>
              </div>
              <div className="motion-headline" data-copy={draft || rulePrompt}>
                <AppTextarea
                  className="ruled-field"
                  rows={1}
                  data-first=""
                  id={id + "-rule"}
                  aria-describedby={`${id}-${restrictedGroup ? "access" : petition ? "remit" : "prompt"} ${id}-rule-count ${id}-rule-error`}
                  required
                  data-field="rule"
                  data-limit={rule.limit}
                  aria-invalid={rule.excess > 0}
                  placeholder={rulePrompt}
                  value={draft}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      if (!rule.excess)
                        document.getElementById(id + "-case")?.focus();
                    }
                  }}
                  onChange={(event) =>
                    onDraft(event.target.value.replace(/[\r\n]+/g, " "))
                  }
                />
              </div>
              <WritingLimit
                id={id + "-rule-error"}
                count={rule}
                showCount={false}
              />
            </div>
            <div className="motion-field">
              <div className="motion-label">
                <label htmlFor={id + "-case"}>
                  <Trans>In support (optional)</Trans>
                </label>
                <span id={id + "-case-count"}>
                  {explanation.length} / {explanation.limit}
                </span>
              </div>
              <div className="motion-column" data-copy={reason || casePrompt}>
                <AppTextarea
                  className="ruled-field"
                  rows={1}
                  id={id + "-case"}
                  aria-describedby={id + "-case-count " + id + "-case-error"}
                  data-field="case"
                  data-limit={explanation.limit}
                  aria-invalid={explanation.excess > 0}
                  placeholder={casePrompt}
                  value={reason}
                  onChange={(event) => onReason(event.target.value)}
                />
              </div>
              <WritingLimit
                id={id + "-case-error"}
                count={explanation}
                showCount={false}
              />
            </div>
          </form>
        )}
        {!choosing && source && (
          <AppText
            as="small"
            variant="editionSource"
            className="register-source"
          >
            <Trans>Borrowed from {source}</Trans>
          </AppText>
        )}
      </MotionSheet>
      {(rule.excess > 0 || explanation.excess > 0) && (
        <div className="correct-length">
          {rule.excess > 0 && (
            <AppButton
              onClick={() => document.getElementById(id + "-rule")?.focus()}
            >
              <Trans>Shorten the rule</Trans>
            </AppButton>
          )}
          {explanation.excess > 0 && (
            <AppButton
              onClick={() => document.getElementById(id + "-case")?.focus()}
            >
              <Trans>Shorten your reasons</Trans>
            </AppButton>
          )}
        </div>
      )}
      {!choosing && (
        <div className="motion-controls">
          <AppButton type="button" onClick={onIdea}>
            <Dices aria-hidden="true" />
            {draft.trim() ? (
              <Trans>Try a different idea</Trans>
            ) : (
              <Trans>Give me an idea</Trans>
            )}
          </AppButton>
          <AppButton
            form={id + "-form"}
            type="submit"
            className="solid"
            disabled={!ready}
          >
            <Trans>Review draft</Trans> <ArrowRight aria-hidden="true" />
          </AppButton>
        </div>
      )}
      {choosing && (
        <div className="motion-options">
          <div className="motion-path">
            <AppButton
              type="button"
              onClick={onPoll}
              aria-describedby={id + "-chat-info"}
            >
              <MessageCircle aria-hidden="true" />
              <span>
                <Trans>Preview chat poll</Trans>
              </span>
              <ArrowRight aria-hidden="true" />
            </AppButton>
            <AppText as="p" variant="edition" id={id + "-chat-info"}>
              <Trans>
                Share the rule in your group chat. Your friends can reply there
                without joining Polity. Enter the totals here.
              </Trans>
            </AppText>
          </div>
          <div className="motion-path">
            <AppButton
              type="button"
              onClick={onPublish}
              aria-describedby={id + "-public-info"}
            >
              <Vote aria-hidden="true" />
              <span>
                {petition || (author && destination) ? (
                  t`Review who votes`
                ) : author ? (
                  <Trans>Choose a group</Trans>
                ) : (
                  <Trans>Sign up to file a motion</Trans>
                )}
              </span>
              <ArrowRight aria-hidden="true" />
            </AppButton>
            <AppText as="p" variant="edition" id={id + "-public-info"}>
              {petition
                ? t`Review who votes before you send this petition. The motion and your pen name will be public in this demo.`
                : citizenVote
                  ? t`File the motion for a citizen vote. The motion and your pen name will be public in this demo.`
                  : t`File the motion for a member vote. The motion and your pen name will be public in this demo.`}
            </AppText>
          </div>
        </div>
      )}
    </div>
  );
}
