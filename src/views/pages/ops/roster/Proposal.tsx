/* Next week's roster from the Roster Assistant: an editable proposal shown against this week, with
   clashes, missing supervision and uncovered work worked out on the proposed shifts. Nothing is
   published until a person approves it, and publishing is simulated: no messages go out. */

import { useState } from "react";
import { Btn, Card, Check, Chip, Empty } from "../../../../components/ui";
import { clashes, fieldStaff, nameOf, rosterWeek, supervisionGaps, weekDates } from "../../../../ops/calc";
import { ops, toast, useOps } from "../../../../ops/store";
import { addDays, dayLong, dayShort, fmtDate, fmtStamp } from "../../../../ops/time";
import type { Job, Shift } from "../../../../ops/types";
import { I, Ico, cls } from "../kit";
import Board, { BoardLegend } from "./Board";
import { changedFromNow, key, patchShift, proposalUncovered } from "./model";

export default function Proposal({ groupBy, onCell, onAllocate, onCrew }: { groupBy: "region" | "role"; onCell: (pid: string, date: string, mode: "live" | "proposed") => void; onAllocate: (jobId: string, date: string, mode: "live" | "proposed") => void; onCrew: (job: Job, dates: string[]) => void }) {
  const s = useOps();
  const mon = addDays(rosterWeek(s), 7);
  const dates = weekDates(mon);
  const people = fieldStaff(s);
  const [step, setStep] = useState<"idle" | "confirm">("idle");
  const [ack, setAck] = useState(false);
  const [discard, setDiscard] = useState(false);
  const proposed = s.proposed;
  const published = s.shifts.filter((x) => x.date >= mon && x.date <= dates[6]);

  if (!proposed) {
    if (s.rosterPublished && published.length) {
      const cl = clashes(s).filter((c) => c.date >= mon);
      const gaps = supervisionGaps(s).filter((g) => g.date >= mon);
      const clashMap = new Map<string, string[]>();
      for (const c of cl) clashMap.set(key(c.person, c.date), [...(clashMap.get(key(c.person, c.date)) || []), c.text]);
      return (
        <>
          <div className="rs-pub" role="status">
            <Ico d={I.check} size={16} />
            <div>
              <b>Next week's roster was approved and published in Pulse on {fmtStamp(s.rosterPublished)}.</b>
              <span>This was a simulated publish: no WhatsApp, text or email was sent to the crews. {cl.length} clashes and {gaps.length} supervision gaps remain on it. Click any cell to change it.</span>
            </div>
            <Btn variant="secondary" onClick={() => ops.generateRoster()}>
              Propose again
            </Btn>
          </div>
          <Board s={s} dates={dates} shifts={s.shifts} people={people} groupBy={groupBy} clash={clashMap} gaps={new Set(gaps.map((g) => g.jobId + "|" + g.date))} onCell={(p, d) => onCell(p, d, "live")} onMove={(id, p, d) => { ops.moveShift(id, { person: p, date: d }); toast("Roster entry moved"); }} label="Next week's published roster" />
          <BoardLegend />
        </>
      );
    }
    return (
      <Card>
        <Empty
          icon={<Ico d={I.spark} size={20} />}
          title={`No roster for the week of ${fmtDate(mon)} yet`}
          sub="The Roster Assistant drafts it from Blip leave, skills, where people are based and the labour left on each live job. You review and edit it here, and nothing is published until you approve it."
          action={
            <Btn variant="primary" onClick={() => ops.generateRoster()} icon={<Ico d={I.spark} size={14} />}>
              Generate next week's roster
            </Btn>
          }
        />
      </Card>
    );
  }

  const cl = clashes(s, proposed);
  const gaps = supervisionGaps(s, proposed);
  const un = proposalUncovered(s, proposed, mon);
  const changed = new Set(proposed.filter((sh) => changedFromNow(s, sh)).map((sh) => sh.id));
  const clashMap = new Map<string, string[]>();
  for (const c of cl) clashMap.set(key(c.person, c.date), [...(clashMap.get(key(c.person, c.date)) || []), c.text]);
  const gapSet = new Set(gaps.map((g) => g.jobId + "|" + g.date));
  const site = proposed.filter((x) => x.kind === "site");
  const idle = proposed.filter((x) => x.kind === "office" && /unallocated/i.test(x.label));
  const hours = proposed.reduce((a, x) => a + x.hours, 0);
  const issues = cl.length + gaps.length + un.jobs.length + un.needs.length;
  const idleBy = new Map<string, Shift[]>();
  for (const x of idle) idleBy.set(x.person, [...(idleBy.get(x.person) || []), x]);

  return (
    <>
      <div className="rs-prop-head">
        <div>
          <h2>
            Proposed roster, week of {fmtDate(mon)}
            <Chip tone="accent">Draft, not published</Chip>
          </h2>
          <p>
            Drafted by the Roster Assistant from fictional availability, skills and job requirements. {changed.size} entries differ from this week; edit any cell before you approve.
          </p>
        </div>
      </div>

      <div className="ops-kpis rs-kpis" style={{ ["--n" as string]: 6 }}>
        <div><small>Site shifts</small><b>{site.length}</b><em>{new Set(site.map((x) => x.jobId)).size} jobs covered</em></div>
        <div><small>Hours rostered</small><b>{hours}</b><em>{people.length} field staff</em></div>
        <div><small>Changed from this week</small><b>{changed.size}</b><em>Highlighted on the board</em></div>
        <div><small>Clashes</small><b className={cls(cl.length > 0 && "ops-bad")}>{cl.length}</b><em>Leave, double booking, long days</em></div>
        <div><small>Missing supervision</small><b className={cls(gaps.length > 0 && "ops-bad")}>{gaps.length}</b><em>Job-days with no supervisor</em></div>
        <div><small>Uncovered work</small><b className={cls(un.jobs.length + un.needs.length > 0 && "ops-warn")}>{un.jobs.length + un.needs.length}</b><em>{idle.length} unallocated person-days</em></div>
      </div>

      <div className="ops-split rs-split">
        <div className="ops-stack">
          <Board s={s} dates={dates} shifts={proposed} people={people} groupBy={groupBy} clash={clashMap} gaps={gapSet} changed={changed} onCell={(p, d) => onCell(p, d, "proposed")} onMove={(id, p, d) => { patchShift("proposed", id, { person: p, date: d }); toast("Moved in the proposal"); }} label="Proposed roster for next week" />
          <BoardLegend proposal />
        </div>

        <div className="ops-stack ops-sticky">
          <Card title="Approve and publish" meta="Human approval is required">
            {step === "confirm" ? (
              <div className="rs-confirm">
                <p>
                  Publish this roster for the week of <b>{fmtDate(mon)}</b> to Pulse? {site.length} site shifts for {new Set(site.map((x) => x.person)).size} people replace anything already rostered that week.
                </p>
                {issues > 0 && (
                  <p className="rs-note is-bad">
                    Still open: {cl.length} clash{cl.length === 1 ? "" : "es"}, {gaps.length} job-day{gaps.length === 1 ? "" : "s"} without a supervisor, {un.jobs.length + un.needs.length} uncovered.
                  </p>
                )}
                <p className="rs-note">This is a simulated publish. No WhatsApp, text or email is sent to anyone.</p>
                <label className="rs-check">
                  <Check checked={ack} onChange={setAck} label="I have reviewed the proposal" />
                  <span>I have reviewed the proposal{issues ? " and accept the open issues" : ""}</span>
                </label>
                <div className="ops-form-actions">
                  <Btn variant="ghost" onClick={() => { setStep("idle"); setAck(false); }}>Back</Btn>
                  <Btn variant="primary" disabled={!ack} onClick={() => { ops.approveRoster(); setStep("idle"); setAck(false); }}>
                    Approve and publish
                  </Btn>
                </div>
              </div>
            ) : discard ? (
              <div className="rs-confirm">
                <p>Discard this proposal and your edits to it? The current roster is not affected.</p>
                <div className="ops-form-actions">
                  <Btn variant="ghost" onClick={() => setDiscard(false)}>Keep it</Btn>
                  <Btn variant="danger" onClick={() => { ops.discardProposed(); setDiscard(false); toast("Proposal discarded"); }}>Discard</Btn>
                </div>
              </div>
            ) : (
              <div className="rs-approve">
                <p>{issues ? `${issues} issue${issues === 1 ? "" : "s"} to look at first. You can still publish with them open.` : "No clashes, gaps or uncovered work. Ready to publish."}</p>
                <div className="ops-row">
                  <Btn variant="primary" onClick={() => setStep("confirm")}>Approve and publish</Btn>
                  <Btn variant="ghost" onClick={() => setDiscard(true)}>Discard</Btn>
                </div>
              </div>
            )}
          </Card>

          <Card title="Missing supervision" meta={gaps.length ? `${gaps.length} job-day${gaps.length === 1 ? "" : "s"}` : "None"} pad={false}>
            {gaps.length ? (
              <ul className="rs-gaps is-flush">
                {gaps.map((g) => (
                  <li key={g.jobId + g.date}>
                    <span>
                      <b>{g.jobId} {s.jobs.find((j) => j.id === g.jobId)?.title}</b>
                      <small>{dayLong(g.date)} {fmtDate(g.date)}: {g.people.length} on site, no supervisor</small>
                    </span>
                    <Btn size="sm" variant="secondary" onClick={() => onAllocate(g.jobId, g.date, "proposed")}>Allocate</Btn>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rs-ok">Every crew of three or more has a supervisor.</p>
            )}
          </Card>

          <Card title="Clashes" meta={cl.length ? `${cl.length}` : "None"} pad={false}>
            {cl.length ? (
              <ul className="rs-gaps is-flush">
                {cl.map((c) => (
                  <li key={c.person + c.date + c.text}>
                    <span>
                      <b>{nameOf(s, c.person)}</b>
                      <small>{dayShort(c.date)} {fmtDate(c.date)}: {c.text}</small>
                    </span>
                    <Btn size="sm" variant="secondary" onClick={() => onCell(c.person, c.date, "proposed")}>Fix</Btn>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rs-ok">Nobody is double booked or rostered on leave.</p>
            )}
          </Card>

          <Card title="Uncovered work" meta={`${un.jobs.length + un.needs.length} items, ${idleBy.size} people with unallocated days`} pad={false}>
            {un.jobs.length + un.needs.length ? (
              <ul className="rs-gaps is-flush">
                {un.jobs.map((j) => (
                  <li key={j.id}>
                    <span>
                      <b>{j.id} {j.title}</b>
                      <small>{j.region} · {j.stage} · nobody rostered next week</small>
                    </span>
                    <Btn size="sm" variant="secondary" onClick={() => onCrew(j, dates.slice(0, 5))}>Assign</Btn>
                  </li>
                ))}
                {un.needs.map((n) => (
                  <li key={n.id}>
                    <span>
                      <b>{n.label}</b>
                      <small>{dayShort(n.date)} {fmtDate(n.date)} · {n.region}</small>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rs-ok">Every live job has crew next week.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
