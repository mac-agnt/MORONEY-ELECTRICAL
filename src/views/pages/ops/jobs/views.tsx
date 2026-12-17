/* The three ways to look at the jobs: a sortable table, a stage pipeline and one lane per
   contracts manager. All three read the same filtered list. */

import { useMemo, useState, type DragEvent } from "react";
import { Avatar, Btn, Check, Chip, IconBtn, Menu } from "../../../../components/ui";
import { mutate, ops, toast, useOps } from "../../../../ops/store";
import { openOps } from "../../../../ops/nav";
import { CM_JOB_LIMIT, cmLoads, daysSinceUpdate, fin, healthOf, isStale, nameOf, supervisionGaps } from "../../../../ops/calc";
import { dayShort, eurK, fmtDate } from "../../../../ops/time";
import { STAGES, type Job, type OpsState, type Stage } from "../../../../ops/types";
import { HealthChip, I, Ico, Select, StageChip, Who, cls } from "../kit";
import type { JobAct } from "./JobDetail";

/** Ask several managers for updates at once: one log line and one toast. */
export function requestMany(s: OpsState, ids: string[]) {
  if (!ids.length) return;
  mutate(
    (d) => {
      for (const id of ids) {
        const j = d.jobs.find((x) => x.id === id);
        if (!j) continue;
        j.notes.unshift({ id: `n-${++d.seq}`, at: new Date().toISOString(), who: d.persona === "sean" ? "sean" : "marie", text: `Update requested from ${nameOf(d, j.cm)}. Sent as an in-app request (no email or WhatsApp sent).`, kind: "system" });
      }
    },
    `Requested updates on ${ids.length} job${ids.length === 1 ? "" : "s"}: ${ids.join(", ")}`,
  );
  const who = [...new Set(ids.map((id) => nameOf(s, s.jobs.find((j) => j.id === id)?.cm).split(" ")[0]))];
  toast(`Update requested on ${ids.length} job${ids.length === 1 ? "" : "s"} from ${who.join(", ")}`);
}

const HEALTH_RANK: Record<string, number> = { "Loss-making": 0, "Over budget": 1, "Margin slipping": 2, "On budget": 3 };

function rowMenu(s: OpsState, j: Job, onOpen: (id: string) => void, act: JobAct) {
  return [
    { label: "Open job record", onSelect: () => onOpen(j.id) },
    { label: "Record update", onSelect: () => act.update(j.id) },
    { label: `Request update from ${nameOf(s, j.cm).split(" ")[0]}`, onSelect: () => ops.requestUpdate(j.id) },
    "divider" as const,
    { label: "Change stage", onSelect: () => act.stage(j.id) },
    j.stage === "Blocked" ? { label: "Update the blocker", onSelect: () => act.editBlock(j.id) } : { label: "Block this job", onSelect: () => act.stage(j.id, "Blocked") },
    { label: "Assign contracts manager", onSelect: () => act.assign([j.id]) },
    "divider" as const,
    { label: "Open in Job Costing", onSelect: () => openOps("Costing", { id: j.id }) },
  ];
}

/* ── table ─────────────────────────────────────────────────────────── */

type SortKey = "id" | "stage" | "cm" | "progress" | "updated" | "value" | "health";

export function JobsTable({ rows, selected, setSelected, onOpen, act, openId }: { rows: Job[]; selected: Set<string>; setSelected: (s: Set<string>) => void; onOpen: (id: string) => void; act: JobAct; openId: string | null }) {
  const s = useOps();
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "updated", dir: -1 });
  const sorted = useMemo(() => {
    const val = (j: Job): number | string => {
      switch (sort.k) {
        case "id":
          return j.id;
        case "stage":
          return STAGES.indexOf(j.stage);
        case "cm":
          return nameOf(s, j.cm);
        case "progress":
          return j.progress;
        case "updated":
          return daysSinceUpdate(s, j);
        case "value":
          return fin(s, j).contract;
        case "health":
          return -HEALTH_RANK[healthOf(s, j).label];
      }
    };
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, s]);
  const all = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const some = rows.some((r) => selected.has(r.id));
  const H = ({ k, label, num }: { k: SortKey; label: string; num?: boolean }) => (
    <div className={cls("ui-td", num && "is-num")} role="columnheader" aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      <button type="button" className={cls("ops-sort", sort.k === k && "is-on")} onClick={() => setSort((p) => (p.k === k ? { k, dir: (p.dir * -1) as 1 | -1 } : { k, dir: num || k === "updated" || k === "health" ? -1 : 1 }))}>
        {label}
        <Ico d={sort.k === k ? (sort.dir === 1 ? I.up : I.down) : I.sort} size={11} sw={2.2} />
      </button>
    </div>
  );
  return (
    <div className="ui-table ops-table jc-table" role="table" aria-label="Jobs">
      <div className="ui-tr is-head" role="row">
        <div className="ui-td" role="columnheader">
          <Check
            checked={all}
            mixed={!all && some}
            label="Select all jobs shown"
            onChange={(v) => {
              const n = new Set(selected);
              rows.forEach((r) => (v ? n.add(r.id) : n.delete(r.id)));
              setSelected(n);
            }}
          />
        </div>
        <H k="id" label="Job" />
        <H k="stage" label="Stage" />
        <H k="cm" label="Contracts manager" />
        <H k="progress" label="Progress" num />
        <H k="updated" label="Last update" />
        <H k="value" label="Contract" num />
        <H k="health" label="Commercial" />
        <div className="ui-td" role="columnheader" />
      </div>
      {sorted.map((j, i) => {
        const stale = isStale(s, j);
        const days = daysSinceUpdate(s, j);
        const f = fin(s, j);
        const overdueReview = j.block && j.block.reviewDate < s.today;
        return (
          <div
            key={j.id}
            role="row"
            tabIndex={0}
            className={cls("ui-tr is-click", openId === j.id && "is-selected", selected.has(j.id) && "is-picked", j.stage === "Blocked" && "is-blocked")}
            style={{ ["--i" as string]: Math.min(i, 14) }}
            onClick={() => onOpen(j.id)}
            onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onOpen(j.id)}
          >
            <div className="ui-td" role="cell">
              <Check
                checked={selected.has(j.id)}
                label={`Select ${j.id}`}
                onChange={(v) => {
                  const n = new Set(selected);
                  if (v) n.add(j.id);
                  else n.delete(j.id);
                  setSelected(n);
                }}
              />
            </div>
            <div className="ui-td jc-jobcell" role="cell">
              <span className="jc-id">{j.id}</span>
              <span className="ops-cell2">
                <b>{j.title}</b>
                {j.block ? <small className="jc-blockline">Blocked: {j.block.reason}</small> : <small>{j.client}, {j.region}</small>}
              </span>
            </div>
            <div className="ui-td" role="cell">
              <StageChip stage={j.stage} />
            </div>
            <div className="ui-td" role="cell">
              <Who id={j.cm} size={22} />
            </div>
            <div className="ui-td is-num" role="cell">
              <span className="jc-pbar" aria-label={`${j.progress}% complete`}>
                <i style={{ transform: `scaleX(${j.progress / 100})` }} />
              </span>
              {j.progress}%
            </div>
            <div className="ui-td" role="cell">
              <span className={cls("jc-upd", stale && "is-stale")}>
                {stale && <Ico d={I.clock} size={12} />}
                {days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} ago`}
                {stale && <em>Stale</em>}
              </span>
            </div>
            <div className="ui-td is-num" role="cell" title={`Contract value ${f.contract.toLocaleString("en-IE")}`}>
              {eurK(f.contract)}
            </div>
            <div className="ui-td" role="cell">
              <HealthChip s={s} job={j} />
            </div>
            <div className="ui-td jc-rowact" role="cell" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              {j.stage === "Blocked" ? (
                <Btn size="sm" variant={overdueReview ? "primary" : "secondary"} onClick={() => act.editBlock(j.id)}>
                  {overdueReview ? "Review now" : "Review block"}
                </Btn>
              ) : stale ? (
                <Btn size="sm" variant="primary" onClick={() => ops.requestUpdate(j.id)}>
                  Chase update
                </Btn>
              ) : null}
              <Menu
                align="end"
                label={`Actions for ${j.id}`}
                trigger={(_o, t) => (
                  <IconBtn label={`More actions for ${j.id}`} onClick={t}>
                    <Ico d="M6 12h.01 M12 12h.01 M18 12h.01" sw={3} />
                  </IconBtn>
                )}
                items={rowMenu(s, j, onOpen, act)}
              />
            </div>
          </div>
        );
      })}
      {!sorted.length && <div className="ops-empty-row">No jobs match these filters. Clear a filter chip above to widen the list.</div>}
    </div>
  );
}

/* ── pipeline ──────────────────────────────────────────────────────── */

export function Pipeline({ rows, onOpen, act }: { rows: Job[]; onOpen: (id: string) => void; act: JobAct }) {
  const s = useOps();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [err, setErr] = useState<{ id: string; text: string } | null>(null);
  const move = (id: string, to: Stage) => {
    const j = s.jobs.find((x) => x.id === id);
    if (!j || j.stage === to) return;
    if (to === "Blocked" || to === "Completed" || to === "Ready for Sign-off") return act.stage(id, to);
    const r = ops.setStage(id, to);
    setErr(r ? { id, text: r } : null);
  };
  return (
    <div className="ops-stack">
      <p className="jc-hint">
        Drag a card to another column to move its stage. Blocking, sign-off and completion open a short form first. Cards can also be opened with Enter.
      </p>
      {err && (
        <div className="jc-refusal" role="alert">
          <Ico d={I.x} size={14} />
          <span>
            <b>{err.id} not moved.</b> {err.text}
          </span>
        </div>
      )}
      <div className="ops-board jc-board">
        {STAGES.map((st) => {
          const list = rows.filter((j) => j.stage === st);
          const value = list.reduce((a, j) => a + fin(s, j).contract, 0);
          return (
            <div
              key={st}
              className={cls("ops-col", over === st && drag && "is-over", st === "Blocked" && "is-blockcol")}
              onDragOver={(e: DragEvent) => {
                if (!drag) return;
                e.preventDefault();
                setOver(st);
              }}
              onDragLeave={() => setOver((o) => (o === st ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || drag;
                setOver(null);
                setDrag(null);
                if (id) move(id, st);
              }}
            >
              <div className="ops-col-head">
                {st}
                <span>
                  {list.length}
                  {value ? `, ${eurK(value)}` : ""}
                </span>
              </div>
              {list.map((j) => {
                const stale = isStale(s, j);
                return (
                  <button
                    key={j.id}
                    type="button"
                    className={cls("ops-card jc-card", drag === j.id && "is-drag")}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", j.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDrag(j.id);
                    }}
                    onDragEnd={() => {
                      setDrag(null);
                      setOver(null);
                    }}
                    onClick={() => onOpen(j.id)}
                  >
                    <span className="jc-card-top">
                      <span className="jc-id">{j.id}</span>
                      <span className={cls("jc-hdot", "is-" + healthOf(s, j).tone)} title={healthOf(s, j).label} aria-label={healthOf(s, j).label} />
                    </span>
                    <b>{j.title}</b>
                    <small>{j.client}</small>
                    {j.block && <span className="jc-card-block">{j.block.reason}</span>}
                    <span className="jc-card-foot">
                      <Avatar name={nameOf(s, j.cm)} size={20} />
                      <span className="jc-pbar is-sm">
                        <i style={{ transform: `scaleX(${j.progress / 100})` }} />
                      </span>
                      <span className="ops-num">{j.progress}%</span>
                    </span>
                    {(stale || healthOf(s, j).tone !== "ok") && (
                      <span className="ops-row jc-card-flags">
                        {stale && <Chip tone="warn">{daysSinceUpdate(s, j)} days stale</Chip>}
                        {healthOf(s, j).tone !== "ok" && <Chip tone={healthOf(s, j).tone}>{healthOf(s, j).label}</Chip>}
                      </span>
                    )}
                  </button>
                );
              })}
              {!list.length && <div className="jc-colempty">{drag ? "Drop here" : "No jobs"}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── contracts managers ────────────────────────────────────────────── */

export function CmLanes({ rows, onOpen, act }: { rows: Job[]; onOpen: (id: string) => void; act: JobAct }) {
  const s = useOps();
  const loads = cmLoads(s).sort((a, b) => Number(b.review) - Number(a.review) || b.jobs - a.jobs);
  return (
    <div className="jc-lanes">
      {loads.map((l) => (
        <Lane key={l.id} cmId={l.id} jobs={rows.filter((j) => j.cm === l.id)} onOpen={onOpen} act={act} />
      ))}
    </div>
  );
}

function Lane({ cmId, jobs, onOpen, act }: { cmId: string; jobs: Job[]; onOpen: (id: string) => void; act: JobAct }) {
  const s = useOps();
  const l = cmLoads(s).find((x) => x.id === cmId)!;
  const [sel, setSel] = useState<Set<string>>(new Set());
  const sorted = [...jobs].sort((a, b) => Number(isStale(s, b)) - Number(isStale(s, a)) || Number(b.stage === "Blocked") - Number(a.stage === "Blocked") || a.id.localeCompare(b.id));
  const staleIds = jobs.filter((j) => isStale(s, j)).map((j) => j.id);
  const gaps = supervisionGaps(s).filter((g) => s.jobs.find((j) => j.id === g.jobId)?.cm === cmId);
  const sups = s.people.filter((p) => p.kind === "supervisor");
  const [sup, setSup] = useState(sups[0]?.id || "");
  const pick = [...sel].filter((id) => jobs.some((j) => j.id === id));
  const load = l.jobs / CM_JOB_LIMIT;
  return (
    <section className={cls("jc-lane", l.review && "is-review")} aria-label={`${l.name}'s jobs`}>
      <div className="jc-lane-head">
        <Who id={cmId} sub={s.people.find((p) => p.id === cmId)?.role.replace("Contracts Manager, ", "")} size={36} />
        <div className="jc-lane-load">
          <span>
            <b className="ops-num">{l.jobs}</b> active of {CM_JOB_LIMIT - 1} a manager can hold
          </span>
          <span className="jc-meter">
            <i className={cls(l.jobs >= CM_JOB_LIMIT ? "is-bad" : l.jobs >= CM_JOB_LIMIT - 2 ? "is-warn" : "is-ok")} style={{ transform: `scaleX(${Math.min(1, load)})` }} />
          </span>
        </div>
        <dl className="jc-lane-stats">
          <div className={cls(l.stale >= 3 && "is-bad")}>
            <dt>Overdue reviews</dt>
            <dd>{l.stale}</dd>
          </div>
          <div className={cls(l.blocked > 0 && "is-warn")}>
            <dt>Blocked</dt>
            <dd>{l.blocked}</dd>
          </div>
          <div className={cls(l.overBudget > 0 && "is-warn")}>
            <dt>Over budget</dt>
            <dd>{l.overBudget}</dd>
          </div>
          <div className={cls(l.overdueActions > 0 && "is-bad")}>
            <dt>Actions open</dt>
            <dd>{l.openActions}</dd>
          </div>
        </dl>
        {l.review ? <p className="jc-lane-why">Workload review: {l.reasons.join("; ")}.</p> : <p className="jc-lane-why is-ok">Workload within limits.</p>}
        <div className="ops-row">
          {staleIds.length > 0 && (
            <Btn size="sm" variant="primary" onClick={() => requestMany(s, staleIds)}>
              Chase {staleIds.length} stale
            </Btn>
          )}
          {pick.length > 0 && (
            <Btn size="sm" onClick={() => act.assign(pick)}>
              Reassign {pick.length} selected
            </Btn>
          )}
        </div>
      </div>
      <div className="jc-lane-body">
        {gaps.map((g) => (
          <div key={g.jobId + g.date} className="jc-gap is-lane">
            <div>
              <b>
                {g.jobId}, {dayShort(g.date)} {fmtDate(g.date)}: {g.people.length} rostered, no supervisor
              </b>
              <small>{g.people.map((p) => nameOf(s, p).split(" ")[0]).join(", ")}. {g.weekend ? "Weekend work needs a supervisor on site." : "Three or more on site needs a supervisor."}</small>
            </div>
            <Select value={sup} onChange={setSup} options={sups.map((p) => ({ value: p.id, label: p.name }))} aria-label="Supervisor to allocate" />
            <Btn size="sm" variant="primary" onClick={() => ops.assignSupervisor(g.jobId, g.date, sup)}>
              Allocate
            </Btn>
          </div>
        ))}
        <div className="jc-lane-jobs">
          {sorted.map((j) => {
            const stale = isStale(s, j);
            return (
              <div key={j.id} className={cls("jc-mini", sel.has(j.id) && "is-picked", stale && "is-stale", j.stage === "Blocked" && "is-blocked")}>
                <Check
                  checked={sel.has(j.id)}
                  label={`Select ${j.id} to reassign`}
                  onChange={(v) => {
                    const n = new Set(sel);
                    if (v) n.add(j.id);
                    else n.delete(j.id);
                    setSel(n);
                  }}
                />
                <button type="button" className="jc-mini-main" onClick={() => onOpen(j.id)}>
                  <span className="jc-mini-top">
                    <span className="jc-id">{j.id}</span>
                    <StageChip stage={j.stage} />
                  </span>
                  <b>{j.title}</b>
                  <small>
                    {j.dept}, {j.region}. {stale ? <em>No update for {daysSinceUpdate(s, j)} days</em> : `Updated ${fmtDate(j.lastUpdate)}`}
                  </small>
                </button>
              </div>
            );
          })}
          {!sorted.length && <p className="ops-dim">No jobs for {l.name.split(" ")[0]} under these filters.</p>}
        </div>
      </div>
    </section>
  );
}
