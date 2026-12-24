import {
  Scale,
  ClipboardCheck,
  ScrollText,
  BookOpenCheck,
  Vote,
  MessagesSquare,
  Gavel,
  Coins,
  Feather,
  CalendarDays,
  Captions,
  MicVocal,
  Projector,
  Newspaper,
  LibraryBig,
  Route,
  Film,
  Ticket,
  Trophy,
  Landmark,
} from "lucide-react";
import type { PublicOffice } from "../../model/institutions";
const symbols = {
  bench: Scale,
  review: ClipboardCheck,
  notice: ScrollText,
  audit: BookOpenCheck,
  elections: Vote,
  ombud: MessagesSquare,
  chair: Gavel,
  treasury: Coins,
  scribe: Feather,
  programme: CalendarDays,
  access: Captions,
  guest: MicVocal,
  projection: Projector,
  listings: Newspaper,
  archive: LibraryBig,
  branch: Route,
  short: Film,
  venue: Ticket,
  festival: Trophy,
};
const rosette = Array.from({ length: 96 }, (_, i) => {
  const a = (Math.PI * i) / 48;
  const r = i % 2 ? 53 : 59;
  return [60 + r * Math.sin(a), 60 - r * Math.cos(a)].map(Math.round).join(",");
}).join(" ");
export function Insignia({ mark }: { mark: PublicOffice["insignia"] }) {
  const Icon = mark ? symbols[mark] : Landmark;
  return (
    <svg className="insignia" viewBox="0 0 120 120" aria-hidden="true">
      <polygon points={rosette} fill="currentColor" />
      <g fill="none" stroke="var(--paper)">
        <circle cx="60" cy="60" r="48" strokeWidth="2" />
        <circle cx="60" cy="60" r="43" strokeWidth="5" strokeDasharray="1 2" />
        <circle cx="60" cy="60" r="38" strokeWidth="1.5" />
      </g>
      <Icon
        x="34"
        y="34"
        width="52"
        height="52"
        stroke="var(--paper)"
        strokeWidth="1.7"
      />
    </svg>
  );
}
