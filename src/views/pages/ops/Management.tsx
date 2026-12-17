import { useMemo, useState } from "react";
import { Btn, Card, Chip, Menu, Seg, type Tone } from "../../../components/ui";
import { ops, toast, useOps } from "../../../ops/store";
import { openOps, openRef, useFocus } from "../../../ops/nav";
import { KINDS, KIND_LABEL, activeJobs, blocked, cmLoads, exceptions, isStale, nameOf, openTickets, portfolio, type Exception } from "../../../ops/calc";
import { addDays, daysBetween, eur, eurK, fmtDate, isoWeek, mondayOf, pct, signedEur } from "../../../ops/time";
import type { Dept, MeetingKind, OpsState } from "../../../ops/types";
import { D, Field, I, Ico, Input, OpsPage, Select, Who, cls, peopleOptions } from "./kit";
import "../../../styles/ops-mgmt.css";

/* Sean's daily decision workspace. The intervention queue is the largest thing on the page; the cost
   trend and department workload sit beside it. The Handover tab is the same picture written for an
   incoming manager: decisions, commitments, deadlines and risks. */

const ESC_TONE: Record<Exception["escalation"], Tone> = { Escalated: "bad", Watching: "warn", "With owner": "neutral" };
const AREAS: Exception["area"][] = ["Commercial", "Operations", "Maintenance", "Purchasing", "Estimating", "Workforce", "Quality"];
const MEETING_FOR: Record<Exception["area"], MeetingKind> = {
  Commercial: "contracts",
  Operations: "contracts",
  Workforce: "contracts",
  Quality: "contracts",
  Purchasing: "smallworks",
  Maintenance: "smallworks",
  Estimating: "estimating",
};

export default function Management() {
  const s = useOps();
  const [tab, setTab] = useState<"today" | "handover">("today");
  const [area, setArea] = useState<string>("All");
  const [open, setOpen] = useState<string | null>(null);
  useFocus("Mgmt", (f) => {
    if (f.tab === "handover") setTab("handover");
    if (f.id) {
      const x = exceptions(s).find((e) => e.ref.id === f.id);
      if (x) {
        setTab("today");
        setOpen(x.id);
      }
    }
  });

  const xs = exceptions(s);
  const shown = area === "All" ? xs : area === "Escalated" ? xs.filter((x) => x.escalation === "Escalated") : xs.filter((x) => x.area === area);
  const esc = xs.filter((x) => x.escalation === "Escalated").length;
  const openActions = s.actions.filter((a) => a.status === "Open");

  return (
    <OpsPage
      title={tab === "today" ? "Management" : "Management handover"}
      sub={
        tab === "today"
          ? `${xs.length} problems need someone to step in, ${esc} escalated · ${openActions.length} open actions`
          : "Everything an incoming manager needs to act without asking Sean"
      }
      actions={
        <Seg
          size="sm"
          label="View"
          value={tab}
          onPick={(v) => setTab(v as "today" | "handover")}
          items={[
            { id: "today", label: "Today" },
            { id: "handover", label: "Handover" },
          ]}
        />
      }
    >
      {tab === "today" ? (
        <div className="mg-grid">
          <section className="mg-queue" aria-label="Intervention queue">
            <div className="mg-queue-head">
              <h2>Needs intervention</h2>
              <div className="mg-filters" role="toolbar" aria-label="Filter by area">
                {["All", "Escalated", ...AREAS.filter((a) => xs.some((x) => x.area === a))].map((a) => {
                  const n = a === "All" ? xs.length : a === "Escalated" ? esc : xs.filter((x) => x.area === a).length;
                  return (
                    <button key={a} type="button" className={cls("mg-filter", area === a && "is-on")} onClick={() => setArea(a)} aria-pressed={area === a}>
                      {a}
                      <span>{n}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <ol className="mg-list">
              {shown.map((x, i) => (
                <ExceptionRow key={x.id} s={s} x={x} rank={i + 1} open={open === x.id} onToggle={() => setOpen(open === x.id ? null : x.id)} />
              ))}
              {!shown.length && <li className="mg-clear">Nothing in this area needs you. It will appear here as soon as something does.</li>}
            </ol>
          </section>
          <aside className="mg-side">
            <CostTrend s={s} />
            <DeptLoad s={s} />
            <ActionsDue s={s} />
          </aside>
        </div>
      ) : (
        <Handover s={s} />
      )}
    </OpsPage>
  );
}

/* ── one exception ─────────────────────────────────────────────────── */

function ExceptionRow({ s, x, rank, open, onToggle }: { s: OpsState; x: Exception; rank: number; open: boolean; onToggle: () => void }) {
  const [mode, setMode] = useState<null | "assign" | "review">(null);
  const linked = s.actions.filter((a) => a.status === "Open" && a.ref?.id === x.ref.id);
  const days = Math.max(0, daysBetween(x.since, s.today));

  const requestUpdate = () => {
    if (x.ref.kind === "job") ops.requestUpdate(x.ref.id);
    else if (x.ref.kind === "ticket") ops.requestTicketUpdate(x.ref.id);
    else if (x.ref.kind === "person") {
      const stale = activeJobs(s).filter((j) => j.cm === x.ref.id && isStale(s, j));
      stale.forEach((j) => ops.requestUpdate(j.id));
      if (!stale.length) toast("No overdue updates for " + nameOf(s, x.ref.id));
    } else ops.addAction({ title: `Update needed: ${x.title}`, owner: x.owner, due: addDays(s.today, 2), ref: x.ref });
  };

  return (
    <li className={cls("mg-x", open && "is-open")}>
      <button type="button" className="mg-x-main" onClick={onToggle} aria-expanded={open}>
        <span className="mg-rank">{rank}</span>
        <span className="mg-x-what">
          <b>{x.title}</b>
          <small>{x.where}</small>
        </span>
        <span className="mg-x-problem">{x.problem}</span>
        <span className="mg-x-impact">
          <b>{x.impact}</b>
          <small>{days === 0 ? "Raised today" : `${days} day${days === 1 ? "" : "s"} outstanding`}</small>
        </span>
        <span className="mg-x-esc">
          <Chip tone={ESC_TONE[x.escalation]} dot>
            {x.escalation}
          </Chip>
        </span>
      </button>
      <div className="mg-x-foot">
        <Who id={x.owner} sub={x.area} size={22} />
        <span className="mg-next">
          <Ico d={I.arrow} size={13} />
          {x.next}
        </span>
        {linked.length > 0 && (
          <span className="mg-linked" title={linked.map((a) => a.title).join("\n")}>
            {linked.length} action{linked.length > 1 ? "s" : ""} open, due {fmtDate(linked[0].due)}
          </span>
        )}
        <span className="mg-x-acts">
          <Btn size="sm" variant="primary" onClick={() => openRef(x.ref)}>
            Open {x.ref.kind === "person" ? "workload" : x.ref.kind}
          </Btn>
          <Menu
            align="end"
            label="More actions"
            trigger={(o, t) => (
              <Btn size="sm" variant="ghost" onClick={t} aria-expanded={o}>
                More
              </Btn>
            )}
            items={[
              { label: "Assign responsibility", onSelect: () => setMode("assign") },
              { label: "Request an update", onSelect: requestUpdate },
              { label: "Schedule a review", onSelect: () => setMode("review") },
              ...(x.ref.kind === "job" ? ["divider" as const, { label: "Open in Job Costing", onSelect: () => openOps("Costing", { id: x.ref.id }) }] : []),
            ]}
          />
        </span>
      </div>
      {mode && <ActForm s={s} x={x} mode={mode} onDone={() => setMode(null)} />}
    </li>
  );
}

function ActForm({ s, x, mode, onDone }: { s: OpsState; x: Exception; mode: "assign" | "review"; onDone: () => void }) {
  const [owner, setOwner] = useState(x.owner === "sean" ? "orla" : x.owner);
  const [due, setDue] = useState(addDays(s.today, mode === "review" ? nextThursday(s.today) : 3));
  const [title, setTitle] = useState(mode === "review" ? `Review ${x.title}` : x.next);
  const [err, setErr] = useState<string | null>(null);
  const submit = () => {
    if (!title.trim()) return setErr("Say what needs doing.");
    if (due < s.today) return setErr("Pick today or a later date.");
    if (mode === "assign" && x.ref.kind === "job" && x.area === "Operations") ops.updateBlock(x.ref.id, { owner });
    ops.addAction({ title: title.trim(), owner, due, ref: x.ref.kind === "person" ? undefined : x.ref, meeting: mode === "review" ? MEETING_FOR[x.area] : undefined });
    onDone();
  };
  return (
    <div className="mg-form">
      <div className="ops-form">
        <Field label={mode === "assign" ? "What they must do" : "Review"} error={err}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={mode === "assign" ? "Responsible" : "Who brings it"}>
          <Select value={owner} onChange={setOwner} options={peopleOptions(s, ["director", "coordinator", "finance", "cm", "estimator", "purchasing", "quality", "supervisor"])} />
        </Field>
        <Field label={mode === "assign" ? "Due" : "Review date"} hint={mode === "review" ? `Added to the ${MEETING_FOR[x.area]} meeting` : undefined}>
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
      <div className="ops-form-actions">
        <Btn size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Btn>
        <Btn size="sm" variant="primary" onClick={submit}>
          {mode === "assign" ? "Assign" : "Schedule review"}
        </Btn>
      </div>
    </div>
  );
}

const nextThursday = (today: string) => {
  const d = new Date(today + "T12:00:00Z").getUTCDay(); // 0 Sun
  return ((4 - d + 7) % 7) || 7;
};

/* ── portfolio cost trend ─────────────────────────────────────────── */

function CostTrend({ s }: { s: OpsState }) {
  const p = portfolio(s);
  const weeks = useMemo(() => {
    const mon = mondayOf(s.today);
    return Array.from({ length: 12 }, (_, i) => {
      const start = addDays(mon, (i - 11) * 7);
      const end = addDays(start, 6);
      const by = { labour: 0, materials: 0, subcontract: 0 };
      for (const t of s.txns) if (t.date >= start && t.date <= end) by[t.kind] += t.amount;
      return { start, week: isoWeek(start), by, total: by.labour + by.materials + by.subcontract };
    });
  }, [s.txns, s.today]);
  const max = Math.max(...weeks.map((w) => w.total), 1);
  const W = 360, H = 128, bw = W / weeks.length;
  return (
    <Card title="Portfolio cost" meta={`${eurK(p.ffc)} forecast final cost on ${eurK(p.contract)} of contracts`}>
      <div className="mg-trend-figs">
        <div>
          <span>Forecast margin</span>
          <b className={p.margin < 0.12 ? "ops-warn" : undefined}>{pct(p.margin)}</b>
        </div>
        <div>
          <span>Against budget</span>
          <b className={p.variance < 0 ? "ops-bad" : "ops-ok"}>{signedEur(p.variance)}</b>
        </div>
        <div>
          <span>Moved this week</span>
          <b className={p.move > 0 ? "ops-bad" : undefined}>{signedEur(p.move)}</b>
        </div>
      </div>
      <svg className="mg-trend" viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label="Cost posted per week, last 12 weeks, by labour, materials and subcontract">
        {[0.5, 1].map((g) => (
          <line key={g} x1="0" x2={W} y1={H - H * g} y2={H - H * g} className="mg-grid-line" />
        ))}
        {weeks.map((w, i) => {
          let y = H;
          return (
            <g key={w.start}>
              <title>{`Week ${w.week}: ${eur(w.total)} (labour ${eur(w.by.labour)}, materials ${eur(w.by.materials)}, subcontract ${eur(w.by.subcontract)})`}</title>
              {KINDS.map((k) => {
                const h = (w.by[k] / max) * (H - 6);
                y -= h;
                return <rect key={k} x={i * bw + 4} y={y} width={bw - 8} height={Math.max(0, h)} rx="2" className={"mg-bar is-" + k} style={{ ["--i" as string]: i }} />;
              })}
              {(i % 3 === 2 || i === weeks.length - 1) && (
                <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" className="mg-axis">
                  {i === weeks.length - 1 ? "This wk" : "Wk " + w.week}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="ops-legend">
        {KINDS.map((k) => (
          <span key={k}>
            <i className={"mg-key is-" + k} />
            {KIND_LABEL[k]}
          </span>
        ))}
      </div>
    </Card>
  );
}

/* ── departments ──────────────────────────────────────────────────── */

const DEPTS: Dept[] = ["Commercial", "Industrial", "Residential", "Small Works", "Public Lighting"];

function DeptLoad({ s }: { s: OpsState }) {
  const rows = DEPTS.map((d) => {
    const js = activeJobs(s).filter((j) => j.dept === d);
    const p = portfolio(s, js);
    const tickets = d === "Small Works" ? openTickets(s).length : 0;
    return { d, jobs: js.length, blocked: js.filter((j) => j.stage === "Blocked").length, stale: js.filter((j) => isStale(s, j)).length, tickets, margin: p.margin, value: p.contract };
  });
  const most = Math.max(...rows.map((r) => r.jobs + r.tickets), 1);
  return (
    <Card title="Department workload" meta="Active jobs, open tickets and what is stuck">
      <div className="mg-dept">
        {rows.map((r) => (
          <button key={r.d} type="button" className="mg-dept-row" onClick={() => (r.d === "Small Works" ? openOps("SmallWorks") : openOps("Jobs", { filter: "dept:" + r.d }))}>
            <span className="mg-dept-name">
              <b>{r.d}</b>
              <small>
                {r.jobs} job{r.jobs === 1 ? "" : "s"}
                {r.tickets ? `, ${r.tickets} tickets` : ""} · {eurK(r.value)}
              </small>
            </span>
            <span className="mg-dept-bar" aria-hidden="true">
              <i style={{ transform: `scaleX(${(r.jobs + r.tickets) / most})` }} />
            </span>
            <span className="mg-dept-flags">
              {r.blocked > 0 && <Chip tone="bad">{r.blocked} blocked</Chip>}
              {r.stale > 0 && <Chip tone="warn">{r.stale} stale</Chip>}
              {!r.blocked && !r.stale && <Chip tone="ok">On track</Chip>}
            </span>
            <span className={cls("mg-dept-margin", r.margin < 0.1 && "ops-warn")}>{pct(r.margin)}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function ActionsDue({ s }: { s: OpsState }) {
  const list = s.actions.filter((a) => a.status === "Open").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  return (
    <Card title="Actions due" meta={`${s.actions.filter((a) => a.status === "Open" && a.due < s.today).length} overdue`} actions={<Btn size="sm" variant="ghost" onClick={() => openOps("Reports", { tab: "meeting" })}>Meeting mode</Btn>}>
      <ul className="mg-acts">
        {list.map((a) => (
          <li key={a.id}>
            <span className="ops-cell2">
              <b>{a.title}</b>
              <small>
                {nameOf(s, a.owner)} · due {fmtDate(a.due)}
                {a.carried ? ` · carried ${a.carried}×` : ""}
              </small>
            </span>
            {a.due < s.today ? <Chip tone="bad">Overdue</Chip> : <Chip>{a.due === s.today ? "Today" : `In ${daysBetween(s.today, a.due)}d`}</Chip>}
            <Btn size="sm" variant="ghost" onClick={() => ops.completeAction(a.id)} aria-label={"Mark done: " + a.title}>
              Done
            </Btn>
          </li>
        ))}
        {!list.length && <li className="ops-muted">No open actions.</li>}
      </ul>
    </Card>
  );
}

/* ── handover ─────────────────────────────────────────────────────── */

function Handover({ s }: { s: OpsState }) {
  const xs = exceptions(s);
  const decisions = xs.filter((x) => x.escalation === "Escalated");
  const commitments = s.actions.filter((a) => a.status === "Open").sort((a, b) => a.due.localeCompare(b.due));
  const horizon = addDays(s.today, 21);
  type Dl = { date: string; what: string; ref: { kind: string; id: string }; who: string };
  const deadlines: Dl[] = [];
  for (const t of s.tenders) if (["Enquiry", "Reviewing", "Pricing"].includes(t.stage) && t.deadline >= s.today && t.deadline <= horizon) deadlines.push({ date: t.deadline, what: `Tender due: ${t.project}`, ref: { kind: "tender", id: t.id }, who: t.estimator });
  for (const j of activeJobs(s)) {
    if (j.finish >= s.today && j.finish <= horizon) deadlines.push({ date: j.finish, what: `Planned finish: ${j.title}`, ref: { kind: "job", id: j.id }, who: j.cm });
    if (j.block && j.block.reviewDate <= horizon) deadlines.push({ date: j.block.reviewDate, what: `Block review: ${j.title}`, ref: { kind: "job", id: j.id }, who: j.block.owner });
    for (const m of j.milestones) if (!m.done && m.due >= s.today && m.due <= horizon) deadlines.push({ date: m.due, what: `${m.name}: ${j.title}`, ref: { kind: "job", id: j.id }, who: j.cm });
  }
  deadlines.sort((a, b) => a.date.localeCompare(b.date));
  const cms = cmLoads(s);
  const p = portfolio(s);

  return (
    <div className="mg-hand">
      <Card className="mg-hand-intro">
        <div className="mg-hand-lead">
          <img src="/sites/site-3.jpg" alt="Moroney crew on a commercial fit-out" />
          <div>
            <h2>Where the business stands, {fmtDate(s.today)}</h2>
            <p>
              {activeJobs(s).length} active jobs worth {eur(p.contract)}, forecast to finish at {eur(p.ffc)} for a {pct(p.margin)} margin. {blocked(s).length} jobs are blocked, {decisions.length} problems are escalated and {commitments.length} actions are open
              with named owners. Every item below links to the record it came from.
            </p>
            <div className="ops-row">
              <Btn variant="primary" icon={<Ico d={I.doc} />} onClick={() => openOps("Reports", { id: "handover" })}>
                Generate handover report
              </Btn>
              <Btn variant="ghost" onClick={() => openOps("Reports", { tab: "meeting" })}>
                Open meeting mode
              </Btn>
            </div>
          </div>
        </div>
      </Card>

      <div className="mg-hand-grid">
        <Card title="Decisions waiting" meta={`${decisions.length} escalated`}>
          <ul className="mg-hlist">
            {decisions.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => openRef(x.ref)}>
                  <b>{x.title}</b>
                  <span>{x.problem}</span>
                  <small>
                    Decide: {x.next} · {nameOf(s, x.owner)}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Commitments" meta="Open actions, earliest first">
          <ul className="mg-hlist">
            {commitments.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => (a.ref ? openRef(a.ref) : openOps("Reports", { tab: "meeting" }))}>
                  <b>{a.title}</b>
                  <small>
                    {nameOf(s, a.owner)} · due <D iso={a.due} />
                    {a.due < s.today ? " · overdue" : ""}
                    {a.meeting ? ` · ${a.meeting} meeting` : ""}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Next 21 days" meta={`${deadlines.length} dates`}>
          <ul className="mg-dates">
            {deadlines.slice(0, 14).map((d, i) => (
              <li key={i}>
                <span className="mg-date">
                  <b>{fmtDate(d.date).slice(0, 5)}</b>
                  <small>{daysBetween(s.today, d.date) === 0 ? "today" : `in ${daysBetween(s.today, d.date)}d`}</small>
                </span>
                <button type="button" onClick={() => openRef(d.ref)}>
                  <b>{d.what}</b>
                  <small>{nameOf(s, d.who)}</small>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Who runs what" meta="Contracts managers and their portfolios">
          <ul className="mg-hlist">
            {cms.map((c) => {
              const js = activeJobs(s).filter((j) => j.cm === c.id);
              const pf = portfolio(s, js);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => openOps("Roster", { tab: "capacity", id: c.id })}>
                    <b>
                      {c.name} {c.review && <Chip tone="warn">Review</Chip>}
                    </b>
                    <span>
                      {c.jobs} jobs, {eurK(pf.contract)}, forecast margin {pct(pf.margin)}. {c.stale} without a current update, {c.blocked} blocked.
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Unresolved risks" meta="Everything still on the intervention queue" className="mg-hand-wide">
          <ul className="mg-risks">
            {xs.map((x) => (
              <li key={x.id}>
                <Chip tone={ESC_TONE[x.escalation]} dot>
                  {x.area}
                </Chip>
                <button type="button" onClick={() => openRef(x.ref)}>
                  {x.title}
                </button>
                <span>{x.impact}</span>
                <span className="ops-dim">{nameOf(s, x.owner)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
