import type { ReactNode } from "react";
import { Card, Chip, Empty, IconBtn, Menu } from "../../../../components/ui";
import { ops, useOps } from "../../../../ops/store";
import { openRef } from "../../../../ops/nav";
import { nameOf, STAGE_TONE } from "../../../../ops/calc";
import { fmtDate, fmtStamp, relAge } from "../../../../ops/time";
import type { OpsState, WaMessage } from "../../../../ops/types";
import BrandLogo from "../../../../components/BrandLogo";
import { Ico, I, RefLink, Who, cls } from "../kit";
import ConfirmBtn from "../reports/ConfirmBtn";

type Diff = { field: string; now: ReactNode; after: ReactNode; changed: boolean };

/** What applying a message would change, field by field, against the record as it is now. */
export function diffOf(s: OpsState, w: WaMessage): Diff[] {
  const out: Diff[] = [];
  if (w.jobId) {
    const j = s.jobs.find((x) => x.id === w.jobId);
    if (j) {
      if (w.proposal.stage) out.push({ field: "Stage", now: <Chip tone={STAGE_TONE[j.stage]} dot>{j.stage}</Chip>, after: <Chip tone={STAGE_TONE[w.proposal.stage]} dot>{w.proposal.stage}</Chip>, changed: w.proposal.stage !== j.stage });
      if (w.proposal.progress != null) out.push({ field: "Progress", now: `${j.progress}%`, after: `${w.proposal.progress}%`, changed: w.proposal.progress !== j.progress });
      out.push({ field: "Last update", now: fmtDate(j.lastUpdate), after: fmtDate(s.today), changed: j.lastUpdate !== s.today });
    }
  }
  if (w.ticketId) {
    const t = s.tickets.find((x) => x.id === w.ticketId);
    if (t) {
      if (w.proposal.ticketStatus) out.push({ field: "Ticket status", now: t.status, after: w.proposal.ticketStatus, changed: w.proposal.ticketStatus !== t.status });
      out.push({ field: "Last update", now: fmtDate(t.lastUpdate), after: fmtDate(s.today), changed: t.lastUpdate !== s.today });
    }
  }
  out.push({ field: w.jobId ? "Job timeline" : "Ticket history", now: "", after: `Adds: "${w.proposal.note}"`, changed: true });
  return out;
}

export default function WhatsAppInbox({ highlight }: { highlight?: string | null }) {
  const s = useOps();
  const fresh = s.wa.filter((w) => w.status === "New").sort((a, b) => b.at.localeCompare(a.at));
  const done = s.wa.filter((w) => w.status !== "New").sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="ops-split is-wide-side src-wa">
      <div className="ops-stack">
        {fresh.length ? (
          fresh.map((w, i) => <Message key={w.id} w={w} i={i} on={highlight === w.id} />)
        ) : (
          <Card>
            <Empty icon={<Ico d={I.chat} />} title="Inbox clear" sub="Every WhatsApp update has been applied or dismissed. New messages from site crews appear here as proposed updates." />
          </Card>
        )}
      </div>
      <div className="ops-stack ops-sticky">
        <div className="ops-guide">
          <h4>
            <Ico d={I.bolt} /> How this works
          </h4>
          <ol>
            <li>Crews message the site group as usual. Pulse reads each message and links it to the job or ticket it is about.</li>
            <li>It proposes the update it would make. Nothing changes on the record until you confirm.</li>
            <li>The WhatsApp connector is simulated in this demonstration; no messages are read from or sent to a real phone.</li>
          </ol>
        </div>
        <Card title="Handled" meta={done.length ? `${done.length} message${done.length === 1 ? "" : "s"}` : "None yet"} pad={false}>
          {done.length ? (
            <ul className="src-hist">
              {done.map((w) => (
                <li key={w.id}>
                  <Chip tone={w.status === "Applied" ? "ok" : "neutral"} dot={w.status === "Applied"}>
                    {w.status}
                  </Chip>
                  <span className="ops-cell2">
                    <b>{w.proposal.note}</b>
                    <small>
                      {nameOf(s, w.from)}, {fmtStamp(w.at)}
                    </small>
                  </span>
                  <RefLink r={w.jobId ? { kind: "job", id: w.jobId } : { kind: "ticket", id: w.ticketId! }} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="src-pad ops-dim">Applied and dismissed messages are kept here with the record they changed.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function Message({ w, i, on }: { w: WaMessage; i: number; on: boolean }) {
  const s = useOps();
  const ref = w.jobId ? { kind: "job" as const, id: w.jobId } : { kind: "ticket" as const, id: w.ticketId! };
  const recTitle = w.jobId ? s.jobs.find((j) => j.id === w.jobId)?.title : s.tickets.find((t) => t.id === w.ticketId)?.customer;
  const diff = diffOf(s, w);
  return (
    <Card className={cls("src-msg", on && "is-focus")} style={{ ["--i" as string]: i }}>
      <div className="src-msg-head">
        <Who id={w.from} sub={`${s.people.find((p) => p.id === w.from)?.role || "Site crew"}, ${relAge(w.at)}`} size={30} />
        <span className="src-msg-via">
          <BrandLogo tool="whatsapp" size={16} /> {fmtStamp(w.at)}
        </span>
      </div>
      <div className={cls("src-bubble-row", w.photo && "has-photo")}>
        <p className="src-bubble">{w.text}</p>
        {w.photo && <img className="src-msg-photo" src={w.photo} alt={`Photo sent by ${nameOf(s, w.from)} with this message`} loading="lazy" />}
      </div>
      <div className="src-proposal">
        <div className="src-proposal-head">
          <span>
            <Ico d={I.spark} /> Proposed update to <RefLink r={ref} /> {recTitle}
          </span>
        </div>
        <div className="src-diff" role="table" aria-label="Proposed changes">
          <div className="src-diff-row is-head" role="row">
            <span role="columnheader">Field</span>
            <span role="columnheader">Now</span>
            <span role="columnheader">After</span>
          </div>
          {diff.map((d) => (
            <div key={d.field} className={cls("src-diff-row", d.changed && "is-changed")} role="row">
              <span role="cell">{d.field}</span>
              <span role="cell" className="src-diff-now">{d.now || <span className="ops-muted">Nothing</span>}</span>
              <span role="cell" className="src-diff-after">{d.after}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="ops-row is-end">
        <Menu
          align="end"
          label={`More for ${w.id}`}
          trigger={(_o, toggle) => (
            <IconBtn label={`More for ${w.id}`} onClick={toggle}>
              <Ico d="M5 12h.01 M12 12h.01 M19 12h.01" sw={3} />
            </IconBtn>
          )}
          items={[
            { label: "Dismiss, keep the record as it is", onSelect: () => ops.dismissWa(w.id) },
            { label: `Open ${ref.id}`, onSelect: () => openRef(ref) },
          ]}
        />
        <ConfirmBtn label="Apply update" icon={<Ico d={I.check} />} question={`Change ${ref.id} as shown?`} confirm="Apply" onConfirm={() => ops.applyWa(w.id)} />
      </div>
    </Card>
  );
}
