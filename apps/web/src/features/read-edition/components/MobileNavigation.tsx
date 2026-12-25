import { useLayoutEffect } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { Bookmark, House, BookOpen, Plus, UsersRound } from "lucide-react";
import { useNavigationHeight } from "../hooks/useNavigationHeight";

import { AppButton } from "@/components/app/AppButton";
import type { Section } from "../model/navigation";
import type { MastheadModel } from "./Masthead";

type Props = {
  nav: MastheadModel["nav"];
  labels: Record<Section, string>;
  onCreate: () => void;
};

export function MobileNavigation({ nav, labels, onCreate }: Props) {
  const { t } = useLingui();
  const bar = useNavigationHeight<HTMLElement>("--polity-nav-height");
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    dataset.phoneNav = "";
    return () => {
      delete dataset.phoneNav;
    };
  }, []);
  const {
    page,
    context: { active },
    front,
    filter,
  } = nav;
  const current = (selected: boolean) =>
    selected ? (page || filter ? "location" : "page") : undefined;
  return (
    <nav ref={bar} className="phone-nav" aria-label={t`Sections`}>
      <AppButton
        aria-current={current(active === "Home")}
        id="phone-Home"
        onClick={(event) => front("Home", "", event.currentTarget)}
      >
        <House />
        {labels.Home}
      </AppButton>
      <AppButton
        id="phone-groups"
        aria-current={
          page === "groups"
            ? "page"
            : active === "Groups"
              ? "location"
              : undefined
        }
        onClick={() => nav.openPage("groups")}
      >
        <BookOpen />
        <Trans>Groups</Trans>
      </AppButton>
      <AppButton
        className="phone-create"
        id="start-writing"
        aria-label={t`Create a post or motion`}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          onCreate();
        }}
      >
        <span aria-hidden="true">
          <Plus />
        </span>
        <Trans>Create</Trans>
      </AppButton>
      <AppButton
        aria-current={current(active === "Following")}
        id="phone-Following"
        onClick={(event) => front("Following", "", event.currentTarget)}
      >
        <UsersRound />
        {labels.Following}
      </AppButton>
      <AppButton
        aria-current={current(active === "Saved")}
        id="phone-Saved"
        onClick={(event) => front("Saved", "", event.currentTarget)}
      >
        <Bookmark />
        {labels.Saved}
      </AppButton>
    </nav>
  );
}
