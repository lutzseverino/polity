import type { Sticker } from "../../model/stickers";

export function ReactionSticker({ sticker }: { sticker: Sticker }) {
  return <img className="reaction-sticker" {...sticker} />;
}
