// A roadmap phase's "Certifications & badges" group (M21, design spec 21.3): the last thing in the
// phase card. Server Component; the disclosure, the live counts and the filter's hiding are small
// client parts (PhaseExtrasDisclosure). Its rows are the same items as on Certifications and
// Courses & badges (same ids), so one tick shows on both pages; they never count in the phase's count.
import Link from "next/link";
import { useId } from "react";
import { BADGES_LINE, type PhaseExtrasModel, extrasRows } from "@/lib/views";
import { ItemRow } from "./ItemRow";
import { ExtrasBlock, LiveCount, PhaseExtrasDisclosure } from "./PhaseExtrasDisclosure";
import { NameWithCode, StatusChip } from "./ui";

/** The head of a block: an h3 on the left, the chip and count on the right (wrapping like a Card head). */
const BLOCK_HEAD = "flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3";
const LINK = "font-semibold text-accent underline underline-offset-2";

export function PhaseExtras({ extras, readOnly }: { extras: PhaseExtrasModel; readOnly: boolean }) {
  const rows = extrasRows(extras);
  return (
    <PhaseExtrasDisclosure member={extras.member} phaseName={extras.phaseName} rows={rows.map((r) => ({ id: r.id, done: r.done }))}>
      {extras.certs.map((block) => (
        <CertBlock key={block.key} block={block} readOnly={readOnly} />
      ))}
      {extras.prep.length > 0 && (
        <div className="grid gap-3 px-4 py-3">
          {extras.prep.map((line) => (
            <p key={line.key} className="type-body max-w-[34em]">
              Prepare here for{" "}
              <Link href={line.href} className={`${LINK} [overflow-wrap:anywhere]`}>
                <NameWithCode name={line.name} />
              </Link>
              <span className="type-small block text-muted">{line.date}</span>
            </p>
          ))}
        </div>
      )}
      {extras.badges.length > 0 && <BadgesBlock extras={extras} readOnly={readOnly} />}
      {extras.summary && (
        <p className="type-small px-4 py-3">
          Badges to earn before applying:{" "}
          <span className="type-num">
            {extras.summary.done} of {extras.summary.total}
          </span>
          {" · "}
          <Link href="/courses?tag=before-applying" className={`${LINK} inline-block min-h-6`}>
            See them on Courses &amp; badges
          </Link>
        </p>
      )}
    </PhaseExtrasDisclosure>
  );
}

function CertBlock({ block, readOnly }: { block: PhaseExtrasModel["certs"][number]; readOnly: boolean }) {
  const titleId = useId();
  const ids = block.rows.map((r) => r.id);
  return (
    <ExtrasBlock ids={ids}>
      <div className={BLOCK_HEAD}>
        <h3 id={titleId} className="type-body-strong min-w-0 flex-[1_1_200px] [overflow-wrap:anywhere]">
          <NameWithCode name={block.name} />
        </h3>
        <div className="flex items-center gap-3 self-start whitespace-nowrap">
          <StatusChip chip={block.chip} />
          <LiveCount ids={ids} />
        </div>
      </div>
      <p className="type-small max-w-[34em] px-4 pb-1 text-muted">{block.sub}</p>
      <ul aria-labelledby={titleId}>
        {block.rows.map((r) => (
          <ItemRow key={r.id} row={r} readOnly={readOnly} inList />
        ))}
      </ul>
    </ExtrasBlock>
  );
}

function BadgesBlock({ extras, readOnly }: { extras: PhaseExtrasModel; readOnly: boolean }) {
  const titleId = useId();
  const ids = extras.badges.map((r) => r.id);
  return (
    <ExtrasBlock ids={ids}>
      <div className={BLOCK_HEAD}>
        <h3 id={titleId} className="type-body-strong min-w-0 flex-[1_1_200px]">
          Badges
        </h3>
        <LiveCount ids={ids} className="self-start" />
      </div>
      {extras.anyBeforeApplying && <p className="type-small max-w-[34em] px-4 pb-1 text-muted">{BADGES_LINE}</p>}
      <ul aria-labelledby={titleId}>
        {extras.badges.map((r) => (
          <ItemRow key={r.id} row={r} readOnly={readOnly} inList />
        ))}
      </ul>
    </ExtrasBlock>
  );
}
