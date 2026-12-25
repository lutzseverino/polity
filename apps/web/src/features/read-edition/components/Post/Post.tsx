import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { Heart, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { focusDiscussion } from "../../hooks/focus";
import { SaveButton } from "../SaveButton";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { PersonalPost } from "../../model/posts";
import type { Story } from "../../model/ballot";
import { excerpt } from "../../model/excerpt";
import { Byline } from "../Byline";
import { FollowAuthor, type WriterActions } from "../FollowAuthor";
import { PostingGroup } from "../PostingGroup";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { Letterhead } from "../Letterhead";
import { ReactionSticker } from "../ReactionSticker";
import { RelativeTime } from "../RelativeTime";
import { noteStyle } from "../noteStyle";
import { MotionQuote } from "../MotionQuote";

export type PostInteractions = Readonly<{
  liked: number[];
  saved: number[];
  onLike: (id: number) => void;
  onSave: (id: number) => void;
}>;
type PostView = "detail" | "author" | "feed" | "stream" | "group";
type PostProps = PostInteractions & {
  view: PostView;
  post: PersonalPost;
  nav: LinkNavigation;
  stories: Story[];
  writer: WriterActions;
  tools?: ReactNode;
};

export function Post({
  post,
  nav,
  view,
  stories,
  writer,
  tools,
  ...interactions
}: PostProps) {
  const { t } = useLingui();
  const { author } = post;
  const detail = view === "detail";
  const stream = view === "stream" || view === "group";
  const Container = view === "group" ? "li" : stream ? "div" : "section";
  const linked = stories.find((story) => story.id === post.linked);
  const quote = linked && (
    <EditionLink
      className="motion-citation motion-slip"
      anchorId={`citation-${post.id}`}
      nav={nav}
      page={linked.status === "Open" ? "story" : "decision"}
      id={linked.id}
    >
      <MotionQuote story={linked} />
    </EditionLink>
  );
  const title = post.title.trim();
  const anchorId = `post-${post.id}`;
  return (
    <Container
      className={stream ? "dispatch backchat-post" : "backchat-post"}
      id={`${stream ? "dispatch" : "backchat-post"}-${post.id}`}
      tabIndex={-1}
      aria-label={title || t`Post by ${author}`}
    >
      <PostMetadata
        post={post}
        nav={nav}
        stories={stories}
        writer={writer}
        view={view}
        tools={tools}
      />

      {!detail && !title && (
        <AppText
          as={view === "group" ? "h4" : "h2"}
          variant={view === "group" ? "edition" : "editionSection"}
          className="sr-only"
        >
          {t`Post by ${author}`} · {excerpt(post.body, 72)}
        </AppText>
      )}
      {detail && (
        <AppText
          as="h1"
          variant="edition"
          className={title ? "backchat-title" : "sr-only"}
          id="backchat-title"
          data-print={title ? "headline" : undefined}
        >
          {title || t`Post by ${author}`}
        </AppText>
      )}
      {title ? (
        detail ? (
          <div className="backchat-text">
            <PostParagraphs body={post.body.trim()} afterLead={quote} />
          </div>
        ) : (
          <>
            <div className="group-preview" data-preview="article">
              <AppText
                as={view === "group" ? "h4" : "h2"}
                variant={view === "group" ? "edition" : "editionSection"}
                className="backchat-title"
              >
                <EditionLink
                  page="post"
                  nav={nav}
                  id={post.id}
                  className="post-excerpt article-teaser"
                  anchorId={anchorId}
                >
                  <span data-preview-part="headline">{title}</span>
                </EditionLink>
              </AppText>
              <span className="dispatch-deck" data-preview-part="lead">
                {excerpt(post.body, 180)}
              </span>
            </div>
            {quote}
          </>
        )
      ) : (
        <Correspondence post={post} nav={nav} detail={detail} quote={quote} />
      )}
      <PostToolbar post={post} nav={nav} view={view} {...interactions} />
    </Container>
  );
}

function PostMetadata({
  post,
  nav,
  stories,
  writer,
  view,
  tools,
}: Pick<PostProps, "post" | "nav" | "stories" | "writer" | "view" | "tools">) {
  const { t } = useLingui();
  const group =
    post.groupId && stories.find((item) => item.groupId === post.groupId);
  return (
    <div className="backchat-dateline">
      {view !== "author" && (
        <div className="post-writer">
          <Byline byline={post} nav={nav} />
          <FollowAuthor byline={post} {...writer} />
        </div>
      )}
      <AppText as="small" variant="editionNote">
        <RelativeTime createdAt={post.createdAt} /> ·{" "}
        {post.title.trim() ? t`Article` : t`Post`}
      </AppText>
      {group && <PostingGroup group={group} nav={nav} />}
      {tools}
    </div>
  );
}

function Correspondence({
  post,
  nav,
  detail,
  quote,
}: Pick<PostProps, "post" | "nav"> & { detail: boolean; quote: ReactNode }) {
  const content = (
    <>
      <Letterhead />
      {post.sticker && <ReactionSticker sticker={post.sticker} />}
      <span className="letter-copy">
        {detail ? post.body.trim() : excerpt(post.body)}
      </span>
    </>
  );
  return (
    <div data-preview="letter" className={`correspondence ${noteStyle(post)}`}>
      {detail ? (
        <div className="letter-body">{content}</div>
      ) : (
        <EditionLink
          className="letter-body post-excerpt"
          page="post"
          nav={nav}
          id={post.id}
          anchorId={`post-${post.id}`}
        >
          {content}{" "}
          <span className="sr-only">
            <Trans>By {post.author}</Trans>
          </span>
        </EditionLink>
      )}
      {quote}
    </div>
  );
}

function PostToolbar({
  post,
  nav,
  liked: likedIds,
  saved: savedIds,
  onLike,
  onSave,
  view,
}: PostInteractions & {
  post: PersonalPost;
  nav: LinkNavigation;
  view: PostView;
}) {
  const detail = view === "detail";
  const { t, i18n } = useLingui();
  const reply = (
    <>
      <MessageCircle />
      <Plural
        value={post.replies.length}
        _0="Reply"
        one="# reply"
        other="# replies"
      />
    </>
  );
  const subject = post.title || excerpt(post.body, 60);
  const liked = likedIds.includes(post.id);
  const saved = savedIds.includes(post.id);
  return (
    <div className="backchat-actions dispatch-actions">
      <AppButton
        className="backchat-like"
        aria-label={t`Like ${i18n.number(post.likes)}`}
        aria-pressed={liked}
        onClick={() => onLike(post.id)}
      >
        <Heart fill={liked ? "currentColor" : "none"} aria-hidden="true" />
        {i18n.number(post.likes)}
      </AppButton>
      {!post.replies.length && nav.guestReply ? (
        <AppButton
          aria-haspopup="dialog"
          onClick={() => nav.guestReply?.("post", post.id)}
        >
          {reply}
          {!detail && <span className="sr-only"> · {subject}</span>}
        </AppButton>
      ) : detail ? (
        <AppButton onClick={() => focusDiscussion("post")}>{reply}</AppButton>
      ) : (
        <EditionLink
          nav={nav}
          page="post"
          id={post.id}
          anchorId={`thread-${post.id}`}
          postView={post.replies.length ? "replies" : "reply"}
        >
          {reply}
          <span className="sr-only"> · {subject}</span>
        </EditionLink>
      )}
      <SaveButton
        context={detail ? undefined : subject}
        saved={saved}
        onSave={() => onSave(post.id)}
      />
    </div>
  );
}

function PostParagraphs({
  body,
  afterLead,
}: {
  body: string;
  afterLead: ReactNode;
}) {
  const [lead, ...rest] = body.split(/\r?\n(?:[ \t]*\r?\n)+/);
  return (
    <>
      <AppText
        as="p"
        variant="edition"
        data-print="lead"
        data-dropcap={lead.length >= 110}
      >
        {lead}
      </AppText>
      {afterLead}
      {rest.map((paragraph, index) => (
        <AppText as="p" variant="edition" key={index}>
          {paragraph}
        </AppText>
      ))}
    </>
  );
}
