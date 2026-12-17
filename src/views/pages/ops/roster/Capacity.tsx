/* Contracts-manager capacity: active jobs against the limit, overdue reviews, outstanding issues and
   allocated hours per manager. Select jobs from an overloaded manager, move them to one with room and
   see the load recalculated at once (story 4). */

import { useState } from "react";
import { Btn, Card, Check, Chip, Empty } from "../../../../components/ui";
import { CM_JOB_LIMIT, activeJobs, cmLoads, daysSinceUpdate, isStale, nameOf, supervisionGaps, type CmLoad } from "../../../../ops/calc";
import { openOps } from "../../../../ops/nav";
import { ops, useOps } from "../../../../ops/store";
import { dayLong, fmtDate } from "../../../../ops/time";
import type { Job } from "../../../../ops/types";
import { I, Ico, RefLink, Select, StageChip, Who, cls } from "../kit";
import { loadsIf } from "./model";

const LIMIT = CM_JOB_LIMIT - 1;

export default function Capacity({ onAllocate, initial }: { onAllocate: (jobId: string, date: string) => void; initial?: string | null }) {
  const s = useOps();
  const loads = cmLoads(s);
  const worst = [...loads].sort((a, b) => Number(b.review) - Number(a.review) || b.jobs - a.jobs)[0];
  const [sel, setSel] = useState<string>(initial && loads.some((l) => l.id === initial) ? initial : worst?.id || "");
  const [picked, setPicked] = useState<string[]>([]);
  const room = [...loads].filter((l) => l.id !== sel).sort((a, b) => a.jobs - b.jobs);
  const [to, setTo] = useState<string>(room[0]?.id || "");
  const [confirm, setConfirm] = useState(false);
  const [recalc, setRecalc] = useState<{ moved: string[]; from: string; to: string; before: CmLoad[] } | null>(null);
  const cur = loads.find((l) => l.id === sel);
  const target = to && to !== sel ? to : room[0]?.id || "";
  const preview = loadsIf(s, picked, target);
  const max = Math.max(LIMIT + 4, ...loads.map((l) => l.jobs), ...preview.map((l) => l.jobs));

  const jobs = activeJobs(s)
    .filter((j) => j.cm === sel)
    .sort((a, b) => Number(isStale(s, b)) - Number(isStale(s, a)) || Number(b.stage === "Blocked") - Number(a.stage === "Blocked") || daysSinceUpdate(s, b) - daysSinceUpdate(s, a));
  const gaps = supervisionGaps(s);
  const myGaps = gaps.filter((g) => s.jobs.find((j) => j.id === g.jobId)?.cm === sel);
  const openActs = (j: Job) => s.actions.filter((a) => a.status === "Open" && a.ref?.kind === "job" && a.ref.id === j.id);
  const pickCm = (id: string) => {
    setSel(id);
    setPicked([]);
    setConfirm(false);
    const r = loads.filter((l) => l.id !== id).sort((a, b) => a.jobs - b.jobs)[0];
    if (r) setTo(r.id);
  };
  const toggle = (id: string, on: boolean) => {
    setPicked((p) => (on ? [...p, id] : p.filter((x) => x !== id)));
    setConfirm(false);
  };
  const doMove = () => {
    const before = loads;
    ops.assignCm(picked, target);
    setRecalc({ moved: picked, from: sel, to: target, before });
    setPicked([]);
    setConfirm(false);
  };

  return (
    <div className="rs-cap">
      <div className="rs-cms" role="list">
        {loads.map((l, i) => {
          const p = preview.find((x) => x.id === l.id)!;
          const changing = picked.length > 0 && (l.id === sel || l.id === target);
          return (
            <button key={l.id} type="button" role="listitem" className={cls("rs-cm", sel === l.id && "is-on", l.review && "is-review")} style={{ ["--i" as string]: i }} onClick={() => pickCm(l.id)} aria-pressed={sel === l.id}>
              <span className="rs-cm-top">
                <Who id={l.id} sub={s.people.find((x) => x.id === l.id)?.role.replace("Contracts Manager, ", "")} />
                {l.review ? <Chip tone="bad" dot>Review</Chip> : <Chip tone="ok" dot>Within limits</Chip>}
              </span>
              <span className="rs-cm-load">
                <b className={cls(l.jobs > LIMIT && "ops-bad")}>{changing ? p.jobs : l.jobs}</b>
                <small>
                  active jobs, limit {LIMIT}
                  {changing && p.jobs !== l.jobs ? ` (now ${l.jobs})` : ""}
                </small>
              </span>
              <span className="rs-meter" aria-hidden="true">
                <i style={{ transform: `scaleX(${(changing ? p.jobs : l.jobs) / max})` }} className={cls((changing ? p.jobs : l.jobs) > LIMIT && "is-over")} />
                <b style={{ left: `${(LIMIT / max) * 100}%` }} />
              </span>
              <dl>
                <dt>Overdue reviews</dt>
                <dd className={cls(l.stale >= 3 && "ops-bad")}>{changing ? p.stale : l.stale}</dd>
                <dt>Blocked jobs</dt>
                <dd>{changing ? p.blocked : l.blocked}</dd>
                <dt>Open actions</dt>
                <dd>
                  {l.openActions}
                  {l.overdueActions > 0 && <small className="ops-bad"> {l.overdueActions} overdue</small>}
                </dd>
                <dt>Allocated hours a week</dt>
                <dd>{changing ? p.hours : l.hours}</dd>
                <dt>Over budget</dt>
                <dd>{changing ? p.overBudget : l.overBudget}</dd>
              </dl>
              {l.review && <span className="rs-cm-why">{l.reasons.join("; ")}</span>}
            </button>
          );
        })}
      </div>

      {recalc && (
        <div className="rs-recalc" role="status">
          <Ico d={I.check} size={15} />
          <div>
            <b>
              {recalc.moved.length} job{recalc.moved.length === 1 ? "" : "s"} moved from {nameOf(s, recalc.from)} to {nameOf(s, recalc.to)}: {recalc.moved.join(", ")}.
            </b>
            <span>
              {[recalc.from, recalc.to]
                .map((id) => {
                  const b = recalc.before.find((x) => x.id === id)!;
                  const a = loads.find((x) => x.id === id)!;
                  return `${a.name.split(" ")[0]} ${b.jobs} to ${a.jobs} jobs, ${b.hours} to ${a.hours} h a week, ${a.review ? `still under review (${a.reasons.join("; ")})` : "within limits"}`;
                })
                .join(". ")}
              .
            </span>
          </div>
          <Btn size="sm" variant="ghost" onClick={() => setRecalc(null)}>
            Dismiss
          </Btn>
        </div>
      )}

      <div className="ops-split rs-cap-split">
        <Card
          pad={false}
          title={cur ? `${cur.name}'s active jobs` : "Active jobs"}
          meta={cur ? `${cur.jobs} active, ${cur.stale} without an update in ${s.staleDays} days, ${cur.blocked} blocked. Tick jobs to move them.` : undefined}
          actions={
            <Btn size="sm" variant="ghost" onClick={() => openOps("Jobs", { filter: `cm:${sel}` })} icon={<Ico d={I.arrow} size={13} />}>
              Open in Jobs
            </Btn>
          }
        >
          <div className="ui-table ops-table rs-jobs" style={{ ["--cols" as string]: "28px minmax(200px,2.4fr) minmax(90px,1fr) minmax(120px,1.1fr) minmax(110px,1fr) minmax(110px,1fr)" }} role="table">
            <div className="ui-tr is-head" role="row">
              <div className="ui-td" role="columnheader">
                <Check checked={picked.length > 0 && picked.length === jobs.length} mixed={picked.length > 0 && picked.length < jobs.length} onChange={(v) => setPicked(v ? jobs.map((j) => j.id) : [])} label="Select all" />
              </div>
              <div className="ui-td" role="columnheader">Job</div>
              <div className="ui-td" role="columnheader">Region</div>
              <div className="ui-td" role="columnheader">Stage</div>
              <div className="ui-td" role="columnheader">Last update</div>
              <div className="ui-td" role="columnheader">Issues</div>
            </div>
            {jobs.map((j, i) => {
              const st = isStale(s, j);
              const acts = openActs(j);
              const g = gaps.filter((x) => x.jobId === j.id);
              return (
                <div key={j.id} className={cls("ui-tr", picked.includes(j.id) && "is-selected")} role="row" style={{ ["--i" as string]: Math.min(i, 14) }}>
                  <div className="ui-td" role="cell">
                    <Check checked={picked.includes(j.id)} onChange={(v) => toggle(j.id, v)} label={`Select ${j.id}`} />
                  </div>
                  <div className="ui-td" role="cell">
                    <span className="ops-cell2">
                      <b>
                        <RefLink r={{ kind: "job", id: j.id }} /> {j.title}
                      </b>
                      <small>{j.dept} · {j.client}</small>
                    </span>
                  </div>
                  <div className="ui-td" role="cell">{j.region}</div>
                  <div className="ui-td" role="cell"><StageChip stage={j.stage} /></div>
                  <div className="ui-td" role="cell">
                    <span className={cls("ops-cell2", st && "rs-stale")}>
                      <b>{daysSinceUpdate(s, j)} days ago</b>
                      <small>{st ? "Review overdue" : fmtDate(j.lastUpdate)}</small>
                    </span>
                  </div>
                  <div className="ui-td" role="cell">
                    <span className="rs-issues">
                      {j.stage === "Blocked" && <Chip tone="bad">Blocked</Chip>}
                      {acts.length > 0 && <Chip tone="warn">{acts.length} action{acts.length === 1 ? "" : "s"}</Chip>}
                      {g.length > 0 && <Chip tone="bad">No supervisor</Chip>}
                      {j.stage !== "Blocked" && !acts.length && !g.length && <span className="ops-muted">None</span>}
                    </span>
                  </div>
                </div>
              );
            })}
            {!jobs.length && <div className="ops-empty-row">No active jobs.</div>}
          </div>
        </Card>

        <div className="ops-stack ops-sticky">
          <Card title="Reassign selected jobs" meta={picked.length ? `${picked.length} selected: ${picked.join(", ")}` : "Tick jobs on the left to move them to a manager with capacity."}>
            <div className="rs-move-to">
              <label className="ops-field">
                <span className="ops-field-label">Move to</span>
                <Select value={target} onChange={(v) => { setTo(v); setConfirm(false); }} options={room.map((l) => ({ value: l.id, label: `${l.name}, ${l.jobs} active jobs${l.review ? " (under review)" : ""}` }))} />
              </label>
              {picked.length > 0 && (
                <div className="rs-ba">
                  {[sel, target].map((id) => {
                    const b = loads.find((x) => x.id === id)!;
                    const a = preview.find((x) => x.id === id)!;
                    return (
                      <div key={id}>
                        <small>{b.name}</small>
                        <b>
                          {b.jobs} <Ico d={I.arrow} size={12} /> <span className={cls(a.jobs > LIMIT && "ops-bad")}>{a.jobs}</span> jobs
                        </b>
                        <span>
                          {b.hours} to {a.hours} h a week · {a.stale} overdue reviews
                        </span>
                        <Chip tone={a.review ? "bad" : "ok"} dot>{a.review ? "Still needs review" : "Within limits"}</Chip>
                      </div>
                    );
                  })}
                </div>
              )}
              {confirm ? (
                <div className="rs-confirm">
                  <p>
                    Move <b>{picked.join(", ")}</b> from {nameOf(s, sel)} to <b>{nameOf(s, target)}</b>? Each job's notes record the handover, and blocked jobs pass to the new manager.
                  </p>
                  <div className="ops-form-actions">
                    <Btn variant="ghost" onClick={() => setConfirm(false)}>Back</Btn>
                    <Btn variant="primary" onClick={doMove}>Confirm reassignment</Btn>
                  </div>
                </div>
              ) : (
                <Btn variant="primary" disabled={!picked.length || !target} onClick={() => setConfirm(true)}>
                  Reassign {picked.length || ""} job{picked.length === 1 ? "" : "s"}
                </Btn>
              )}
            </div>
          </Card>

          <Card title="Supervision on their jobs" meta="Weekend work and crews of three or more need a supervisor on site">
            {myGaps.length ? (
              <ul className="rs-gaps">
                {myGaps.map((g) => {
                  const j = s.jobs.find((x) => x.id === g.jobId);
                  return (
                    <li key={g.jobId + g.date}>
                      <span>
                        <b>{g.jobId} {j?.title}</b>
                        <small>
                          {dayLong(g.date)} {fmtDate(g.date)}{g.weekend ? ", weekend" : ""}: {g.people.length} rostered, no supervisor
                        </small>
                      </span>
                      <Btn size="sm" variant="primary" onClick={() => onAllocate(g.jobId, g.date)}>
                        Allocate supervisor
                      </Btn>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty title="Covered" sub={`Every job-day for ${cur?.name.split(" ")[0] || "this manager"} that needs a supervisor has one.`} />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
