import { useContext } from "react";
import {
  AppAvatar,
  AppAvatarFallback,
  AppAvatarImage,
} from "@/components/app/AppAvatar";
import { AvatarSources } from "../avatarSources";

export function Avatar({ name }: { name: string }) {
  const src = useContext(AvatarSources)?.get(name);
  return (
    <AppAvatar className="user-avatar" aria-hidden="true">
      {src && <AppAvatarImage src={src} alt="" />}
      <AppAvatarFallback>{Array.from(name.trim())[0]}</AppAvatarFallback>
    </AppAvatar>
  );
}
