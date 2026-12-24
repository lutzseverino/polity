import { createContext } from "react";

export const AvatarSources = createContext<ReadonlyMap<string, string> | null>(
  null,
);
