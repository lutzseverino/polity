// The public register only describes offices. It never contains an electoral
// roll, personal votes or credentials that could confer permissions.
export type PublicOffice = {
  holder: string;
  featured?: boolean;
  role: string;
  remit: string;
  writerId?: string;
  // A published responsibility, independent of how the officer voted.
  business?: { motion: number; duty: string };
  insignia?:
    | "chair"
    | "treasury"
    | "scribe"
    | "programme"
    | "access"
    | "guest"
    | "projection"
    | "listings"
    | "archive"
    | "branch"
    | "short"
    | "venue"
    | "festival"
    | "bench"
    | "review"
    | "notice"
    | "audit"
    | "elections"
    | "ombud";
};

export type Institution = {
  name: string;
  powers: string;
  elected?: { label: string; responsibility: string; cycle?: string };
  // Published checks are specific to this charter, never inferred from kind.
  check?: { target: string; label: string };
  term: string;
  offices: readonly PublicOffice[];
} & (
  | {
      kind: "council";
      office: string;
      election?: Election;
      petitions?: {
        prompt: string;
        proposals: readonly string[];
        citizenRemit: string;
        councilRemit: string;
      };
    }
  | { kind: "judiciary" | "oversight" | "service" }
);

// Only service duties can sit alongside an equal vote in the direct map.
// The existence and size of any particular ballot do not define the charter.
export function shouldShowPowerMap(bodies: readonly Institution[]) {
  return bodies.some((body) => body.kind !== "service" || !!body.elected);
}

export type CouncilPlace = { selected: number };

// The composer can address a single petition-taking council. The register
// previews the writer's seat. Only the filed ballot grants voting rights.
export function petitionDetails(
  institutions: readonly Institution[] | undefined,
  member: string,
) {
  const bodies = institutions?.filter(
    (body) => body.kind === "council" && body.petitions,
  );
  if (!member || bodies?.length !== 1) return;
  const [body] = bodies;
  if (body.kind !== "council" || !body.petitions || !body.offices.length)
    return;
  return {
    ...body.petitions,
    name: body.name,
    seats: body.offices.length,
    holdsSeat: body.offices.some(({ holder }) => holder === member),
  };
}

// Charter roles identify the seat independently of the current holder.
function slug(name: string) {
  return name.trim().normalize("NFC").toLowerCase().replace(/\s+/gu, "-");
}

export function officeId(office: PublicOffice) {
  return slug(office.role);
}

export function branchId(body: Institution) {
  return slug(body.name);
}

export function findBranch(
  bodies: readonly Institution[],
  branch?: string,
  office?: string,
) {
  return bodies.find((body) =>
    office
      ? body.offices.some((position) => officeId(position) === office)
      : branchId(body) === branch,
  );
}

export type Election = {
  id: string;
  nominationsOpen: boolean;
  nominationsCloseOn: string;
  voteOn: string;
  eligibility: string;
  nextStep: {
    officer: Pick<PublicOffice, "role" | "holder">;
    duty: string;
  };
  prompt: string;
};
