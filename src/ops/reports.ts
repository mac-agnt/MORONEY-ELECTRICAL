/* The six management reports, built from the one operations store through calc.ts. Pure functions,
   no React: the Reports page previews them, exports them as CSV and prints them. Every figure here
   comes from the same helpers the modules use, so a report always reconciles with the screens. */

import {
  KINDS,
  KIND_LABEL,
  activeJobs,
  awaitingOutcome,
  blocked,
  clashes,
  cmLoads,
  exceptions,
  fieldStaff,
  fin,
  hoursFor,
  isRepeat,
  missingOrders,
  nameOf,
  openTickets,
  overBudget,
  portfolio,
  supervisionGaps,
  tenderFlags,
  ticketCost,
  ticketQuestions,
  uncovered,
  winRate,
  type Exception,
} from "./calc";
import { addDays, daysBetween, dayShort, eur, fmtDate, isoWeek, mondayOf, pct } from "./time";
import type { MeetingKind, OpsState, ReportId } from "./types";

export type { ReportId };

export interface ReportDef {
  id: ReportId;
  title: string;
  when: string;
  audience: string;
  blurb: string;
}

export const REPORTS: ReportDef[] = [
  { id: "costing", title: "Active job costing", when: "Monday 07:00", audience: "Sean, Rachel and the contracts managers", blurb: "Forecast final cost, margin and movement since last week for every active job, with the jobs over budget first." },
  { id: "contracts", title: "Contracts managers meeting", when: "Thursday 08:00", audience: "Sean and the contracts managers", blurb: "The exceptions to work through on Thursday: blocked jobs, overruns, workload, supervision and actions carried from last week." },
  { id: "estimating", title: "Estimating review", when: "Thursday 10:30", audience: "Sean, Fiona and Eamon", blurb: "Tenders awaiting an outcome, conflicting notes, pricing deadlines and recent results against the successful price." },
  { id: "smallworks", title: "Small works outstanding actions", when: "Friday 12:00", audience: "Sean, Marie-Claire and Declan", blurb: "Every open ticket with its next question, parts not on order, repeat visits and the visits booked." },
  { id: "labour", title: "Labour utilisation and roster", when: "Friday 15:00", audience: "Sean and the contracts managers", blurb: "Rostered hours against a 39 hour week for each person, supervision gaps, clashes and the days ahead." },
  { id: "handover", title: "Management handover", when: "On request", audience: "Whoever covers for Sean", blurb: "Decisions waiting, commitments in flight, deadlines in the next 21 days and unresolved risks, so the next person can act." },
];
export const reportDef = (id: ReportId) => REPORTS.find((r) => r.id === id)!;

/** Which meeting a report's actions belong to by default. */
export const REPORT_MEETING: Record<ReportId, MeetingKind> = { costing: "contracts", contracts: "contracts", estimating: "estimating", smallworks: "smallworks", labour: "contracts", handover: "contracts" };

/* ── the model ─────────────────────────────────────────────────────── */

export type CellFmt = "text" | "eur" | "signed" | "pct" | "date" | "int" | "hours";
export type RowTone = "ok" | "warn" | "bad";
export type RowRef = { kind: "job" | "ticket" | "tender" | "person" | "material" | "action" | "quality"; id: string };

export interface ReportCol {
  key: string;
  label: string;
  num?: boolean;
  fmt?: CellFmt;
  w?: string; // grid width on screen
}
export interface ReportRow {
  cells: Record<string, string | number>;
  ref?: RowRef;
  tone?: RowTone;
  owner?: string; // person id, to prefill an action
  suggest?: string; // a suggested action title
}
export interface ReportSection {
  title: string;
  note?: string;
  columns: ReportCol[];
  rows: ReportRow[];
  empty?: string;
}
export interface ReportModel {
  id: ReportId;
  title: string;
  period: string;
  from: string;
  to: string;
  asAt: string;
  intro: string;
  summary: { label: string; value: string; tone?: RowTone }[];
  sections: ReportSection[];
}

/** One cell as text, Irish style: euro, DD/MM/YYYY, two-decimal percentages. */
export function fmtCell(col: ReportCol, v: string | number | undefined): string {
  if (v === undefined || v === null || v === "") return "";
  if (typeof v === "string") return col.fmt === "date" && /^\d{4}-\d{2}-\d{2}/.test(v) ? fmtDate(v) : v;
  switch (col.fmt) {
    case "eur":
      return eur(v);
    case "signed":
      return v === 0 ? eur(0) : (v > 0 ? "+" : "-") + eur(Math.abs(v));
    case "pct":
      return pct(v);
    case "hours":
      return `${Math.round(v * 10) / 10} h`;
    case "int":
      return Math.round(v).toLocaleString("en-IE");
    default:
      return String(v);
  }
}

/* ── helpers ───────────────────────────────────────────────────────── */

const inRange = (d: string | undefined, a: string, b: string) => !!d && d.slice(0, 10) >= a && d.slice(0, 10) <= b;
const short = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "..." : s);
const exRef = (e: Exception): RowRef => ({ kind: e.ref.kind, id: e.ref.id });
const nextThursday = (iso: string) => {
  const mon = mondayOf(iso);
  const thu = addDays(mon, 3);
  return thu >= iso ? thu : addDays(thu, 7);
};
const exceptionRow = (s: OpsState, e: Exception): ReportRow => ({
  cells: { record: e.title, problem: short(e.problem, 110), impact: e.impact, owner: nameOf(s, e.owner), since: e.since, next: e.next, status: e.escalation },
  ref: exRef(e),
  tone: e.escalation === "Escalated" ? "bad" : e.escalation === "Watching" ? "warn" : undefined,
  owner: e.owner,
  suggest: `${e.ref.id}: ${e.next}`,
});
const EXC_COLS: ReportCol[] = [
  { key: "record", label: "Record", w: "minmax(170px,1.3fr)" },
  { key: "problem", label: "Problem", w: "minmax(200px,2fr)" },
  { key: "impact", label: "Impact", w: "minmax(130px,1fr)" },
  { key: "owner", label: "Owner", w: "130px" },
  { key: "since", label: "Since", fmt: "date", w: "96px" },
  { key: "next", label: "Next step", w: "minmax(160px,1.4fr)" },
  { key: "status", label: "Status", w: "96px" },
];
const ACTION_COLS: ReportCol[] = [
  { key: "id", label: "Action", w: "84px" },
  { key: "title", label: "What", w: "minmax(220px,2.4fr)" },
  { key: "record", label: "Record", w: "96px" },
  { key: "owner", label: "Owner", w: "130px" },
  { key: "due", label: "Due", fmt: "date", w: "96px" },
  { key: "state", label: "State", w: "110px" },
  { key: "carried", label: "Carried", num: true, fmt: "int", w: "70px" },
];
function actionRows(s: OpsState, filter: (a: OpsState["actions"][number]) => boolean, asAt: string): ReportRow[] {
  return s.actions
    .filter((a) => a.status === "Open" && filter(a))
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((a) => {
      const late = daysBetween(a.due, asAt);
      return {
        cells: { id: a.id, title: a.title, record: a.ref?.id || "", owner: nameOf(s, a.owner), due: a.due, state: late > 0 ? `${late} day${late === 1 ? "" : "s"} overdue` : late === 0 ? "Due today" : `Due in ${-late} day${late === -1 ? "" : "s"}`, carried: a.carried },
        ref: a.ref ? { kind: a.ref.kind, id: a.ref.id } : { kind: "action", id: a.id },
        tone: late > 0 ? "bad" : late === 0 ? "warn" : undefined,
        owner: a.owner,
      } satisfies ReportRow;
    });
}

/** The week a date falls in, Monday to Sunday. */
export function weekOf(date: string) {
  const from = mondayOf(date);
  return { from, to: addDays(from, 6), week: isoWeek(date) };
}
export const periodLabel = (date: string) => {
  const w = weekOf(date);
  return `Week ${w.week}, ${fmtDate(w.from)} to ${fmtDate(w.to)}`;
};

/* ── the builders ──────────────────────────────────────────────────── */

export function buildReport(s: OpsState, id: ReportId, date: string): ReportModel {
  const w = weekOf(date);
  const def = reportDef(id);
  const base = { id, title: def.title, period: `Week ${w.week}, ${fmtDate(w.from)} to ${fmtDate(w.to)}`, from: w.from, to: w.to, asAt: s.today };
  const current = inRange(s.today, w.from, w.to);
  switch (id) {
    case "costing":
      return { ...base, ...costing(s, w.from, w.to, current) };
    case "contracts":
      return { ...base, ...contracts(s, w.from, w.to) };
    case "estimating":
      return { ...base, ...estimating(s, w.from, w.to) };
    case "smallworks":
      return { ...base, ...smallworks(s, w.from, w.to) };
    case "labour":
      return { ...base, ...labour(s, w.from, w.to) };
    case "handover":
      return { ...base, ...handover(s, date) };
  }
}

type Body = Pick<ReportModel, "intro" | "summary" | "sections">;

function costing(s: OpsState, from: string, to: string, current: boolean): Body {
  const jobs = activeJobs(s);
  const p = portfolio(s, jobs);
  const over = overBudget(s);
  const weekTx = s.txns.filter((t) => inRange(t.date, from, to));
  const posted = weekTx.reduce((a, t) => a + t.amount, 0);
  const postedBy = (jobId: string) => weekTx.filter((t) => t.jobId === jobId).reduce((a, t) => a + t.amount, 0);
  const movers = jobs.filter((j) => current && Math.abs(fin(s, j).weekMove) >= 5000 && fin(s, j).variance >= 0);
  const worst = [...over].sort((a, b) => fin(s, a).variance - fin(s, b).variance)[0];

  const exceptionsSec: ReportSection = {
    title: "Exceptions this week",
    note: "Jobs forecast over budget, worst first, and any job whose forecast moved by €5,000 or more since last Monday.",
    columns: [
      { key: "job", label: "Job", w: "minmax(190px,1.6fr)" },
      { key: "cm", label: "Contracts manager", w: "130px" },
      { key: "contract", label: "Contract", num: true, fmt: "eur", w: "100px" },
      { key: "budget", label: "Budget", num: true, fmt: "eur", w: "100px" },
      { key: "ffc", label: "Forecast cost", num: true, fmt: "eur", w: "104px" },
      { key: "variance", label: "Variance", num: true, fmt: "eur", w: "100px" },
      { key: "margin", label: "Margin", num: true, fmt: "pct", w: "76px" },
      { key: "move", label: "Since last week", num: true, fmt: "signed", w: "110px" },
    ],
    rows: [...over.sort((a, b) => fin(s, a).variance - fin(s, b).variance), ...movers].map((j) => {
      const f = fin(s, j);
      return {
        cells: { job: `${j.id} ${j.title}`, cm: nameOf(s, j.cm), contract: f.contract, budget: f.budget, ffc: f.ffc, variance: f.variance, margin: f.margin, move: current ? f.weekMove : "" },
        ref: { kind: "job", id: j.id },
        tone: f.gp < 0 || f.variance < -20000 ? "bad" : f.variance < 0 ? "warn" : undefined,
        owner: j.cm,
        suggest: f.variance < 0 ? `Recovery plan for ${j.id}: bring the forecast back towards budget (${eur(-f.variance)} over)` : `Explain the ${eur(Math.abs(f.weekMove))} forecast movement on ${j.id}`,
      } satisfies ReportRow;
    }),
    empty: "No job is forecast over budget.",
  };

  const byType: ReportSection = {
    title: "Where the overruns come from",
    note: "Budget against forecast by cost type on each job over budget. Forecast = posted + committed + to complete.",
    columns: [
      { key: "job", label: "Job", w: "96px" },
      { key: "kind", label: "Cost type", w: "100px" },
      { key: "budget", label: "Budget", num: true, fmt: "eur", w: "1fr" },
      { key: "actual", label: "Posted", num: true, fmt: "eur", w: "1fr" },
      { key: "committed", label: "Committed", num: true, fmt: "eur", w: "1fr" },
      { key: "etc", label: "To complete", num: true, fmt: "eur", w: "1fr" },
      { key: "forecast", label: "Forecast", num: true, fmt: "eur", w: "1fr" },
      { key: "variance", label: "Variance", num: true, fmt: "eur", w: "1fr" },
    ],
    rows: over.flatMap((j) => {
      const f = fin(s, j);
      return KINDS.map((k) => {
        const v = f.budgetSplit[k] - f.forecast[k];
        return {
          cells: { job: j.id, kind: KIND_LABEL[k], budget: f.budgetSplit[k], actual: f.actual[k], committed: f.committed[k], etc: f.etc[k], forecast: f.forecast[k], variance: v },
          ref: { kind: "job", id: j.id },
          tone: v < -5000 ? "bad" : v < 0 ? "warn" : undefined,
          owner: j.cm,
          suggest: `${j.id}: explain the ${KIND_LABEL[k].toLowerCase()} overrun of ${eur(Math.max(0, -v))}`,
        } satisfies ReportRow;
      });
    }),
    empty: "Nothing over budget, so nothing to break down.",
  };

  const all: ReportSection = {
    title: "All active jobs",
    note: current ? "Movement compares this morning's forecast with last Monday's report." : "Forecasts are as at today; week-on-week movement is only held for the current week.",
    columns: [
      { key: "job", label: "Job", w: "minmax(190px,1.8fr)" },
      { key: "stage", label: "Stage", w: "120px" },
      { key: "contract", label: "Contract", num: true, fmt: "eur", w: "100px" },
      { key: "actual", label: "Posted to date", num: true, fmt: "eur", w: "104px" },
      { key: "ffc", label: "Forecast cost", num: true, fmt: "eur", w: "104px" },
      { key: "gp", label: "Forecast GP", num: true, fmt: "eur", w: "100px" },
      { key: "margin", label: "Margin", num: true, fmt: "pct", w: "76px" },
      { key: "move", label: "Since last week", num: true, fmt: "signed", w: "106px" },
      { key: "week", label: "Posted in week", num: true, fmt: "eur", w: "104px" },
    ],
    rows: [...jobs]
      .sort((a, b) => fin(s, a).margin - fin(s, b).margin)
      .map((j) => {
        const f = fin(s, j);
        return {
          cells: { job: `${j.id} ${j.title}`, stage: j.stage, contract: f.contract, actual: f.actualTotal, ffc: f.ffc, gp: f.gp, margin: f.margin, move: current ? f.weekMove : "", week: postedBy(j.id) },
          ref: { kind: "job", id: j.id },
          tone: f.gp < 0 ? "bad" : f.variance < 0 ? "warn" : undefined,
          owner: j.cm,
          suggest: `${j.id}: review the forecast with ${nameOf(s, j.cm)}`,
        } satisfies ReportRow;
      }),
  };

  const big: ReportSection = {
    title: "Largest postings in the week",
    note: "From LiveCosts and Blip. Open the job to see every posting behind its forecast.",
    columns: [
      { key: "date", label: "Date", fmt: "date", w: "96px" },
      { key: "job", label: "Job", w: "90px" },
      { key: "kind", label: "Type", w: "100px" },
      { key: "desc", label: "Description", w: "minmax(220px,2.4fr)" },
      { key: "source", label: "Source", w: "90px" },
      { key: "ref", label: "Reference", w: "130px" },
      { key: "amount", label: "Amount", num: true, fmt: "eur", w: "100px" },
    ],
    rows: [...weekTx]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
      .map((t) => ({ cells: { date: t.date, job: t.jobId, kind: KIND_LABEL[t.kind], desc: t.desc, source: t.source, ref: t.ref, amount: t.amount }, ref: { kind: "job", id: t.jobId } }) satisfies ReportRow),
    empty: "No postings were imported in this week.",
  };

  const intro = worst
    ? `${over.length} of ${jobs.length} active jobs are forecast over budget. ${worst.id} ${worst.title} is the largest at ${eur(-fin(s, worst).variance)} over, margin ${pct(fin(s, worst).margin)} against ${pct(fin(s, worst).budgetMargin)} at tender.`
    : `All ${jobs.length} active jobs are forecast within budget.`;
  return {
    intro,
    summary: [
      { label: "Active jobs", value: String(jobs.length) },
      { label: "Contract value", value: eur(p.contract) },
      { label: "Forecast final cost", value: eur(p.ffc) },
      { label: "Forecast gross profit", value: `${eur(p.gp)} (${pct(p.margin)})`, tone: p.margin < 0.12 ? "warn" : undefined },
      { label: "Movement since last week", value: current ? (p.move >= 0 ? "+" : "-") + eur(Math.abs(p.move)) : "Not held", tone: current && p.move > 0 ? "bad" : undefined },
      { label: "Jobs over budget", value: String(over.length), tone: over.length ? "bad" : "ok" },
      { label: "Posted in the week", value: eur(posted) },
    ],
    sections: [exceptionsSec, byType, all, big],
  };
}

const CONTRACT_AREAS: Exception["area"][] = ["Commercial", "Operations", "Workforce", "Quality", "Purchasing"];
export const MEETING_AREAS: Record<MeetingKind, Exception["area"][]> = {
  contracts: CONTRACT_AREAS,
  estimating: ["Estimating"],
  smallworks: ["Maintenance"],
};

function contracts(s: OpsState, from: string, to: string): Body {
  const ex = exceptions(s).filter((e) => CONTRACT_AREAS.includes(e.area));
  const loads = cmLoads(s);
  const bl = blocked(s);
  const acts = s.actions.filter((a) => a.status === "Open" && a.meeting === "contracts");
  const thu = addDays(from, 3);
  const last = s.meetings.filter((m) => m.kind === "contracts" && m.status === "Closed").sort((a, b) => b.date.localeCompare(a.date))[0];
  const horizon = addDays(to, 7);
  const ms = activeJobs(s).flatMap((j) => j.milestones.filter((m) => !m.done && m.due <= horizon).map((m) => ({ j, m })));
  return {
    intro: `Agenda for Thursday ${fmtDate(thu)}. ${ex.filter((e) => e.escalation === "Escalated").length} escalated exceptions, ${bl.length} blocked jobs and ${acts.length} open actions from previous meetings, ${acts.filter((a) => a.due < s.today).length} of them overdue.`,
    summary: [
      { label: "Exceptions", value: String(ex.length) },
      { label: "Escalated", value: String(ex.filter((e) => e.escalation === "Escalated").length), tone: "bad" },
      { label: "Blocked jobs", value: String(bl.length), tone: bl.length ? "warn" : "ok" },
      { label: "Open actions", value: String(acts.length) },
      { label: "Overdue actions", value: String(acts.filter((a) => a.due < s.today).length), tone: acts.some((a) => a.due < s.today) ? "bad" : "ok" },
      { label: "Managers to review", value: String(loads.filter((l) => l.review).length), tone: loads.some((l) => l.review) ? "warn" : "ok" },
    ],
    sections: [
      { title: "Exceptions for the meeting", note: "Worst first. Each has an owner and the next step the meeting should confirm or change.", columns: EXC_COLS, rows: ex.map((e) => exceptionRow(s, e)), empty: "No exceptions in the contracts area." },
      { title: "Actions carried from previous meetings", columns: ACTION_COLS, rows: actionRows(s, (a) => a.meeting === "contracts", s.today), empty: "No open contracts actions." },
      {
        title: "Contracts manager workload",
        note: "A manager is flagged at 12 or more active jobs or 3 or more jobs without a current update.",
        columns: [
          { key: "name", label: "Manager", w: "minmax(150px,1.4fr)" },
          { key: "jobs", label: "Active jobs", num: true, fmt: "int", w: "1fr" },
          { key: "stale", label: "Overdue reviews", num: true, fmt: "int", w: "1fr" },
          { key: "blocked", label: "Blocked", num: true, fmt: "int", w: "1fr" },
          { key: "over", label: "Over budget", num: true, fmt: "int", w: "1fr" },
          { key: "acts", label: "Open actions", num: true, fmt: "int", w: "1fr" },
          { key: "late", label: "Overdue actions", num: true, fmt: "int", w: "1fr" },
          { key: "flag", label: "Review", w: "minmax(150px,1.6fr)" },
        ],
        rows: loads.map((l) => ({
          cells: { name: l.name, jobs: l.jobs, stale: l.stale, blocked: l.blocked, over: l.overBudget, acts: l.openActions, late: l.overdueActions, flag: l.review ? l.reasons.join("; ") : "Within limits" },
          ref: { kind: "person", id: l.id },
          tone: l.review ? "warn" : undefined,
          owner: "sean",
          suggest: `Rebalance ${l.name}'s jobs and clear the overdue reviews`,
        })),
      },
      {
        title: "Blocked jobs",
        columns: [
          { key: "job", label: "Job", w: "minmax(170px,1.4fr)" },
          { key: "reason", label: "What is holding it up", w: "minmax(220px,2fr)" },
          { key: "owner", label: "Owner", w: "130px" },
          { key: "next", label: "Next action", w: "minmax(180px,1.6fr)" },
          { key: "review", label: "Review date", fmt: "date", w: "96px" },
          { key: "days", label: "Days blocked", num: true, fmt: "int", w: "90px" },
        ],
        rows: bl.map((j) => ({
          cells: { job: `${j.id} ${j.title}`, reason: j.block!.reason, owner: nameOf(s, j.block!.owner), next: j.block!.nextAction, review: j.block!.reviewDate, days: daysBetween(j.block!.since, s.today) },
          ref: { kind: "job", id: j.id },
          tone: j.block!.reviewDate < s.today ? "bad" : undefined,
          owner: j.block!.owner,
          suggest: `${j.id}: ${j.block!.nextAction}`,
        })),
        empty: "No blocked jobs.",
      },
      {
        title: "Milestones due by " + fmtDate(horizon),
        columns: [
          { key: "due", label: "Due", fmt: "date", w: "96px" },
          { key: "job", label: "Job", w: "minmax(180px,1.6fr)" },
          { key: "ms", label: "Milestone", w: "minmax(180px,1.6fr)" },
          { key: "cm", label: "Contracts manager", w: "140px" },
          { key: "state", label: "State", w: "110px" },
        ],
        rows: ms
          .sort((a, b) => a.m.due.localeCompare(b.m.due))
          .map(({ j, m }) => ({ cells: { due: m.due, job: `${j.id} ${j.title}`, ms: m.name, cm: nameOf(s, j.cm), state: m.due < s.today ? "Overdue" : "Due" }, ref: { kind: "job", id: j.id }, tone: m.due < s.today ? "bad" : undefined, owner: j.cm, suggest: `${j.id}: confirm "${m.name}" for ${fmtDate(m.due)}` }) satisfies ReportRow),
        empty: "No milestones due.",
      },
      {
        title: last ? `Decisions at ${last.id}, ${fmtDate(last.date)}` : "Decisions at the last meeting",
        columns: [
          { key: "ref", label: "Record", w: "100px" },
          { key: "text", label: "Decision", w: "minmax(260px,3fr)" },
          { key: "action", label: "Action", w: "90px" },
          { key: "state", label: "Action state", w: "120px" },
        ],
        rows: (last?.decisions || []).map((d) => {
          const a = d.action ? s.actions.find((x) => x.id === d.action) : undefined;
          return { cells: { ref: d.ref, text: d.text, action: d.action || "", state: a ? (a.status === "Done" ? "Done" : a.due < s.today ? "Open, overdue" : "Open") : "" }, ref: refFromId(d.ref), tone: a && a.status === "Open" && a.due < s.today ? "bad" : undefined } satisfies ReportRow;
        }),
        empty: "No previous contracts meeting on record.",
      },
    ],
  };
}

function refFromId(id: string): RowRef | undefined {
  if (id.startsWith("ME-")) return { kind: "job", id };
  if (id.startsWith("SW-")) return { kind: "ticket", id };
  if (id.startsWith("TN-")) return { kind: "tender", id };
  if (id.startsWith("MR-")) return { kind: "material", id };
  if (id.startsWith("ACT-")) return { kind: "action", id };
  return undefined;
}

function estimating(s: OpsState, from: string, _to: string): Body {
  const flagged = s.tenders.map((t) => ({ t, f: tenderFlags(s, t) })).filter((x) => x.f.length);
  const awaiting = awaitingOutcome(s);
  const pricing = s.tenders.filter((t) => ["Enquiry", "Reviewing", "Pricing"].includes(t.stage)).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const decided = s.tenders.filter((t) => t.stage === "Won" || t.stage === "Lost").sort((a, b) => (b.lastVerified || b.submitted || "").localeCompare(a.lastVerified || a.submitted || ""));
  const soon = pricing.filter((t) => daysBetween(s.today, t.deadline) <= 14);
  const thu = addDays(from, 3);
  return {
    intro: `Review for Thursday ${fmtDate(thu)}. ${awaiting.length} tenders worth ${eur(awaiting.reduce((a, t) => a + t.value, 0))} are awaiting an outcome; ${flagged.length} tenders have something to resolve.`,
    summary: [
      { label: "Awaiting outcome", value: String(awaiting.length), tone: awaiting.length ? "warn" : "ok" },
      { label: "Value awaiting", value: eur(awaiting.reduce((a, t) => a + t.value, 0)) },
      { label: "Need attention", value: String(flagged.length), tone: flagged.length ? "bad" : "ok" },
      { label: "Deadlines in 14 days", value: String(soon.length) },
      { label: "Win rate", value: pct(winRate(s), 0) },
    ],
    sections: [
      {
        title: "Tenders needing attention",
        note: "Conflicting notes, outcomes not verified in three weeks, missing successful contractors and overdue follow-ups.",
        columns: [
          { key: "id", label: "Tender", w: "84px" },
          { key: "project", label: "Project", w: "minmax(200px,2fr)" },
          { key: "contractor", label: "Main contractor", w: "minmax(130px,1fr)" },
          { key: "est", label: "Estimator", w: "120px" },
          { key: "value", label: "Our price", num: true, fmt: "eur", w: "100px" },
          { key: "stage", label: "Stage", w: "120px" },
          { key: "flags", label: "What to resolve", w: "minmax(200px,2fr)" },
        ],
        rows: flagged.map(({ t, f }) => ({
          cells: { id: t.id, project: t.project, contractor: t.contractor, est: nameOf(s, t.estimator), value: t.value, stage: t.stage, flags: f.join("; ") },
          ref: { kind: "tender", id: t.id },
          tone: t.conflict ? "bad" : "warn",
          owner: t.estimator,
          suggest: t.conflict ? `${t.id}: verify the outcome and the successful contractor` : `${t.id}: ${f[0].toLowerCase()}`,
        })),
        empty: "Every tender is current.",
      },
      {
        title: "Awaiting outcome",
        columns: [
          { key: "id", label: "Tender", w: "84px" },
          { key: "project", label: "Project", w: "minmax(200px,2fr)" },
          { key: "submitted", label: "Submitted", fmt: "date", w: "96px" },
          { key: "days", label: "Days waiting", num: true, fmt: "int", w: "96px" },
          { key: "verified", label: "Last verified", fmt: "date", w: "100px" },
          { key: "follow", label: "Follow-up", w: "minmax(160px,1.6fr)" },
          { key: "value", label: "Our price", num: true, fmt: "eur", w: "100px" },
        ],
        rows: awaiting.map((t) => ({
          cells: { id: t.id, project: t.project, submitted: t.submitted || "", days: t.submitted ? daysBetween(t.submitted, s.today) : "", verified: t.lastVerified || "Never", follow: t.followUp ? `${nameOf(s, t.followUp.owner)} by ${fmtDate(t.followUp.due)}` : "None set", value: t.value },
          ref: { kind: "tender", id: t.id },
          tone: t.submitted && daysBetween(t.submitted, s.today) > 30 ? "warn" : undefined,
          owner: t.estimator,
          suggest: `${t.id}: call ${t.contractor} for the outcome`,
        })),
        empty: "Nothing awaiting an outcome.",
      },
      {
        title: "Pricing deadlines",
        columns: [
          { key: "deadline", label: "Deadline", fmt: "date", w: "96px" },
          { key: "left", label: "Days left", num: true, fmt: "int", w: "80px" },
          { key: "id", label: "Tender", w: "84px" },
          { key: "project", label: "Project", w: "minmax(200px,2fr)" },
          { key: "contractor", label: "Main contractor", w: "minmax(130px,1fr)" },
          { key: "est", label: "Estimator", w: "120px" },
          { key: "stage", label: "Stage", w: "100px" },
        ],
        rows: pricing.map((t) => {
          const left = daysBetween(s.today, t.deadline);
          return { cells: { deadline: t.deadline, left, id: t.id, project: t.project, contractor: t.contractor, est: nameOf(s, t.estimator), stage: t.stage }, ref: { kind: "tender", id: t.id }, tone: left <= 5 ? "warn" : undefined, owner: t.estimator, suggest: `${t.id}: confirm the price is ready by ${fmtDate(t.deadline)}` } satisfies ReportRow;
        }),
        empty: "No tenders being priced.",
      },
      {
        title: "Recent outcomes",
        note: "Where the successful price is known, the gap shows how far we were from winning.",
        columns: [
          { key: "id", label: "Tender", w: "84px" },
          { key: "project", label: "Project", w: "minmax(200px,2fr)" },
          { key: "stage", label: "Result", w: "80px" },
          { key: "winner", label: "Successful contractor", w: "minmax(150px,1.4fr)" },
          { key: "ours", label: "Our price", num: true, fmt: "eur", w: "100px" },
          { key: "win", label: "Winning price", num: true, fmt: "eur", w: "104px" },
          { key: "gap", label: "Gap", num: true, fmt: "signed", w: "96px" },
        ],
        rows: decided.slice(0, 8).map((t) => ({
          cells: { id: t.id, project: t.project, stage: t.stage, winner: t.winner || "Not verified", ours: t.value, win: t.winningPrice ?? "", gap: t.winningPrice != null && t.stage === "Lost" ? t.value - t.winningPrice : "" },
          ref: { kind: "tender", id: t.id },
          tone: !t.winner ? "warn" : undefined,
          owner: t.estimator,
        })),
        empty: "No decided tenders on record.",
      },
      { title: "Open estimating actions", columns: ACTION_COLS, rows: actionRows(s, (a) => a.meeting === "estimating" || a.ref?.kind === "tender", s.today), empty: "No open estimating actions." },
    ],
  };
}

function smallworks(s: OpsState, from: string, to: string): Body {
  const open = openTickets(s);
  const missing = missingOrders(s).filter((m) => m.ref.kind === "ticket");
  const repeat = open.filter(isRepeat);
  const ahead = addDays(to, 7);
  const booked = open.filter((t) => t.nextVisit && t.nextVisit >= from && t.nextVisit <= ahead);
  const prio = { P1: 0, P2: 1, P3: 2 };
  return {
    intro: `${open.length} tickets open. ${repeat.length} have needed two or more visits and ${missing.length} part${missing.length === 1 ? " has" : "s have"} been identified on site with no order behind ${missing.length === 1 ? "it" : "them"}.`,
    summary: [
      { label: "Open tickets", value: String(open.length) },
      { label: "Repeat visits", value: String(repeat.length), tone: repeat.length ? "bad" : "ok" },
      { label: "Parts not ordered", value: String(missing.length), tone: missing.length ? "bad" : "ok" },
      { label: "Awaiting verification", value: String(open.filter((t) => t.status === "Awaiting verification").length) },
      { label: "Visits booked", value: String(booked.length) },
      { label: "Cost on open tickets", value: eur(open.reduce((a, t) => a + ticketCost(s, t).total, 0)) },
    ],
    sections: [
      {
        title: "Outstanding actions by ticket",
        note: "The first question Pulse would ask on each ticket, worst first.",
        columns: [
          { key: "id", label: "Ticket", w: "80px" },
          { key: "customer", label: "Customer and fault", w: "minmax(200px,1.8fr)" },
          { key: "prio", label: "Priority", w: "64px" },
          { key: "status", label: "Status", w: "130px" },
          { key: "el", label: "Electrician", w: "130px" },
          { key: "visits", label: "Visits", num: true, fmt: "int", w: "60px" },
          { key: "next", label: "Next question", w: "minmax(240px,2.6fr)" },
          { key: "cost", label: "Cost to date", num: true, fmt: "eur", w: "96px" },
        ],
        rows: [...open]
          .sort((a, b) => b.visits.length - a.visits.length || prio[a.priority] - prio[b.priority])
          .map((t) => ({
            cells: { id: t.id, customer: `${t.customer}: ${t.fault}`, prio: t.priority, status: t.status, el: t.electrician ? nameOf(s, t.electrician) : "Unassigned", visits: t.visits.length, next: short(ticketQuestions(s, t)[0], 140), cost: ticketCost(s, t).total },
            ref: { kind: "ticket", id: t.id },
            tone: isRepeat(t) && t.visits.length >= 3 ? "bad" : isRepeat(t) ? "warn" : undefined,
            owner: "marie",
            suggest: `${t.id}: ${short(ticketQuestions(s, t)[0], 80)}`,
          })),
        empty: "No open tickets.",
      },
      {
        title: "Parts identified with no order",
        columns: [
          { key: "ticket", label: "Ticket", w: "80px" },
          { key: "item", label: "Part", w: "minmax(180px,1.6fr)" },
          { key: "spec", label: "Specification", w: "minmax(180px,1.6fr)" },
          { key: "since", label: "Identified", fmt: "date", w: "96px" },
          { key: "days", label: "Days", num: true, fmt: "int", w: "60px" },
          { key: "cost", label: "Estimated cost", num: true, fmt: "eur", w: "110px" },
        ],
        rows: missing.map((m) => ({ cells: { ticket: m.ref.id, item: m.label, spec: m.spec, since: m.since, days: daysBetween(m.since, s.today), cost: m.estCost }, ref: { kind: "ticket", id: m.ref.id }, tone: "bad", owner: "marie", suggest: `${m.ref.id}: raise a purchase request for the ${m.label.toLowerCase()}` }) satisfies ReportRow),
        empty: "Every identified part has a request or order.",
      },
      {
        title: `Visits booked to ${fmtDate(ahead)}`,
        columns: [
          { key: "date", label: "Date", fmt: "date", w: "96px" },
          { key: "day", label: "Day", w: "56px" },
          { key: "id", label: "Ticket", w: "80px" },
          { key: "customer", label: "Customer", w: "minmax(180px,1.6fr)" },
          { key: "el", label: "Electrician", w: "140px" },
          { key: "visit", label: "Visit", num: true, fmt: "int", w: "60px" },
        ],
        rows: booked.sort((a, b) => (a.nextVisit || "").localeCompare(b.nextVisit || "")).map((t) => ({ cells: { date: t.nextVisit!, day: dayShort(t.nextVisit!), id: t.id, customer: t.customer, el: nameOf(s, t.electrician), visit: t.visits.length + 1 }, ref: { kind: "ticket", id: t.id } }) satisfies ReportRow),
        empty: "No return visits booked in this window.",
      },
      { title: "Open small works actions", columns: ACTION_COLS, rows: actionRows(s, (a) => a.meeting === "smallworks" || a.ref?.kind === "ticket", s.today), empty: "No open small works actions." },
    ],
  };
}

const STD_WEEK = 39;

function labour(s: OpsState, from: string, to: string): Body {
  const staff = fieldStaff(s);
  const weekShifts = s.shifts.filter((x) => inRange(x.date, from, to));
  const rows = staff.map((p) => {
    const mine = weekShifts.filter((x) => x.person === p.id);
    const site = mine.filter((x) => x.kind === "site").reduce((a, x) => a + x.hours, 0);
    const other = mine.filter((x) => x.kind === "office" || x.kind === "training").reduce((a, x) => a + x.hours, 0);
    const leaveDays = new Set(mine.filter((x) => x.kind === "leave").map((x) => x.date)).size;
    const avail = Math.max(0, STD_WEEK - leaveDays * 7.8);
    const total = hoursFor(s, p.id, from);
    return { p, site, other, leaveDays, avail, total, util: avail ? site / avail : 0 };
  });
  const held = weekShifts.length > 0;
  const rostered = rows.reduce((a, r) => a + r.total, 0);
  const availAll = rows.reduce((a, r) => a + r.avail, 0);
  const gaps = supervisionGaps(s).filter((g) => inRange(g.date, from, addDays(to, 7)));
  const cl = clashes(s).filter((c) => inRange(c.date, from, to));
  const unc = uncovered(s).filter((n) => inRange(n.date, from, addDays(to, 7)));
  const labourTx = s.txns.filter((t) => t.kind === "labour" && inRange(t.date, from, to));
  const byJob = new Map<string, { hours: number; cost: number }>();
  for (const t of labourTx) {
    const x = byJob.get(t.jobId) || { hours: 0, cost: 0 };
    x.hours += t.hours || 0;
    x.cost += t.amount;
    byJob.set(t.jobId, x);
  }
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return {
    intro: held
      ? `${staff.length} field staff rostered ${Math.round(rostered)} h against ${Math.round(availAll)} standard hours, so site hours run at ${pct(availAll ? rows.reduce((a, r) => a + r.site, 0) / availAll : 0, 0)} of standard hours, overtime and weekend work included. ${gaps.length} site day${gaps.length === 1 ? " needs" : "s need"} a supervisor.`
      : `No roster is held for this week in Pulse. Labour booked through Blip is shown below; pick the current week for utilisation.`,
    summary: [
      { label: "Field staff", value: String(staff.length) },
      { label: "Rostered hours", value: held ? `${Math.round(rostered)} h` : "No roster" },
      { label: "Site utilisation", value: held && availAll ? pct(rows.reduce((a, r) => a + r.site, 0) / availAll, 0) : "Not held" },
      { label: "Under 60%", value: held ? String(rows.filter((r) => r.avail > 0 && r.util < 0.6).length) : "Not held", tone: held && rows.some((r) => r.avail > 0 && r.util < 0.6) ? "warn" : undefined },
      { label: "Supervision gaps", value: String(gaps.length), tone: gaps.length ? "bad" : "ok" },
      { label: "Clashes", value: String(cl.length), tone: cl.length ? "bad" : "ok" },
    ],
    sections: [
      {
        title: "Utilisation by person",
        note: `Site hours against a ${STD_WEEK} hour week, less leave. From the Pulse roster.`,
        columns: [
          { key: "name", label: "Person", w: "minmax(150px,1.4fr)" },
          { key: "role", label: "Role", w: "minmax(130px,1.2fr)" },
          { key: "base", label: "Base", w: "90px" },
          { key: "site", label: "Site", num: true, fmt: "hours", w: "70px" },
          { key: "other", label: "Office and training", num: true, fmt: "hours", w: "110px" },
          { key: "leave", label: "Leave days", num: true, fmt: "int", w: "80px" },
          { key: "util", label: "Utilisation", num: true, fmt: "pct", w: "90px" },
        ],
        rows: held
          ? [...rows]
              .sort((a, b) => a.util - b.util)
              .map((r) => ({ cells: { name: r.p.name, role: r.p.role, base: r.p.base, site: r.site, other: r.other, leave: r.leaveDays, util: r.util }, ref: { kind: "person", id: r.p.id }, tone: r.avail > 0 && r.util < 0.6 ? "warn" : r.total > 45 ? "bad" : undefined, owner: "sean", suggest: `Find site work for ${r.p.name} (${pct(r.util, 0)} utilised)` }) satisfies ReportRow)
          : [],
        empty: "No roster held for this week.",
      },
      {
        title: "The days ahead",
        note: "Who is on site each day, what is not covered and who is away.",
        columns: [
          { key: "date", label: "Date", fmt: "date", w: "96px" },
          { key: "day", label: "Day", w: "56px" },
          { key: "people", label: "On site", num: true, fmt: "int", w: "70px" },
          { key: "jobs", label: "Jobs covered", num: true, fmt: "int", w: "96px" },
          { key: "leave", label: "On leave", w: "minmax(140px,1.4fr)" },
          { key: "gaps", label: "Not covered", w: "minmax(220px,2.4fr)" },
        ],
        rows: days
          .filter((d) => weekShifts.some((x) => x.date === d) || s.needs.some((n) => n.date === d))
          .map((d) => {
            const on = weekShifts.filter((x) => x.date === d && x.kind === "site");
            const lv = weekShifts.filter((x) => x.date === d && x.kind === "leave").map((x) => nameOf(s, x.person));
            const g = [...gaps.filter((x) => x.date === d).map((x) => `${x.jobId} needs a supervisor`), ...unc.filter((n) => n.date === d && !n.needsSupervisor).map((n) => n.label)];
            return { cells: { date: d, day: dayShort(d), people: new Set(on.map((x) => x.person)).size, jobs: new Set(on.map((x) => x.jobId).filter(Boolean)).size, leave: lv.join(", ") || "Nobody", gaps: g.join("; ") || "Covered" }, tone: g.length ? "bad" : undefined } satisfies ReportRow;
          }),
        empty: "No roster or work needs held for this week.",
      },
      {
        title: "Supervision gaps and clashes",
        columns: [
          { key: "date", label: "Date", fmt: "date", w: "96px" },
          { key: "what", label: "Issue", w: "minmax(160px,1.4fr)" },
          { key: "rec", label: "Record or person", w: "minmax(160px,1.4fr)" },
          { key: "detail", label: "Detail", w: "minmax(200px,2fr)" },
        ],
        rows: [
          ...gaps.map((g) => ({ cells: { date: g.date, what: g.weekend ? "Weekend, no supervisor" : "No supervisor", rec: `${g.jobId} ${s.jobs.find((j) => j.id === g.jobId)?.title || ""}`, detail: `${g.people.length} rostered: ${g.people.map((p) => nameOf(s, p)).join(", ")}` }, ref: { kind: "job", id: g.jobId }, tone: "bad", owner: s.jobs.find((j) => j.id === g.jobId)?.cm, suggest: `${g.jobId}: allocate a supervisor for ${fmtDate(g.date)}` }) satisfies ReportRow),
          ...cl.map((c) => ({ cells: { date: c.date, what: "Clash", rec: nameOf(s, c.person), detail: c.text }, ref: { kind: "person", id: c.person }, tone: "warn", owner: "sean", suggest: `Resolve ${nameOf(s, c.person)}'s clash on ${fmtDate(c.date)}` }) satisfies ReportRow),
        ],
        empty: "No supervision gaps or clashes.",
      },
      {
        title: "Labour booked in the week",
        note: "Hours and cost posted to each job from Blip timesheets and LiveCosts.",
        columns: [
          { key: "job", label: "Job", w: "minmax(220px,2fr)" },
          { key: "hours", label: "Hours", num: true, fmt: "hours", w: "1fr" },
          { key: "cost", label: "Labour cost", num: true, fmt: "eur", w: "1fr" },
          { key: "etc", label: "Labour to complete", num: true, fmt: "eur", w: "1fr" },
        ],
        rows: [...byJob.entries()]
          .sort((a, b) => b[1].cost - a[1].cost)
          .map(([jid, x]) => {
            const j = s.jobs.find((y) => y.id === jid);
            return { cells: { job: `${jid} ${j?.title || ""}`, hours: x.hours, cost: x.cost, etc: j ? fin(s, j).etc.labour : "" }, ref: { kind: "job", id: jid } } satisfies ReportRow;
          }),
        empty: "No labour posted in this week.",
      },
    ],
  };
}

function handover(s: OpsState, date: string): Body {
  const ex = exceptions(s);
  const decisionsEx = ex.filter((e) => e.escalation === "Escalated");
  const until = addDays(date, 21);
  const pendingVar = activeJobs(s).flatMap((j) => j.variations.filter((v) => v.status === "Pending").map((v) => ({ j, v })));
  const approvals = s.materials.filter((m) => m.stage === "Awaiting Approval");
  const decisions: ReportRow[] = [
    ...decisionsEx.map((e) => ({ cells: { record: e.title, need: e.next, why: short(e.problem, 120), who: nameOf(s, e.owner), since: e.since }, ref: exRef(e), tone: "bad" as const, owner: e.owner, suggest: `${e.ref.id}: ${e.next}` })),
    ...pendingVar.map(({ j, v }) => ({ cells: { record: `${j.id} ${v.id} ${v.title}`, need: `Approve or reject variation worth ${eur(v.value)}`, why: `Until approved the ${eur(v.value)} is not in the contract value or forecast margin.`, who: nameOf(s, j.cm), since: j.lastUpdate }, ref: { kind: "job" as const, id: j.id }, tone: "warn" as const, owner: j.cm, suggest: `${j.id}: get ${v.id} approved by the client` })),
    ...approvals.map((m) => ({ cells: { record: `${m.id} ${m.item}`, need: `Approve the order (${eur(m.estCost)}, ${m.supplier})`, why: m.impact, who: nameOf(s, m.owner), since: m.requestedOn }, ref: { kind: "material" as const, id: m.id }, tone: m.orderBy < s.today ? ("bad" as const) : undefined, owner: m.owner, suggest: `${m.id}: approve and place the order` })),
    ...(s.proposed ? [{ cells: { record: "Proposed roster", need: "Approve or edit the generated roster", why: `${s.proposed.length} shifts proposed and not yet published to the crews.`, who: "Sean Moroney", since: s.today }, owner: "sean", suggest: "Approve the proposed roster" } satisfies ReportRow] : []),
  ];
  const deadlines: ReportRow[] = [];
  for (const t of s.tenders) {
    if (["Enquiry", "Reviewing", "Pricing"].includes(t.stage) && inRange(t.deadline, date, until)) deadlines.push({ cells: { date: t.deadline, type: "Tender return", record: `${t.id} ${t.project}`, what: `Price due to ${t.contractor}`, owner: nameOf(s, t.estimator) }, ref: { kind: "tender", id: t.id }, owner: t.estimator });
    if (t.followUp && t.followUp.due <= until && OPENISH(t.stage)) deadlines.push({ cells: { date: t.followUp.due, type: "Tender follow-up", record: `${t.id} ${t.project}`, what: t.followUp.note, owner: nameOf(s, t.followUp.owner) }, ref: { kind: "tender", id: t.id }, tone: t.followUp.due < s.today ? "bad" : undefined, owner: t.followUp.owner });
  }
  for (const j of activeJobs(s)) {
    for (const m of j.milestones) if (!m.done && m.due <= until) deadlines.push({ cells: { date: m.due, type: "Milestone", record: `${j.id} ${j.title}`, what: m.name, owner: nameOf(s, j.cm) }, ref: { kind: "job", id: j.id }, tone: m.due < s.today ? "bad" : undefined, owner: j.cm });
    if (j.block && j.block.reviewDate <= until) deadlines.push({ cells: { date: j.block.reviewDate, type: "Blocked job review", record: `${j.id} ${j.title}`, what: j.block.nextAction, owner: nameOf(s, j.block.owner) }, ref: { kind: "job", id: j.id }, tone: j.block.reviewDate < s.today ? "bad" : undefined, owner: j.block.owner });
  }
  for (const q of s.quality) if (q.status !== "Closed" && (q.mandatory || q.severity === "Critical") && q.due <= until) deadlines.push({ cells: { date: q.due, type: q.mandatory ? "Mandatory check" : "Critical snag", record: `${q.id} ${q.jobId || q.ticketId || ""}`, what: q.title, owner: nameOf(s, q.owner) }, ref: { kind: "quality", id: q.id }, tone: q.due < s.today ? "bad" : undefined, owner: q.owner });
  deadlines.sort((a, b) => String(a.cells.date).localeCompare(String(b.cells.date)));
  const inDec = new Set(decisionsEx.map((e) => e.id));
  const risks = ex.filter((e) => !inDec.has(e.id));
  const openActs = s.actions.filter((a) => a.status === "Open");
  const recent = s.meetings.flatMap((m) => m.decisions.filter((d) => { const n = daysBetween(d.at.slice(0, 10), date); return n >= 0 && n <= 14; }).map((d) => ({ m, d }))).sort((a, b) => b.d.at.localeCompare(a.d.at));
  return {
    intro: `As at ${fmtDate(s.today)}: ${decisions.length} decisions waiting, ${openActs.length} commitments open (${openActs.filter((a) => a.due < s.today).length} overdue), ${deadlines.length} deadlines by ${fmtDate(until)} and ${risks.length} further risks being watched. Start with the decisions; each row names who to call.`,
    summary: [
      { label: "Decisions waiting", value: String(decisions.length), tone: decisions.length ? "bad" : "ok" },
      { label: "Open commitments", value: String(openActs.length) },
      { label: "Overdue commitments", value: String(openActs.filter((a) => a.due < s.today).length), tone: openActs.some((a) => a.due < s.today) ? "bad" : "ok" },
      { label: "Deadlines in 21 days", value: String(deadlines.length) },
      { label: "Risks being watched", value: String(risks.length), tone: risks.length ? "warn" : "ok" },
    ],
    sections: [
      {
        title: "Decisions waiting on management",
        note: "Escalated exceptions, variations and orders awaiting approval, and any unpublished roster.",
        columns: [
          { key: "record", label: "Record", w: "minmax(180px,1.6fr)" },
          { key: "need", label: "Decision needed", w: "minmax(200px,1.8fr)" },
          { key: "why", label: "Why it matters", w: "minmax(220px,2fr)" },
          { key: "who", label: "Who to call", w: "130px" },
          { key: "since", label: "Since", fmt: "date", w: "96px" },
        ],
        rows: decisions,
        empty: "Nothing waiting on a decision.",
      },
      { title: "Commitments in flight", note: "Every open action, with its owner and due date. Overdue first.", columns: ACTION_COLS, rows: actionRows(s, () => true, s.today), empty: "No open actions." },
      {
        title: `Deadlines to ${fmtDate(until)}`,
        columns: [
          { key: "date", label: "Date", fmt: "date", w: "96px" },
          { key: "type", label: "Type", w: "130px" },
          { key: "record", label: "Record", w: "minmax(180px,1.6fr)" },
          { key: "what", label: "What", w: "minmax(200px,2fr)" },
          { key: "owner", label: "Owner", w: "130px" },
        ],
        rows: deadlines,
        empty: "No deadlines in the next 21 days.",
      },
      { title: "Unresolved risks", note: "Being handled by their owners. Check each is still moving.", columns: EXC_COLS, rows: risks.map((e) => exceptionRow(s, e)), empty: "No other risks." },
      {
        title: "Decisions in the last 14 days",
        columns: [
          { key: "date", label: "Date", fmt: "date", w: "96px" },
          { key: "meeting", label: "Meeting", w: "120px" },
          { key: "ref", label: "Record", w: "96px" },
          { key: "text", label: "Decision", w: "minmax(260px,3fr)" },
          { key: "action", label: "Action", w: "90px" },
        ],
        rows: recent.map(({ m, d }) => ({ cells: { date: d.at.slice(0, 10), meeting: `${m.id} ${MEETING_LABEL[m.kind]}`, ref: d.ref, text: d.text, action: d.action || "" }, ref: refFromId(d.ref) }) satisfies ReportRow),
        empty: "No decisions recorded in the last 14 days.",
      },
    ],
  };
}
const OPENISH = (stage: string) => !["Won", "Lost", "Withdrawn"].includes(stage);

export const MEETING_LABEL: Record<MeetingKind, string> = { contracts: "Contracts", estimating: "Estimating", smallworks: "Small works" };

/** The next Thursday on or after a date, for action due dates and meeting labels. */
export { nextThursday };

/* ── exports ───────────────────────────────────────────────────────── */

/** CSV for kit downloadCSV: a title block, the summary, then each section with its own column row. */
export function reportCsv(m: ReportModel): { header: string[]; rows: (string | number)[][] } {
  const header = [`Moroney Electrical: ${m.title}`, m.period];
  const rows: (string | number)[][] = [["Generated from Pulse", fmtDate(m.asAt)], ["Demonstration data, fictional"], [], [m.intro], []];
  rows.push(["Summary"]);
  for (const k of m.summary) rows.push([k.label, k.value]);
  for (const sec of m.sections) {
    rows.push([], [sec.title]);
    if (sec.note) rows.push([sec.note]);
    rows.push(sec.columns.map((c) => c.label));
    if (!sec.rows.length) rows.push([sec.empty || "None"]);
    for (const r of sec.rows) rows.push(sec.columns.map((c) => fmtCell(c, r.cells[c.key])));
  }
  return { header, rows };
}

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Body HTML for kit printDoc. Pass kit's `h` to escape; a local escape is used if none is given. */
export function reportHtml(m: ReportModel, h: (s: unknown) => string = esc): string {
  const kpis = `<div class="kpis">${m.summary.map((k) => `<div><span class="meta">${h(k.label)}</span><b class="${k.tone === "bad" ? "bad" : k.tone === "ok" ? "ok" : ""}">${h(k.value)}</b></div>`).join("")}</div>`;
  const secs = m.sections
    .map((sec) => {
      const head = `<tr>${sec.columns.map((c) => `<th class="${c.num ? "n" : ""}">${h(c.label)}</th>`).join("")}</tr>`;
      const body = sec.rows.length
        ? sec.rows.map((r) => `<tr>${sec.columns.map((c) => `<td class="${c.num ? "n" : ""} ${r.tone === "bad" && c === sec.columns[0] ? "bad" : ""}">${h(fmtCell(c, r.cells[c.key]))}</td>`).join("")}</tr>`).join("")
        : `<tr><td colspan="${sec.columns.length}">${h(sec.empty || "None")}</td></tr>`;
      return `<h2>${h(sec.title)}</h2>${sec.note ? `<p class="meta">${h(sec.note)}</p>` : ""}<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
    })
    .join("");
  return `<p class="meta">${h(m.period)} · As at ${h(fmtDate(m.asAt))}</p><p>${h(m.intro)}</p>${kpis}${secs}`;
}

/* ── meeting agenda ────────────────────────────────────────────────── */

export interface MeetingPoint {
  text: string;
  impact?: string;
  next?: string;
  owner?: string;
  since?: string;
  tone?: RowTone;
}
export interface MeetingItem {
  key: string;
  ref: string; // the record id a decision is recorded against
  link?: RowRef;
  title: string;
  points: MeetingPoint[];
  actions: OpsState["actions"];
  carried: number;
  fromPrevious: boolean;
  owner?: string;
  tone?: RowTone;
}

function titleOf(s: OpsState, ref: RowRef): string {
  switch (ref.kind) {
    case "job": {
      const j = s.jobs.find((x) => x.id === ref.id);
      return j ? `${j.id} ${j.title}` : ref.id;
    }
    case "ticket": {
      const t = s.tickets.find((x) => x.id === ref.id);
      return t ? `${t.id} ${t.customer}, ${t.fault.toLowerCase()}` : ref.id;
    }
    case "tender": {
      const t = s.tenders.find((x) => x.id === ref.id);
      return t ? `${t.id} ${t.project}` : ref.id;
    }
    case "person":
      return `${nameOf(s, ref.id)}: workload`;
    case "material": {
      const m = s.materials.find((x) => x.id === ref.id);
      return m ? `${m.id} ${m.item}` : ref.id;
    }
    default:
      return ref.id;
  }
}

/** The agenda for a meeting: one item per record, joining its exceptions and its actions. Items with
    actions carried from earlier meetings come first, then new exceptions, worst first. */
export function meetingItems(s: OpsState, m: OpsState["meetings"][number]): MeetingItem[] {
  const by = new Map<string, MeetingItem>();
  const order: string[] = [];
  const get = (ref: string, link: RowRef | undefined, title: string) => {
    let it = by.get(ref);
    if (!it) {
      it = { key: ref, ref, link, title, points: [], actions: [], carried: 0, fromPrevious: false };
      by.set(ref, it);
      order.push(ref);
    }
    return it;
  };
  const acts = s.actions.filter((a) => a.meeting === m.kind && (a.status === "Open" || a.history.some((h) => h.at.slice(0, 10) >= m.date)));
  for (const a of [...acts].sort((x, y) => x.due.localeCompare(y.due))) {
    const link: RowRef | undefined = a.ref ? { kind: a.ref.kind, id: a.ref.id } : undefined;
    const it = get(a.ref?.id || a.id, link, link ? titleOf(s, link) : a.title);
    it.actions.push(a);
    it.carried = Math.max(it.carried, a.carried);
    if (a.raisedOn < m.date || a.carried > 0) it.fromPrevious = true;
    if (!it.owner) it.owner = a.owner;
    if (a.status === "Open" && a.due < s.today) it.tone = "bad";
  }
  for (const e of exceptions(s).filter((x) => MEETING_AREAS[m.kind].includes(x.area))) {
    const it = get(e.ref.id, exRef(e), titleOf(s, exRef(e)));
    it.points.push({ text: e.problem, impact: e.impact, next: e.next, owner: e.owner, since: e.since, tone: e.escalation === "Escalated" ? "bad" : e.escalation === "Watching" ? "warn" : undefined });
    if (!it.owner) it.owner = e.owner;
    if (e.escalation === "Escalated") it.tone = "bad";
    else if (!it.tone && e.escalation === "Watching") it.tone = "warn";
  }
  if (m.kind === "estimating")
    for (const t of s.tenders) {
      const f = tenderFlags(s, t).filter((x) => x !== "Conflicting information");
      if (!f.length) continue;
      const it = get(t.id, { kind: "tender", id: t.id }, titleOf(s, { kind: "tender", id: t.id }));
      it.points.push({ text: f.join("; ") + ".", impact: `${eur(t.value)} tender, ${t.stage.toLowerCase()}`, next: t.followUp ? t.followUp.note : `Call ${t.contractor} for a status`, owner: t.estimator, since: t.submitted || t.deadline, tone: "warn" });
      if (!it.owner) it.owner = t.estimator;
      if (!it.tone) it.tone = "warn";
    }
  if (m.kind === "smallworks")
    for (const t of openTickets(s).filter((x) => isRepeat(x) || x.status === "Awaiting verification")) {
      const it = get(t.id, { kind: "ticket", id: t.id }, titleOf(s, { kind: "ticket", id: t.id }));
      if (it.points.length) continue;
      it.points.push({ text: isRepeat(t) ? `${t.visits.length} visits so far. ${t.unresolved}` : "Repair recorded, waiting for a supervisor to verify.", impact: `${eur(ticketCost(s, t).total)} spent to date`, next: ticketQuestions(s, t)[0], owner: t.electrician || "marie", since: t.opened, tone: t.visits.length >= 3 ? "bad" : "warn" });
      if (!it.owner) it.owner = "marie";
      if (!it.tone) it.tone = t.visits.length >= 3 ? "bad" : "warn";
    }
  const items = order.map((k) => by.get(k)!);
  return [...items.filter((i) => i.fromPrevious), ...items.filter((i) => !i.fromPrevious)];
}
