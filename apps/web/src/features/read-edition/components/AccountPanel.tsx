import { ConfirmationActions } from "./ConfirmationActions";
import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, ChevronRight, LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { AppButton as Button } from "@/components/app/AppButton";
import { measureName } from "../model/writing";
import { NameField } from "./NameField";
import { AppText } from "@/components/app/AppText";

import { Avatar } from "./Avatar";
import type { Edition } from "../hooks/useEdition";
import { nameTaken } from "../model/identity";
import { PanelLink } from "./PanelLink";
type AccountPanelModel = Pick<
  Edition,
  "signupReason" | "hasUnpublishedWork" | "ownGroups" | "account" | "logout"
> & {
  nav: Pick<
    Edition["nav"],
    "show" | "openPage" | "close" | "page" | "resume" | "pen" | "setPen"
  >;
  community: Pick<
    Edition["community"],
    | "name"
    | "me"
    | "profiles"
    | "stories"
    | "reservedNames"
    | "usesDemoProfiles"
    | "posts"
  >;
};
export function AccountPanel({
  edition,
  view,
  accountLink,
}: {
  edition: AccountPanelModel;
  view: "join" | "signup" | "login" | "account" | "discard";
  accountLink?: ReactNode;
}) {
  const { t } = useLingui();
  const { show, openPage, close, page, resume, pen, setPen } = edition.nav;
  const { name, me, profiles, posts } = edition.community;
  const { ownGroups, account, logout } = edition;
  const penName = pen.trim();
  const penCount = measureName(pen, "pen");
  const duplicate = nameTaken(
    penName,
    profiles,
    edition.community.stories,
    posts,
    edition.community.reservedNames,
  );
  const canCreate = !!penName && !duplicate && !penCount.excess;
  const { stories } = edition.community;
  function profileRole(profile: string) {
    const group = stories.find((entry) => entry.members?.includes(profile));
    if (!group) return t`Reader`;
    const councillor = stories.some(
      (entry) =>
        entry.groupId === group.groupId &&
        entry.electorate === "office_holders" &&
        entry.electors?.includes(profile),
    );
    const role = councillor
      ? t`Councillor`
      : group.population
        ? t`Citizen`
        : t`Member`;
    return t`${group.group} · ${role}`;
  }
  const returnLink = resume && (
    <Button type="button" onClick={() => close()}>
      {page === "receipt"
        ? t`Back to my chat result`
        : page === "poll"
          ? t`Back to my poll`
          : t`Back to proposal`}
    </Button>
  );
  if (!edition.community.usesDemoProfiles)
    return (
      <div className="account-link">
        <AppText as="p" variant="edition">
          {name
            ? t`Signed in as ${name}.`
            : t`Use your Polity account to join a group.`}
        </AppText>
        {accountLink}
        <Button onClick={() => close()}>
          <Trans>Back to the paper</Trans>
        </Button>
      </div>
    );
  switch (view) {
    case "join":
    case "signup":
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canCreate) account(penName);
          }}
        >
          {view === "signup" && edition.signupReason && (
            <AppText as="p" variant="edition">
              {edition.signupReason}
            </AppText>
          )}
          <NameField
            label={t`Pen name`}
            placeholder={t`e.g. Scout`}
            value={pen}
            count={penCount}
            taken={duplicate}
            onChange={setPen}
          />
          {penName && duplicate && (
            <AppText as="p" variant="edition" role="alert">
              <Trans>That name is taken. Try a different pen name.</Trans>
            </AppText>
          )}
          <AppText as="small" variant="editionNote">
            <Trans>
              Use a made-up name. Reloading clears this demo profile.
            </Trans>
            {accountLink && (
              <>
                {" "}
                <Trans>For a real account, follow a group invitation.</Trans>
              </>
            )}
          </AppText>
          <Button className="solid" type="submit" disabled={!canCreate}>
            {view === "join" ? (
              <Trans>Create account and ask to join</Trans>
            ) : (
              <Trans>Create demo account</Trans>
            )}
          </Button>
          <PanelLink show={show} to="login">
            <Trans>Already have a profile? Log in</Trans>
          </PanelLink>

          {returnLink}
        </form>
      );
    case "login":
      return (
        <>
          {accountLink && <div className="account-link">{accountLink}</div>}
          <div className="demo-profiles">
            <AppText variant="editionKicker" className="group-kicker" as="h3">
              <Trans>Demo profiles</Trans>
            </AppText>
            {Object.keys(profiles)
              .filter(Boolean)
              .map((profile) => {
                const seat = profileRole(profile);
                return (
                  <div key={profile} className="demo-row">
                    <Avatar name={profile} />
                    <div>
                      <strong>{profile}</strong>
                      <AppText
                        variant="editionNote"
                        as="small"
                        id={`role-${profiles[profile].id}`}
                      >
                        {seat}
                      </AppText>
                    </div>
                    <Button
                      aria-label={t`Log in as ${profile}`}
                      aria-describedby={`role-${profiles[profile].id}`}
                      onClick={() => account(profile)}
                    >
                      <Trans>Log in</Trans>
                      <ChevronRight aria-hidden="true" />
                    </Button>
                  </div>
                );
              })}
          </div>
          <AppText variant="editionNote" as="small">
            <Trans>
              Anyone can try these profiles. Reloading clears demo activity.
            </Trans>
          </AppText>

          <PanelLink show={show} to="signup">
            <Trans>New here? Sign up</Trans>
          </PanelLink>
          {returnLink}
        </>
      );
    case "account": {
      if (!name)
        return (
          <>
            <Button className="solid" onClick={() => show("signup")}>
              <Trans>Sign up</Trans>
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button className="outline" onClick={() => show("login")}>
              <Trans>Log in</Trans>
            </Button>
          </>
        );
      const saved =
        me.saved.length +
        posts.filter((post) => me.savedPosts.includes(post.id)).length;
      const myPost = posts.find((post) => post.writerId === me.id);
      return (
        <>
          <strong className="account-name">
            <Avatar name={name} />
            {name}
          </strong>
          <AppText as="p" variant="edition">
            <Trans>{saved} saved</Trans> ·{" "}
            <Plural
              value={me.following.length}
              one="# group followed"
              other="# groups followed"
            />
          </AppText>
          <Button className="solid" onClick={() => openPage("desk")}>
            <Trans>Your desk</Trans> <ArrowRight />
          </Button>
          {myPost && (
            <Button onClick={() => openPage("author", me.id)}>
              <Trans>My writing</Trans> <ArrowRight />
            </Button>
          )}
          {ownGroups.map(({ id, name: group }) => (
            <Button key={id} onClick={() => openPage("group", id)}>
              {group} <ArrowRight />
            </Button>
          ))}
          <AppText as="p" variant="edition" className="note">
            <Trans>
              Anyone can reopen this demo profile. Logging out clears unfinished
              posts, edits, replies, nominations and proposals. Published
              writing stays visible.
            </Trans>
          </AppText>
          <Button
            className="outline"
            onClick={() => {
              if (edition.hasUnpublishedWork) show("discard");
              else logout();
            }}
          >
            <LogOut />
            <Trans>Log out</Trans>
          </Button>
        </>
      );
    }
    case "discard":
      return (
        <ConfirmationActions
          keep={{ label: t`Stay logged in`, onClick: () => close() }}
          confirm={{ label: t`Discard and log out`, onClick: logout }}
        />
      );
  }
}
