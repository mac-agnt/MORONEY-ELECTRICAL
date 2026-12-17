/* The job record: one wide drawer with every part of a job, from the current position to the
   activity history. Blocked jobs open with "What is holding this job up?". */

import { useMemo, useState, type ReactNode } from "react";
import { Btn, Chip, Drawer, IconBtn, Menu, Tabs, Check } from "../../../../components/ui";
import { mutate, ops, useOps } from "../../../../ops/store";
import { openOps } from "../../../../ops/nav";
import { KINDS, KIND_LABEL, completionBlockers, daysSinceUpdate, fin, healthOf, isStale, nameOf, person, supervisionGaps } from "../../../../ops/calc";
import { addDays, daysBetween, dayShort, eur, fmtDate, fmtStamp, isoWeek, pct, relAge } from "../../../../ops/time";
import { STAGES, type Job, type OpsState, type Stage } from "../../../../ops/types";
import { CostBar, D, Field, HealthChip, I, Ico, Input, Legend, Money, RefLink, Select, StageChip, TextArea, Who, cls } from "../kit";

export type JobAct = {
  stage: (id: string, st?: Stage) => void;
  update: (id: string) => void;
  assign: (ids: string[]) => void;
  editBlock: (id: string) => void;
};

const SECTIONS = [
  ["overview", "Overview"],
  ["budget", "Budget vs actual"],
  ["labour", "Labour"],
  ["materials", "Materials & POs"],
  ["programme", "Programme"],
  ["visits", "Site visits"],
  ["corr", "Correspondence"],
  ["docs", "Documents"],
  ["issues", "Issues"],
  ["quality", "Quality"],
  ["activity", "Activity"],
] as const;
type Sec = (typeof SECTIONS)[number][0];

export function JobDetail({ jobId, onClose, act }: { jobId: string | null; onClose: () => void; act: JobAct }) {
  const s = useOps();
  const job = jobId ? s.jobs.find((j) => j.id === jobId) : undefined;
  return (
    <Drawer
      open={!!job}
      onClose={onClose}
      width={920}
      title={job ? `${job.id} ${job.title}` : ""}
      sub={job ? `${job.client}. ${job.site}` : undefined}
      actions={
        job && (
          <>
            <Btn variant="primary" size="sm" icon={<Ico d={I.plus} size={13} />} onClick={() => act.update(job.id)}>
              Record update
            </Btn>
            <Menu
              align="end"
              label="Job actions"
              trigger={(_o, t) => (
                <IconBtn label="More actions" onClick={t}>
                  <Ico d="M6 12h.01 M12 12h.01 M18 12h.01" sw={3} />
                </IconBtn>
              )}
              items={[
                { label: "Change stage", onSelect: () => act.stage(job.id) },
                { label: job.stage === "Blocked" ? "Update the blocker" : "Block this job", onSelect: () => (job.stage === "Blocked" ? act.editBlock(job.id) : act.stage(job.id, "Blocked")) },
                { label: "Assign contracts manager", onSelect: () => act.assign([job.id]) },
                { label: `Request an update from ${nameOf(s, job.cm).split(" ")[0]}`, onSelect: () => ops.requestUpdate(job.id) },
                "divider",
                { label: "Open in Job Costing", onSelect: () => openOps("Costing", { id: job.id }) },
              ]}
            />
          </>
        )
      }
    >
      {job && <Body key={job.id} job={job} s={s} act={act} />}
    </Drawer>
  );
}

function Body({ job, s, act }: { job: Job; s: OpsState; act: JobAct }) {
  const [sec, setSec] = useState<Sec>("overview");
  const counts = useMemo(() => {
    const mats = s.materials.filter((m) => m.jobId === job.id);
    const qa = s.quality.filter((q) => q.jobId === job.id && q.status !== "Closed");
    const acts = s.actions.filter((a) => a.ref?.kind === "job" && a.ref.id === job.id && a.status === "Open");
    const openMats = mats.filter((m) => !["Delivered", "Installed"].includes(m.stage));
    return {
      materials: mats.length,
      quality: qa.length,
      issues: (job.block ? 1 : 0) + openMats.length + qa.length + acts.length,
      corr: job.notes.filter((n) => n.kind === "email" || n.kind === "whatsapp").length + s.wa.filter((w) => w.jobId === job.id).length,
      docs: job.docs.length,
    };
  }, [s, job]);
  const stale = isStale(s, job);
  return (
    <>
      <JobHero job={job} s={s} stale={stale} />
      {job.block && <HoldPanel job={job} s={s} act={act} />}
      <div className="jc-dtabs">
        <Tabs
          label="Job sections"
          value={sec}
          onPick={(v) => setSec(v as Sec)}
          items={SECTIONS.map(([id, label]) => ({ id, label, count: id === "materials" ? counts.materials || "" : id === "quality" ? counts.quality || "" : id === "issues" ? counts.issues || "" : id === "corr" ? counts.corr || "" : id === "docs" ? counts.docs || "" : "" }))}
        />
      </div>
      <div className="jc-dsec" key={sec}>
        {sec === "overview" && <Overview job={job} s={s} act={act} stale={stale} />}
        {sec === "budget" && <Budget job={job} s={s} />}
        {sec === "labour" && <Labour job={job} s={s} />}
        {sec === "materials" && <Materials job={job} s={s} />}
        {sec === "programme" && <Programme job={job} s={s} />}
        {sec === "visits" && <Visits job={job} s={s} />}
        {sec === "corr" && <Correspondence job={job} s={s} />}
        {sec === "docs" && <Docs job={job} s={s} />}
        {sec === "issues" && <Issues job={job} s={s} act={act} />}
        {sec === "quality" && <Quality job={job} s={s} />}
        {sec === "activity" && <Activity job={job} s={s} />}
      </div>
    </>
  );
}

/* ── header ────────────────────────────────────────────────────────── */

function JobHero({ job, s, stale }: { job: Job; s: OpsState; stale: boolean }) {
  return (
    <div className={cls("jc-hero", !job.photo && "no-photo")}>
      {job.photo && <img className="jc-hero-img" src={job.photo} alt={`${job.site}, site photo`} />}
      <div className="jc-hero-body">
        <div className="ops-row">
          <StageChip stage={job.stage} />
          <HealthChip s={s} job={job} />
          {stale && (
            <Chip tone="warn">
              <Ico d={I.clock} size={12} />
              No update for {daysSinceUpdate(s, job)} days
            </Chip>
          )}
          <Chip>{job.dept}</Chip>
          <Chip>{job.region}</Chip>
        </div>
        <div className="jc-hero-grid">
          <Who id={job.cm} sub="Contracts manager" size={30} />
          <Who id={job.supervisor} sub={job.supervisor ? "Site supervisor" : "No supervisor allocated"} size={30} />
          <div className="jc-hero-kv">
            <small>Programme</small>
            <b>
              {fmtDate(job.start)} to {fmtDate(job.finish)}
            </b>
          </div>
        </div>
        <div className="jc-hero-prog">
          <span>Progress</span>
          <span className="jc-bar">
            <i style={{ transform: `scaleX(${job.progress / 100})` }} />
          </span>
          <b className="ops-num">{job.progress}%</b>
        </div>
      </div>
    </div>
  );
}

/* ── what is holding this job up ───────────────────────────────────── */

function HoldPanel({ job, s, act }: { job: Job; s: OpsState; act: JobAct }) {
  const b = job.block!;
  const days = daysBetween(b.since, s.today);
  const overdue = b.reviewDate < s.today;
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="ops-hold jc-hold" aria-label="What is holding this job up?">
      <h4>
        <Ico d={I.flag} size={14} />
        What is holding this job up?
      </h4>
      <p>{b.reason}</p>
      <dl>
        <dt>Accountable owner</dt>
        <dd>{nameOf(s, b.owner)}</dd>
        <dt>Next action</dt>
        <dd>{b.nextAction}</dd>
        <dt>Review date</dt>
        <dd>
          {fmtDate(b.reviewDate)}{" "}
          {overdue ? (
            <Chip tone="bad">Review overdue by {daysBetween(b.reviewDate, s.today)} day{daysBetween(b.reviewDate, s.today) === 1 ? "" : "s"}</Chip>
          ) : (
            <span className="ops-dim">in {daysBetween(s.today, b.reviewDate)} day{daysBetween(s.today, b.reviewDate) === 1 ? "" : "s"}</span>
          )}
        </dd>
        <dt>Blocked for</dt>
        <dd>
          {days} day{days === 1 ? "" : "s"}, since {fmtDate(b.since)}
        </dd>
      </dl>
      <div className="ops-row jc-hold-actions">
        <Btn variant="primary" size="sm" onClick={() => act.editBlock(job.id)}>
          Update block
        </Btn>
        <Btn
          size="sm"
          onClick={() => {
            const r = ops.setStage(job.id, "In Progress");
            setErr(r);
          }}
        >
          Unblock, back to In Progress
        </Btn>
      </div>
      {err && <p className="ops-field-error">{err}</p>}
    </section>
  );
}

/* ── overview ──────────────────────────────────────────────────────── */

function Overview({ job, s, act, stale }: { job: Job; s: OpsState; act: JobAct; stale: boolean }) {
  const f = fin(s, job);
  const latest = job.notes.find((n) => n.kind === "update" || n.kind === "decision" || n.kind === "whatsapp") || job.notes[0];
  const idx = STAGES.indexOf(job.stage);
  const total = Math.max(1, daysBetween(job.start, job.finish));
  const elapsed = Math.min(1, Math.max(0, daysBetween(job.start, s.today) / total));
  const ahead = job.progress / 100 - elapsed;
  return (
    <div className="jc-two">
      <div className="ops-stack">
        <div className="jc-panel">
          <h4>Current position</h4>
          {latest ? (
            <>
              <p className="jc-quote">{latest.text}</p>
              <small className="ops-dim">
                {nameOf(s, latest.who)}, {fmtStamp(latest.at)}
              </small>
            </>
          ) : (
            <p className="ops-dim">No update recorded yet.</p>
          )}
          <div className={cls("jc-stale", stale && "is-stale")}>
            <Ico d={I.clock} size={13} />
            <span>
              Last update {fmtDate(job.lastUpdate)}, {daysSinceUpdate(s, job)} day{daysSinceUpdate(s, job) === 1 ? "" : "s"} ago.{" "}
              {stale ? `Stale: the threshold is ${s.staleDays} days.` : `Fresh for another ${Math.max(0, s.staleDays - daysSinceUpdate(s, job))} days.`}
            </span>
            {stale && (
              <Btn size="sm" onClick={() => ops.requestUpdate(job.id)}>
                Request update
              </Btn>
            )}
          </div>
        </div>
        <div className="jc-panel">
          <h4>Stage</h4>
          <ol className="jc-stepper">
            {STAGES.map((st, i) => (
              <li key={st}>
                <button type="button" className={cls(i < idx && "is-done", i === idx && "is-now", st === "Blocked" && "is-block")} onClick={() => st !== job.stage && act.stage(job.id, st)} aria-current={i === idx ? "step" : undefined} disabled={st === job.stage}>
                  <i />
                  <span>{st}</span>
                </button>
              </li>
            ))}
          </ol>
          <small className="ops-dim">Pick a stage to move the job. Blocking asks for the reason, owner, next action and review date.</small>
        </div>
        <div className="jc-panel">
          <h4>Programme position</h4>
          <p className="jc-plain">
            {Math.round(elapsed * 100)}% of the programme has elapsed and the job is {job.progress}% complete.{" "}
            {job.stage === "Completed" ? "Completed." : Math.abs(ahead) < 0.05 ? "That is on programme." : ahead > 0 ? `That is ahead by about ${Math.round(ahead * 100)} points.` : `That is behind by about ${Math.round(-ahead * 100)} points.`}{" "}
            Finish due {fmtDate(job.finish)}{daysBetween(s.today, job.finish) >= 0 ? `, in ${daysBetween(s.today, job.finish)} days.` : `, ${-daysBetween(s.today, job.finish)} days ago.`}
          </p>
        </div>
      </div>
      <div className="ops-stack">
        <div className="jc-panel">
          <h4>Commercial position</h4>
          <div className="jc-money">
            <div>
              <small>Contract</small>
              <Money v={f.contract} />
            </div>
            <div>
              <small>Forecast final cost</small>
              <Money v={f.ffc} />
            </div>
            <div>
              <small>Forecast GP</small>
              <Money v={f.gp} tone={f.gp < 0 ? "bad" : undefined} />
            </div>
            <div>
              <small>Margin</small>
              <span className={cls("ops-num", f.margin < f.budgetMargin - 0.02 && "is-bad")}>{pct(f.margin)}</span>
            </div>
          </div>
          <p className="jc-plain">
            {f.variance < 0 ? `Forecast ${eur(-f.variance)} over the revised budget of ${eur(f.budget)}.` : `Forecast ${eur(f.variance)} inside the revised budget of ${eur(f.budget)}.`} {healthOf(s, job).label}.
          </p>
          <Btn size="sm" icon={<Ico d={I.arrow} size={13} />} onClick={() => openOps("Costing", { id: job.id })}>
            Open in Job Costing
          </Btn>
        </div>
        <div className="jc-panel">
          <h4>Details</h4>
          <dl className="ops-kv">
            <dt>Client</dt>
            <dd>{job.client}</dd>
            <dt>Site</dt>
            <dd>{job.site}</dd>
            <dt>Department</dt>
            <dd>{job.dept}</dd>
            <dt>Region</dt>
            <dd>{job.region}</dd>
            <dt>Contracts manager</dt>
            <dd>{nameOf(s, job.cm)}</dd>
            <dt>Supervisor</dt>
            <dd>{job.supervisor ? nameOf(s, job.supervisor) : "None allocated"}</dd>
            <dt>Crew</dt>
            <dd>{job.crew.length ? `${job.crew.length} people` : "None assigned"}</dd>
            {job.tenderId && (
              <>
                <dt>From tender</dt>
                <dd>
                  <RefLink r={{ kind: "tender", id: job.tenderId }} />
                </dd>
              </>
            )}
            {job.recovery && (
              <>
                <dt>Recovery plan</dt>
                <dd>{job.recovery}</dd>
              </>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}

/* ── budget vs actual ──────────────────────────────────────────────── */

function Budget({ job, s }: { job: Job; s: OpsState }) {
  const f = fin(s, job);
  const max = Math.max(...KINDS.map((k) => Math.max(f.forecast[k], f.budgetSplit[k])));
  return (
    <div className="ops-stack">
      <div className="jc-money is-6">
        <div>
          <small>Contract (with approved variations)</small>
          <Money v={f.contract} />
        </div>
        <div>
          <small>Revised budget</small>
          <Money v={f.budget} />
        </div>
        <div>
          <small>Actual to date</small>
          <Money v={f.actualTotal} />
        </div>
        <div>
          <small>Committed</small>
          <Money v={f.committedTotal} />
        </div>
        <div>
          <small>Estimate to complete</small>
          <Money v={f.etc.labour + f.etc.materials + f.etc.subcontract} />
        </div>
        <div>
          <small>Forecast final cost</small>
          <Money v={f.ffc} />
        </div>
        <div>
          <small>Forecast GP</small>
          <Money v={f.gp} tone={f.gp < 0 ? "bad" : undefined} />
        </div>
        <div>
          <small>Margin, budgeted {pct(f.budgetMargin)}</small>
          <span className={cls("ops-num", f.margin < f.budgetMargin - 0.02 && "is-bad")}>{pct(f.margin)}</span>
        </div>
      </div>
      <div className="jc-panel">
        <h4>By cost type</h4>
        <div className="jc-kinds">
          <div className="jc-kinds-row is-head">
            <span>Type</span>
            <span>Budget</span>
            <span>Actual</span>
            <span>Committed</span>
            <span>To complete</span>
            <span>Forecast</span>
            <span>Variance</span>
          </div>
          {KINDS.map((k) => {
            const v = f.budgetSplit[k] - f.forecast[k];
            return (
              <div key={k} className="jc-kinds-row">
                <span>
                  <b>{KIND_LABEL[k]}</b>
                  <CostBar actual={f.actual[k]} committed={f.committed[k]} etc={f.etc[k]} budget={f.budgetSplit[k]} max={max} />
                </span>
                <Money v={f.budgetSplit[k]} />
                <Money v={f.actual[k]} />
                <Money v={f.committed[k]} />
                <Money v={f.etc[k]} />
                <Money v={f.forecast[k]} />
                <Variance v={v} />
              </div>
            );
          })}
          <div className="jc-kinds-row is-total">
            <span>
              <b>Total</b>
            </span>
            <Money v={f.budget} />
            <Money v={f.actualTotal} />
            <Money v={f.committedTotal} />
            <Money v={f.etc.labour + f.etc.materials + f.etc.subcontract} />
            <Money v={f.ffc} />
            <Variance v={f.variance} />
          </div>
        </div>
        <Legend items={[{ label: "Actual", cls: "is-actual" }, { label: "Committed (orders placed)", cls: "is-committed" }, { label: "To complete", cls: "is-etc" }, { label: "Budget", cls: "is-budget" }]} />
        <small className="ops-dim">Forecast = actual + committed + to complete. A delivered order moves from committed to actual, so nothing is counted twice.</small>
      </div>
      <div className="jc-panel">
        <h4>Variations</h4>
        {job.variations.length ? (
          <ul className="jc-list">
            {job.variations.map((v) => (
              <li key={v.id}>
                <b>{v.id}</b>
                <span>{v.title}</span>
                <Money v={v.value} />
                <Chip tone={v.status === "Approved" ? "ok" : "warn"}>{v.status}</Chip>
              </li>
            ))}
          </ul>
        ) : (
          <p className="ops-dim">No variations on this job.</p>
        )}
        <Btn size="sm" icon={<Ico d={I.arrow} size={13} />} onClick={() => openOps("Costing", { id: job.id })}>
          Open in Job Costing
        </Btn>
      </div>
    </div>
  );
}

export function Variance({ v }: { v: number }) {
  if (Math.abs(v) < 1) return <span className="ops-num ops-dim">€0</span>;
  return (
    <span className={cls("ops-num", v < 0 ? "is-bad" : "is-ok")} title={v < 0 ? "Over budget" : "Under budget"}>
      {v < 0 ? "-" : "+"}
      {eur(Math.abs(v))}
    </span>
  );
}

/* ── labour ────────────────────────────────────────────────────────── */

function Labour({ job, s }: { job: Job; s: OpsState }) {
  const hours = s.txns.filter((t) => t.jobId === job.id && t.hours);
  const totalH = hours.reduce((a, t) => a + (t.hours || 0), 0);
  const weeks = Array.from({ length: 8 }, (_, i) => isoWeek(addDays(s.today, -7 * (7 - i))));
  const byWeek = weeks.map((w) => hours.filter((t) => t.week === w).reduce((a, t) => a + (t.hours || 0), 0));
  const maxW = Math.max(1, ...byWeek);
  const shifts = s.shifts.filter((x) => x.jobId === job.id && x.kind === "site").sort((a, b) => a.date.localeCompare(b.date));
  const gaps = supervisionGaps(s).filter((g) => g.jobId === job.id);
  const sups = s.people.filter((p) => p.kind === "supervisor");
  const [pick, setPick] = useState(sups[0]?.id || "");
  return (
    <div className="ops-stack">
      {gaps.map((g) => (
        <div key={g.date} className="jc-gap">
          <div>
            <b>
              {dayShort(g.date)} {fmtDate(g.date)}: {g.people.length} people rostered, no supervisor
            </b>
            <small>{g.people.map((p) => nameOf(s, p)).join(", ")}. {g.weekend ? "Weekend work always needs a supervisor on site." : "Three or more on site needs a supervisor."}</small>
          </div>
          <Select value={pick} onChange={setPick} options={sups.map((p) => ({ value: p.id, label: p.name }))} aria-label="Supervisor" />
          <Btn variant="primary" size="sm" onClick={() => ops.assignSupervisor(job.id, g.date, pick)}>
            Allocate
          </Btn>
        </div>
      ))}
      <div className="jc-two">
        <div className="jc-panel">
          <h4>Assigned workforce</h4>
          <div className="jc-crew">
            <Who id={job.supervisor} sub={job.supervisor ? `Supervisor, ${person(s, job.supervisor)?.phone || "no phone on file"}` : "No supervisor allocated"} />
            {job.crew.map((c) => {
              const p = person(s, c);
              return <Who key={c} id={c} sub={p ? `${p.role}, ${p.skills.slice(0, 2).join(", ") || "general"}` : undefined} />;
            })}
            {!job.crew.length && <p className="ops-dim">Nobody assigned yet. Allocate the crew on Workforce & Rostering.</p>}
          </div>
          <Btn size="sm" icon={<Ico d={I.arrow} size={13} />} onClick={() => openOps("Roster", { tab: "board" })}>
            Open roster
          </Btn>
        </div>
        <div className="jc-panel">
          <h4>Hours from Blip</h4>
          <p className="jc-plain">
            <b className="ops-num">{totalH.toLocaleString("en-IE")} h</b> booked to this job, {eur(hours.reduce((a, t) => a + t.amount, 0))} of labour posted.
          </p>
          <div className="jc-weeks" aria-label="Hours by week">
            {weeks.map((w, i) => (
              <div key={w} title={`Week ${w}: ${byWeek[i]} h`}>
                <span style={{ transform: `scaleY(${byWeek[i] / maxW})` }} />
                <small>W{w}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="jc-panel">
        <h4>Rostered on this job</h4>
        {shifts.length ? (
          <ul className="jc-list is-shifts">
            {shifts.map((x) => (
              <li key={x.id}>
                <span className="ops-date">
                  {dayShort(x.date)} {fmtDate(x.date)}
                </span>
                <b>{nameOf(s, x.person)}</b>
                <span className="ops-dim">{x.label}</span>
                <span className="ops-num">{x.hours} h</span>
                {x.lead ? <Chip tone="ok">Supervising</Chip> : <span />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="ops-dim">No shifts on the current roster.</p>
        )}
      </div>
    </div>
  );
}

/* ── materials ─────────────────────────────────────────────────────── */

const MAT_TONE: Record<string, "neutral" | "info" | "warn" | "ok" | "accent"> = { Requested: "neutral", Sourcing: "info", "Quotation Received": "info", "Awaiting Approval": "warn", Ordered: "accent", Delivered: "ok", Installed: "ok" };

function Materials({ job, s }: { job: Job; s: OpsState }) {
  const mats = s.materials.filter((m) => m.jobId === job.id);
  return (
    <div className="ops-stack">
      {mats.length ? (
        <div className="jc-mats">
          {mats.map((m) => {
            const late = m.stage === "Ordered" && m.expected && m.expected < s.today;
            const missed = ["Requested", "Sourcing", "Quotation Received", "Awaiting Approval"].includes(m.stage) && m.orderBy < s.today;
            return (
              <div key={m.id} className="jc-mat">
                <RefLink r={{ kind: "material", id: m.id }} />
                <span className="ops-cell2">
                  <b>{m.item}</b>
                  <small>
                    {m.qty} {m.unit}, {m.spec}. {m.supplier}
                  </small>
                </span>
                <Chip tone={MAT_TONE[m.stage]}>{m.stage}</Chip>
                <span className="ops-cell2">
                  <b className="ops-num">{m.po || "No PO"}</b>
                  <small>
                    {m.deliveredOn ? `Delivered ${fmtDate(m.deliveredOn)}` : m.expected ? `Expected ${fmtDate(m.expected)}` : `Order by ${fmtDate(m.orderBy)}`}
                  </small>
                </span>
                <Money v={m.estCost} />
                {late ? <Chip tone="bad">Delivery late</Chip> : missed ? <Chip tone="bad">Not ordered</Chip> : <span />}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="ops-dim">No material requests on this job.</p>
      )}
      <div className="ops-row">
        <Btn size="sm" icon={<Ico d={I.arrow} size={13} />} onClick={() => openOps("Purchasing")}>
          Open Purchasing
        </Btn>
        <small className="ops-dim">Ordered items count as committed cost until delivered, then they move to actual.</small>
      </div>
    </div>
  );
}

/* ── programme ─────────────────────────────────────────────────────── */

function Programme({ job, s }: { job: Job; s: OpsState }) {
  const total = Math.max(1, daysBetween(job.start, job.finish));
  const elapsed = Math.min(1, Math.max(0, daysBetween(job.start, s.today) / total));
  return (
    <div className="ops-stack">
      <div className="jc-prog">
        <div className="jc-prog-track">
          <i className="is-time" style={{ transform: `scaleX(${elapsed})` }} />
          <i className="is-work" style={{ transform: `scaleX(${job.progress / 100})` }} />
        </div>
        <div className="ops-row jc-prog-labels">
          <span>Start {fmtDate(job.start)}</span>
          <span>
            Time elapsed {Math.round(elapsed * 100)}%, work complete {job.progress}%
          </span>
          <span>Finish {fmtDate(job.finish)}</span>
        </div>
      </div>
      <div className="jc-panel">
        <h4>Milestones</h4>
        {job.milestones.length ? (
          <ul className="jc-miles">
            {job.milestones.map((m, i) => {
              const overdue = !m.done && m.due < s.today;
              return (
                <li key={m.name} className={cls(m.done && "is-done", overdue && "is-late")}>
                  <Check
                    checked={m.done}
                    label={`Mark ${m.name} ${m.done ? "not done" : "done"}`}
                    onChange={(v) =>
                      mutate(
                        (d) => {
                          const j = d.jobs.find((x) => x.id === job.id)!;
                          j.milestones[i].done = v;
                          j.lastUpdate = d.today;
                          j.notes.unshift({ id: `n-${++d.seq}`, at: new Date().toISOString(), who: d.persona === "sean" ? "sean" : d.persona === "marie" ? "marie" : "jamie", text: `Milestone "${m.name}" marked ${v ? "done" : "not done"}.`, kind: "update" });
                        },
                        `${job.id} milestone ${m.name} ${v ? "done" : "reopened"}`,
                        { kind: "job", id: job.id },
                      )
                    }
                  />
                  <span>{m.name}</span>
                  <D iso={m.due} />
                  {m.done ? <Chip tone="ok">Done</Chip> : overdue ? <Chip tone="bad">Overdue {daysBetween(m.due, s.today)} days</Chip> : <Chip>Due in {daysBetween(s.today, m.due)} days</Chip>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="ops-dim">No milestones set yet. They are added at planning.</p>
        )}
      </div>
    </div>
  );
}

/* ── site visits ───────────────────────────────────────────────────── */

function Visits({ job, s }: { job: Job; s: OpsState }) {
  const notes = job.notes.filter((n) => n.kind === "visit");
  const past = s.shifts.filter((x) => x.jobId === job.id && x.kind === "site" && x.date <= s.today);
  const days = [...new Set(past.map((x) => x.date))].sort().reverse();
  const [text, setText] = useState("");
  const [date, setDate] = useState(s.today);
  const [err, setErr] = useState<string | null>(null);
  const log = () => {
    if (text.trim().length < 8) return setErr("Say who visited and what they found.");
    if (date > s.today) return setErr("A visit can only be logged for today or earlier.");
    setErr(null);
    mutate(
      (d) => {
        const j = d.jobs.find((x) => x.id === job.id)!;
        j.notes.unshift({ id: `n-${++d.seq}`, at: date === d.today ? new Date().toISOString() : `${date}T12:00:00.000Z`, who: d.persona === "sean" ? "sean" : d.persona === "marie" ? "marie" : "jamie", text: text.trim(), kind: "visit" });
        j.lastUpdate = d.today;
      },
      `Site visit logged on ${job.id}`,
      { kind: "job", id: job.id },
    );
    setText("");
  };
  return (
    <div className="jc-two">
      <div className="ops-stack">
        <div className="jc-panel">
          <h4>Visit reports</h4>
          {notes.length ? (
            <ul className="ops-timeline">
              {notes.map((n) => (
                <li key={n.id} className="is-accent">
                  {n.text}
                  <small>
                    {nameOf(s, n.who)}, {fmtStamp(n.at)}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ops-dim">No visit reports logged yet.</p>
          )}
        </div>
        <div className="jc-panel">
          <h4>Log a site visit</h4>
          <Field label="What was seen" error={err}>
            <TextArea value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Walked Level 2 with Tadhg. Containment complete, first fix 60%." />
          </Field>
          <div className="ops-row">
            <Field label="Date">
              <Input type="date" value={date} max={s.today} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Btn variant="primary" size="sm" onClick={log}>
              Log visit
            </Btn>
          </div>
        </div>
      </div>
      <div className="jc-panel">
        <h4>Days on site this week</h4>
        {days.length ? (
          <ul className="jc-list is-days">
            {days.map((d) => {
              const on = past.filter((x) => x.date === d);
              return (
                <li key={d}>
                  <span className="ops-date">
                    {dayShort(d)} {fmtDate(d)}
                  </span>
                  <span>{on.map((x) => nameOf(s, x.person).split(" ")[0]).join(", ")}</span>
                  <span className="ops-num">{on.reduce((a, x) => a + x.hours, 0)} h</span>
                  {on.some((x) => x.lead || person(s, x.person)?.kind === "supervisor") ? <Chip tone="ok">Supervised</Chip> : <Chip>No supervisor</Chip>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="ops-dim">Nobody has been on site yet this week.</p>
        )}
      </div>
    </div>
  );
}

/* ── correspondence ────────────────────────────────────────────────── */

function Correspondence({ job, s }: { job: Job; s: OpsState }) {
  const notes = job.notes.filter((n) => n.kind === "email" || n.kind === "whatsapp");
  const wa = s.wa.filter((w) => w.jobId === job.id);
  const items: { id: string; at: string; who: string; text: string; src: string; photo?: string; status?: string }[] = [
    ...notes.map((n) => ({ id: n.id, at: n.at, who: n.who, text: n.text, src: n.kind === "email" ? "Outlook" : "WhatsApp" })),
    ...wa.map((w) => ({ id: w.id, at: w.at, who: w.from, text: w.text, src: "WhatsApp", photo: w.photo, status: w.status })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  if (!items.length) return <p className="ops-dim">No emails or WhatsApp messages linked to this job.</p>;
  return (
    <div className="jc-corr">
      {items.map((m) => (
        <article key={m.id} className="jc-msg">
          <header>
            <Who id={m.who} sub={`${m.src}, ${fmtStamp(m.at)}`} size={26} />
            {m.status && <Chip tone={m.status === "New" ? "accent" : "neutral"}>{m.status === "New" ? "Not yet applied" : m.status}</Chip>}
          </header>
          <p>{m.text}</p>
          {m.photo && <img src={m.photo} alt={`Photo sent with the message from ${nameOf(s, m.who)}`} />}
          {m.status === "New" && (
            <Btn size="sm" onClick={() => openOps("Sources", { tab: "whatsapp" })}>
              Review in Connected Systems
            </Btn>
          )}
        </article>
      ))}
    </div>
  );
}

/* ── documents ─────────────────────────────────────────────────────── */

function Docs({ job, s }: { job: Job; s: OpsState }) {
  const photos = [job.photo, ...s.wa.filter((w) => w.jobId === job.id && w.photo).map((w) => w.photo)].filter((x): x is string => !!x);
  const kindOf = (n: string) => (n.endsWith(".pdf") ? "PDF" : n.endsWith(".xlsx") ? "Excel" : n.endsWith(".jpg") ? "Photo" : "File");
  return (
    <div className="ops-stack">
      <ul className="jc-docs">
        {job.docs.map((d) => (
          <li key={d}>
            <span className={cls("jc-doc-ic", "is-" + kindOf(d).toLowerCase())}>{kindOf(d)}</span>
            <span>{d.replace(/\.(pdf|xlsx|jpg)$/, "")}</span>
          </li>
        ))}
      </ul>
      {photos.length > 0 && (
        <div className="jc-panel">
          <h4>Site photos</h4>
          <div className="ops-gallery">
            {photos.map((p, i) => (
              <figure key={p + i}>
                <img className="ops-photo" src={p} alt={`${job.site}, photo ${i + 1}`} />
                <figcaption>{i === 0 && job.photo ? "Record photo" : "Sent from site on WhatsApp"}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── issues and dependencies ───────────────────────────────────────── */

function Issues({ job, s, act }: { job: Job; s: OpsState; act: JobAct }) {
  const mats = s.materials.filter((m) => m.jobId === job.id && !["Delivered", "Installed"].includes(m.stage));
  const qa = s.quality.filter((q) => q.jobId === job.id && q.status !== "Closed");
  const acts = s.actions.filter((a) => a.ref?.kind === "job" && a.ref.id === job.id && a.status === "Open");
  const gaps = supervisionGaps(s).filter((g) => g.jobId === job.id);
  const rows: { key: string; tone: "bad" | "warn" | "neutral"; kind: string; text: ReactNode; meta: ReactNode; action?: ReactNode }[] = [];
  if (job.block) rows.push({ key: "blk", tone: "bad", kind: "Blocker", text: job.block.reason, meta: `${nameOf(s, job.block.owner)}, review ${fmtDate(job.block.reviewDate)}`, action: <Btn size="sm" variant="primary" onClick={() => act.editBlock(job.id)}>Update block</Btn> });
  for (const g of gaps) rows.push({ key: "g" + g.date, tone: "bad", kind: "Supervision", text: `${g.people.length} rostered on ${fmtDate(g.date)} with no supervisor`, meta: "Allocate one on the Labour tab", action: <Btn size="sm" onClick={() => openOps("Roster", { filter: "supervision" })}>Open roster</Btn> });
  for (const m of mats) {
    const late = m.stage === "Ordered" && m.expected && m.expected < s.today;
    rows.push({ key: m.id, tone: late ? "bad" : m.stage === "Ordered" ? "neutral" : m.orderBy < s.today ? "bad" : "warn", kind: "Material", text: `${m.item}: ${m.stage}${m.expected ? `, expected ${fmtDate(m.expected)}` : `, order by ${fmtDate(m.orderBy)}`}`, meta: m.impact, action: <RefLink r={{ kind: "material", id: m.id }} /> });
  }
  for (const q of qa) rows.push({ key: q.id, tone: q.severity === "Critical" || q.mandatory ? "bad" : "warn", kind: q.type, text: q.title, meta: `${q.severity}, ${q.status}, due ${fmtDate(q.due)}`, action: <RefLink r={{ kind: "quality", id: q.id }} /> });
  for (const a of acts) rows.push({ key: a.id, tone: a.due < s.today ? "bad" : "neutral", kind: "Action", text: a.title, meta: `${nameOf(s, a.owner)}, due ${fmtDate(a.due)}${a.meeting ? `, ${a.meeting} meeting` : ""}`, action: <RefLink r={{ kind: "action", id: a.id }} /> });
  if (!rows.length) return <p className="ops-dim">Nothing is holding this job up: no blocker, no open materials, quality items or actions.</p>;
  return (
    <ul className="jc-issues">
      {rows.map((r) => (
        <li key={r.key} className={"is-" + r.tone}>
          <Chip tone={r.tone === "neutral" ? "neutral" : r.tone}>{r.kind}</Chip>
          <span className="ops-cell2">
            <b>{r.text}</b>
            <small>{r.meta}</small>
          </span>
          {r.action}
        </li>
      ))}
    </ul>
  );
}

/* ── quality ───────────────────────────────────────────────────────── */

function Quality({ job, s }: { job: Job; s: OpsState }) {
  const items = s.quality.filter((q) => q.jobId === job.id);
  const blockers = completionBlockers(s, job.id);
  return (
    <div className="ops-stack">
      <div className={cls("jc-checks", blockers.length ? "is-bad" : "is-ok")}>
        <b>{blockers.length ? `Completion is blocked by ${blockers.length} item${blockers.length === 1 ? "" : "s"}` : "Nothing stops sign-off from a quality point of view"}</b>
        {blockers.length > 0 && (
          <ul>
            {blockers.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
      </div>
      {items.length ? (
        <div className="jc-mats">
          {items.map((q) => (
            <div key={q.id} className="jc-mat is-qa">
              <RefLink r={{ kind: "quality", id: q.id }} />
              <span className="ops-cell2">
                <b>{q.title}</b>
                <small>
                  {q.type}, {nameOf(s, q.owner)}, raised {fmtDate(q.raised)}
                  {q.evidence.length ? `, ${q.evidence.length} evidence file${q.evidence.length === 1 ? "" : "s"}` : ""}
                </small>
              </span>
              <Chip tone={q.severity === "Critical" ? "bad" : q.severity === "Major" ? "warn" : "neutral"}>{q.severity}</Chip>
              <Chip tone={q.status === "Closed" ? "ok" : q.status === "Awaiting inspection" ? "info" : "neutral"}>{q.status}</Chip>
              <span className="ops-cell2">
                <small>{q.status === "Closed" ? `Closed by ${nameOf(s, q.closedBy)}` : `Due ${fmtDate(q.due)}`}</small>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="ops-dim">No inspections, snags or checks raised on this job.</p>
      )}
      <Btn size="sm" icon={<Ico d={I.arrow} size={13} />} onClick={() => openOps("Quality")}>
        Open Quality & Supervision
      </Btn>
    </div>
  );
}

/* ── activity ──────────────────────────────────────────────────────── */

function Activity({ job, s }: { job: Job; s: OpsState }) {
  const items = [
    ...job.notes.map((n) => ({ id: n.id, at: n.at, who: n.who, text: n.text, tone: n.kind === "decision" ? "is-accent" : n.text.startsWith("Blocked") ? "is-bad" : "", src: n.kind })),
    ...s.log.filter((l) => l.ref?.kind === "job" && l.ref.id === job.id).map((l) => ({ id: l.id, at: l.at, who: l.who, text: l.text, tone: "", src: "Pulse log" })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const SRC: Record<string, string> = { update: "Update", visit: "Site visit", email: "Outlook", whatsapp: "WhatsApp", system: "System", decision: "Decision" };
  return (
    <ul className="ops-timeline jc-activity">
      {items.map((n) => (
        <li key={n.id} className={n.tone}>
          {n.text}
          <small>
            {SRC[n.src] || n.src}, {nameOf(s, n.who)}, {fmtStamp(n.at)} ({relAge(n.at)})
          </small>
        </li>
      ))}
    </ul>
  );
}

