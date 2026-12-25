import { Trans, useLingui } from "@lingui/react/macro";

import { replyTargets } from "../../hooks/replyTargets";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";

import type { Edition } from "../../hooks/useEdition";
import { isMember, isElector } from "../../model/ballot";
import type { Page } from "../../model/navigation";
import { PostEditor } from "../PostEditor";
import { PostPage } from "../PostPage";
import { DecisionPage } from "../DecisionPage";
import { GroupDirectory } from "../GroupDirectory";
import { GroupPage } from "../GroupPage";
import { useHeadings } from "../headings";
import { MotionEntry } from "../MotionEntry";
import { MotionSheet } from "../MotionSheet";
import { MotionComposer } from "../MotionComposer";
import { StoryPage } from "../MotionPages";
import { ProposalSteps } from "../ProposalSteps";
import { YourDesk } from "../YourDesk";

export function EditionDestination({
  edition,
  view,
}: {
  edition: Edition;
  view: Page;
}) {
  const { t } = useLingui();
  const { show, openPage, front, say, linkAuth } = edition.nav;
  const {
    name,
    me,
    draftPost,
    editPost,
    stories,
    take,
    publishPost,
    motionDiscussion,
  } = edition.community;
  const {
    draft,
    reason,
    source,
    revise,
    suggestIdea,
    writePost,
    invalidStory,
    selectedPost,
    selectedWriter,
    selectedWriterId,
    current,
  } = edition;
  const { titles } = useHeadings(edition);
  const byline =
    view === "author" && selectedWriter && selectedWriterId
      ? { author: selectedWriter, writerId: selectedWriterId }
      : undefined;

  function submitted(target: string) {
    edition.nav.finishReply(target);
    say(t`Reply posted`, "announce");
  }

  if (view === "groups") return <GroupDirectory edition={edition} />;
  if (view === "desk") return <YourDesk edition={edition} />;
  if (
    invalidStory ||
    (view === "post" && !selectedPost) ||
    (view === "author" && !byline)
  ) {
    const writing = view === "post" || view === "author";
    return (
      <div className="empty">
        <AppText as="h2" variant="editionSection">
          <Trans>This item isn’t in this edition.</Trans>
        </AppText>
        {view === "group" ? (
          <Button
            onClick={() => openPage("groups", undefined, { replace: true })}
          >
            <Trans>All groups</Trans>
          </Button>
        ) : writing ? (
          <Button
            onClick={() => openPage("backchat", undefined, { replace: true })}
          >
            <Trans>Posts and articles</Trans>
          </Button>
        ) : (
          <Button
            onClick={() => {
              front("Motions", "", undefined, "replace");
              edition.nav.focusFeed();
            }}
          >
            <Trans>Browse all motions</Trans>
          </Button>
        )}
      </div>
    );
  }
  if (view === "decision")
    return (
      <DecisionPage
        charter={edition.community.charters?.[current.groupId]}
        saved={me.saved.includes(current.id)}
        onSave={() => edition.community.saveMotion(current.id)}
        story={current}
        member={isMember(current, name)}
        elector={isElector(current, name)}
        side={me.takes[current.id]}
        onTake={(side) => take(current, side)}
        nav={edition.nav}
        onWrite={() => writePost(current.id)}
        onClipping={() => show("edition", current.id)}
      />
    );
  if (view === "writer")
    return (
      <PostEditor
        key={me.id}
        {...draftPost}
        writerId={me.id}
        name={name}
        stories={stories}
        onChange={editPost}
        onPublish={(group) => {
          const post = publishPost();
          if (!post) return;
          openPage("post", post.id);
          say(
            group
              ? t`Posted to ${group} as ${post.author}`
              : t`Posted as ${post.author}`,
            "announce",
          );
        }}
      />
    );
  if (view === "post" || view === "backchat" || view === "author")
    return (
      <PostPage
        edition={edition}
        selected={view === "post" ? selectedPost : undefined}
        byline={byline}
        onReplyPosted={() => submitted(replyTargets.post.latest)}
      />
    );
  if (view === "group")
    return <GroupPage key={current.groupId} edition={edition} />;
  if (view === "story" || view === "reply") {
    const { submit, ...thread } = motionDiscussion(current);
    return (
      <StoryPage
        onSignUp={(id) => edition.beginReply("motion", current.id, id)}
        threadId={current.id}
        linkedReplyId={edition.nav.replyId}
        charter={edition.community.charters?.[current.groupId]}
        key={current.id}
        edition={edition}
        hasByline={edition.community.hasByline}
        nav={edition.nav}
        {...thread}
        onEditReply={(index, text) => {
          thread.onEditReply(index, text);
          say(t`Reply updated`, "announce");
        }}
        story={current}
        name={name}
        onSubmit={() => {
          submit();
          submitted(replyTargets.motion.latest);
        }}
      />
    );
  }
  if (view === "write" || view === "choose")
    return (
      <MotionComposer
        citizenVote={edition.destination?.citizenVote}
        petition={edition.council ? edition.destination?.petition : undefined}
        restrictedGroup={
          edition.nav.page === "group" && !isMember(current, name)
            ? current.group
            : undefined
        }
        destination={edition.groupName}
        prompt={titles[view][1]}
        choosing={view === "choose"}
        onContinue={edition.nav.reviewProposal}
        onEdit={edition.nav.editProposal}
        draft={draft}
        reason={reason}
        source={source}
        author={name}
        onDraft={(draft) => revise({ type: "edit", changes: { draft } })}
        onReason={(reason) => revise({ type: "edit", changes: { reason } })}
        onIdea={suggestIdea}
        onPoll={() => show("poll")}
        onPublish={() => (name ? show("publish") : linkAuth("signup"))}
      />
    );
  return (
    <section className="desk">
      <header>
        <AppText as="h2" variant="editionSection">
          {titles[view][0]}
        </AppText>
        <AppText as="p" variant="edition">
          {titles[view][1]}
        </AppText>
      </header>
      {view === "publish" && (
        <MotionSheet
          group={edition.groupName}
          heading={
            edition.council && edition.destination?.petition
              ? t`Petition to the ${edition.destination.petition.name}`
              : undefined
          }
        >
          <MotionEntry
            foldCase
            title={draft}
            body={reason}
            source={source}
            author={name}
          />
        </MotionSheet>
      )}
      <div className="inside">
        <ProposalSteps view={view} edition={edition} />
      </div>
    </section>
  );
}
