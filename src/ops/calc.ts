/* Every figure the modules show is worked out here, from the one store, the same way on every
   screen. Forecast final cost = actual postings + open commitments + estimate to complete, per cost
   type. A delivered order moves from commitment to actual, so nothing is counted twice. */

import { addDays, daysBetween, weekday } from "./time";
import { ROSTER_WEEK } from "./seed";
import type { CostKind, Job, MaterialReq, OpsState, Person, Split, Stage, Ticket, Tender } from "./types";

export const KINDS: CostKind[] = ["labour", "materials", "subcontract"];
export const KIND_LABEL: Record<CostKind, string> = { labour: "Labour", materials: "Materials", subcontract: "Subcontract" };
const zero = (): Split => ({ labour: 0, materials: 0, subcontract: 0 });
const total = (s: Split) => s.labour + s.materials + s.subcontract;

export const isActive = (j: Job) => j.stage !== "Completed";
export const activeJobs = (s: OpsState) => s.jobs.filter(isActive);
export const person = (s: OpsState, id?: string): Person | undefined => s.people.find((p) => p.id === id);
export const nameOf = (s: OpsState, id?: string) => person(s, id)?.name || id || "Unassigned";
export const firstName = (s: OpsState, id?: string) => nameOf(s, id).split(" ")[0];

export interface Fin {
  contract: number;
  variationsApproved: number;
  variationsPending: number;
  budgetOriginal: number;
  budget: number;
  budgetSplit: Split;
  actual: Split;
  committed: Split;
  etc: Split;
  forecast: Split;
  actualTotal: number;
  committedTotal: number;
  ffc: number;
  gp: number;
  margin: number;
  variance: number; // budget - ffc; negative is an overrun
  lastWeekFfc: number;
  weekMove: number;
  budgetMargin: number;
}

/** Revised budget by cost type: the original plus approved variation budgets (spread like the job). */
function revisedBudget(j: Job): Split {
  const b = { ...j.budget };
  const t = total(j.budget) || 1;
  for (const v of j.variations) {
    if (v.status !== "Approved" || !v.budget) continue;
    if (j.id === "ME-2481" && v.id === "V-01") {
      // V-01's budget was agreed line by line: €6,000 labour and €4,000 materials.
      b.labour += 6000;
      b.materials += 4000;
      continue;
    }
    const l = Math.round((v.budget * j.budget.labour) / t);
    const m = Math.round((v.budget * j.budget.materials) / t);
    b.labour += l;
    b.materials += m;
    b.subcontract += v.budget - l - m;
  }
  return b;
}

const finCache = new WeakMap<OpsState, Map<string, Fin>>();

export function fin(s: OpsState, jobOrId: Job | string): Fin {
  const j = typeof jobOrId === "string" ? s.jobs.find((x) => x.id === jobOrId)! : jobOrId;
  let m = finCache.get(s);
  if (!m) finCache.set(s, (m = new Map()));
  const hit = m.get(j.id);
  if (hit) return hit;
  const actual = zero();
  for (const t of s.txns) if (t.jobId === j.id) actual[t.kind] += t.amount;
  const committed = zero();
  for (const r of s.materials) if (r.jobId === j.id && r.stage === "Ordered") committed.materials += r.estCost;
  committed.subcontract += j.subCommitted;
  const etc = { ...j.etc };
  const forecast = zero();
  for (const k of KINDS) forecast[k] = actual[k] + committed[k] + etc[k];
  const approved = j.variations.filter((v) => v.status === "Approved");
  const variationsApproved = approved.reduce((a, v) => a + v.value, 0);
  const contract = j.contract + variationsApproved;
  const budgetSplit = revisedBudget(j);
  const budget = total(budgetSplit);
  const ffc = total(forecast);
  const gp = contract - ffc;
  const out: Fin = {
    contract,
    variationsApproved,
    variationsPending: j.variations.filter((v) => v.status === "Pending").reduce((a, v) => a + v.value, 0),
    budgetOriginal: total(j.budget),
    budget,
    budgetSplit,
    actual,
    committed,
    etc,
    forecast,
    actualTotal: total(actual),
    committedTotal: total(committed),
    ffc,
    gp,
    margin: contract ? gp / contract : 0,
    variance: budget - ffc,
    lastWeekFfc: j.lastWeekFfc,
    weekMove: ffc - j.lastWeekFfc,
    budgetMargin: contract ? (contract - budget) / contract : 0,
  };
  m.set(j.id, out);
  return out;
}

export function portfolio(s: OpsState, jobs = activeJobs(s)) {
  const t = { contract: 0, budget: 0, actual: 0, committed: 0, etc: 0, ffc: 0, gp: 0, lastWeek: 0 };
  for (const j of jobs) {
    const f = fin(s, j);
    t.contract += f.contract;
    t.budget += f.budget;
    t.actual += f.actualTotal;
    t.committed += f.committedTotal;
    t.etc += total(f.etc);
    t.ffc += f.ffc;
    t.gp += f.gp;
    t.lastWeek += f.lastWeekFfc;
  }
  return { ...t, margin: t.contract ? t.gp / t.contract : 0, variance: t.budget - t.ffc, move: t.ffc - t.lastWeek };
}

export const overBudget = (s: OpsState) => activeJobs(s).filter((j) => fin(s, j).variance < 0);
export const lossMaking = (s: OpsState) => activeJobs(s).filter((j) => fin(s, j).gp < 0);

/* ── staleness and blockers ─────────────────────────────────────────── */

export const daysSinceUpdate = (s: OpsState, j: Job) => daysBetween(j.lastUpdate, s.today);
export const isStale = (s: OpsState, j: Job) => isActive(j) && daysSinceUpdate(s, j) > s.staleDays;
export const blocked = (s: OpsState) => activeJobs(s).filter((j) => j.stage === "Blocked");
export const staleJobs = (s: OpsState) => activeJobs(s).filter((j) => isStale(s, j));

/* ── materials ──────────────────────────────────────────────────────── */

const PRE_ORDER: MaterialReq["stage"][] = ["Requested", "Sourcing", "Quotation Received", "Awaiting Approval"];

export interface MissingOrder {
  key: string;
  label: string;
  spec: string;
  ref: { kind: "job" | "ticket"; id: string };
  owner: string;
  since: string;
  reqId?: string;
  ticketId?: string;
  partIndex?: number;
  estCost: number;
  impact: string;
}

/** Parts that should already be on order and are not: unrequested parts on tickets, and requests past their order-by date. */
export function missingOrders(s: OpsState): MissingOrder[] {
  const out: MissingOrder[] = [];
  for (const t of s.tickets) {
    if (t.status === "Completed") continue;
    t.parts.forEach((p, i) => {
      if (!p.reqId)
        out.push({
          key: `${t.id}:${i}`,
          label: p.item,
          spec: p.spec,
          ref: { kind: "ticket", id: t.id },
          owner: t.electrician,
          since: t.visits.length ? t.visits[t.visits.length - 1].date : t.opened,
          ticketId: t.id,
          partIndex: i,
          estCost: p.estCost * p.qty,
          impact: `${t.customer}: ${t.fault.toLowerCase()}`,
        });
    });
  }
  for (const r of s.materials) {
    if (PRE_ORDER.includes(r.stage) && r.orderBy < s.today)
      out.push({
        key: r.id,
        label: r.item,
        spec: r.spec,
        ref: r.jobId ? { kind: "job", id: r.jobId } : { kind: "ticket", id: r.ticketId! },
        owner: r.owner,
        since: r.orderBy,
        reqId: r.id,
        estCost: r.estCost,
        impact: r.impact,
      });
  }
  return out;
}

export const delayedDeliveries = (s: OpsState) => s.materials.filter((r) => r.stage === "Ordered" && r.expected && r.expected < s.today);

/* ── contracts managers ─────────────────────────────────────────────── */

export interface CmLoad {
  id: string;
  name: string;
  jobs: number;
  stale: number;
  blocked: number;
  openActions: number;
  overdueActions: number;
  hours: number;
  overBudget: number;
  review: boolean;
  reasons: string[];
}

export const CM_JOB_LIMIT = 12;

export function cmLoads(s: OpsState): CmLoad[] {
  return s.people
    .filter((p) => p.kind === "cm")
    .map((p) => {
      const js = activeJobs(s).filter((j) => j.cm === p.id);
      const stale = js.filter((j) => isStale(s, j)).length;
      const acts = s.actions.filter((a) => a.owner === p.id && a.status === "Open");
      const overdueActions = acts.filter((a) => a.due < s.today).length;
      const reasons: string[] = [];
      if (js.length >= CM_JOB_LIMIT) reasons.push(`${js.length} active jobs (limit ${CM_JOB_LIMIT - 1})`);
      if (stale >= 3) reasons.push(`${stale} overdue reviews`);
      const hours = js.reduce((a, j) => a + (j.stage === "Blocked" ? 2 : j.dept === "Small Works" ? 1.5 : 3), 0);
      return {
        id: p.id,
        name: p.name,
        jobs: js.length,
        stale,
        blocked: js.filter((j) => j.stage === "Blocked").length,
        openActions: acts.length,
        overdueActions,
        hours: Math.round(hours * 10) / 10,
        overBudget: js.filter((j) => fin(s, j).variance < 0).length,
        review: reasons.length > 0,
        reasons,
      };
    });
}

/* ── tickets ────────────────────────────────────────────────────────── */

export const openTickets = (s: OpsState) => s.tickets.filter((t) => t.status !== "Completed");
export const isRepeat = (t: Ticket) => t.status !== "Completed" && t.visits.length >= 2;
export const ticketAge = (s: OpsState, t: Ticket) => daysBetween(t.opened, s.today);
export const ticketCost = (s: OpsState, t: Ticket) => {
  const labour = t.visits.reduce((a, v) => a + v.hours * (person(s, v.who)?.rate || 42), 0);
  const parts = t.parts.reduce((a, p) => a + p.estCost * p.qty, 0);
  return { labour: Math.round(labour), parts, total: Math.round(labour) + parts };
};

/** Why a ticket is where it is, in plain English, and what to ask. */
export function ticketQuestions(s: OpsState, t: Ticket): string[] {
  const q: string[] = [];
  const el = firstName(s, t.electrician);
  for (const p of t.parts) {
    const r = p.reqId ? s.materials.find((m) => m.id === p.reqId) : undefined;
    if (!r)
      q.push(`The ${p.item.toLowerCase()} has been identified but no purchase order exists. Ask ${el} to confirm the specification (${p.spec}) and purchasing to confirm availability.`);
    else if (PRE_ORDER.includes(r.stage)) q.push(`${r.id} is at "${r.stage}". Ask ${firstName(s, r.owner)} when it will be ordered and whether ${r.supplier} has it in stock.`);
    else if (r.stage === "Ordered") q.push(`${r.id} is on order, due ${r.expected ? r.expected.split("-").reverse().join("/") : "soon"}. Ask ${firstName(s, r.owner)} to confirm the delivery date with ${r.supplier}.`);
    else if (r.stage === "Delivered" && !t.nextVisit) q.push(`The part has arrived. Book the return visit with ${el} and confirm access with ${t.customer}.`);
  }
  if (t.visits.length >= 3) q.push(`This is visit ${t.visits.length + 1}. Ask ${el} what the root cause is, not just what was replaced, and whether a supervisor should attend.`);
  if (!t.electrician) q.push("Nobody is assigned. Check who is nearest and has the right skills on the roster.");
  if (t.status === "Awaiting verification") q.push("The repair is done. Ask the supervisor to check the test readings and photos before closing it.");
  if (daysBetween(t.lastUpdate, s.today) > 5) q.push(`No update for ${daysBetween(t.lastUpdate, s.today)} days. Ask ${el || "the team"} for a status before the customer chases again.`);
  if (!q.length) q.push("Nothing outstanding. Confirm the next appointment with the customer.");
  return q;
}

/* ── tenders ────────────────────────────────────────────────────────── */

export const OPEN_TENDER: Tender["stage"][] = ["Submitted", "Awaiting Decision"];
export const awaitingOutcome = (s: OpsState) => s.tenders.filter((t) => t.stage === "Awaiting Decision");
export function tenderFlags(s: OpsState, t: Tender): string[] {
  const f: string[] = [];
  if (t.conflict) f.push("Conflicting information");
  if (t.stage === "Awaiting Decision" && t.submitted && daysBetween(t.submitted, s.today) > 30) f.push("Outcome overdue");
  if (OPEN_TENDER.includes(t.stage) && (!t.lastVerified || daysBetween(t.lastVerified, s.today) > 21)) f.push("Not verified in 3 weeks");
  if ((t.stage === "Won" || t.stage === "Lost") && !t.winner) f.push("No successful contractor");
  if (t.stage === "Won" && !t.jobId) f.push("Won, no job created");
  if (t.followUp && t.followUp.due < s.today) f.push("Follow-up overdue");
  if (["Pricing", "Reviewing", "Enquiry"].includes(t.stage) && daysBetween(s.today, t.deadline) <= 5) f.push("Deadline this week");
  return f;
}
export const winRate = (s: OpsState) => {
  const decided = s.tenders.filter((t) => t.stage === "Won" || t.stage === "Lost");
  return decided.length ? decided.filter((t) => t.stage === "Won").length / decided.length : 0;
};

/* ── roster ─────────────────────────────────────────────────────────── */

export const rosterWeek = (s: OpsState) => ROSTER_WEEK(s.today);
export const weekDates = (mon: string) => Array.from({ length: 7 }, (_, i) => addDays(mon, i));
export const fieldStaff = (s: OpsState) => s.people.filter((p) => p.kind === "supervisor" || p.kind === "electrician" || p.kind === "apprentice");

export interface Coverage {
  date: string;
  jobId: string;
  people: string[];
  lead: boolean;
  weekend: boolean;
}

/** Site days that need a supervisor and do not have one: weekend work always, or three or more on site. */
export function supervisionGaps(s: OpsState, shifts = s.shifts): Coverage[] {
  const by = new Map<string, Coverage>();
  for (const sh of shifts) {
    if (sh.kind !== "site" || !sh.jobId) continue;
    const k = sh.date + "|" + sh.jobId;
    const c = by.get(k) || { date: sh.date, jobId: sh.jobId, people: [], lead: false, weekend: weekday(sh.date) >= 5 };
    c.people.push(sh.person);
    const p = person(s, sh.person);
    if (sh.lead || p?.kind === "supervisor" || p?.kind === "cm") c.lead = true;
    by.set(k, c);
  }
  return [...by.values()].filter((c) => !c.lead && (c.weekend || c.people.length >= 3)).sort((a, b) => a.date.localeCompare(b.date));
}

export function clashes(s: OpsState, shifts = s.shifts) {
  const out: { person: string; date: string; text: string }[] = [];
  const by = new Map<string, typeof shifts>();
  for (const sh of shifts) {
    const k = sh.person + "|" + sh.date;
    by.set(k, [...(by.get(k) || []), sh]);
  }
  for (const [k, list] of by) {
    const [pid, date] = k.split("|");
    if (list.some((x) => x.kind === "leave") && list.some((x) => x.kind === "site")) out.push({ person: pid, date, text: "Rostered on site while on leave" });
    const site = list.filter((x) => x.kind === "site");
    if (site.length > 1 && new Set(site.map((x) => x.jobId)).size > 1) out.push({ person: pid, date, text: "Two sites on the same day" });
    const hours = list.reduce((a, x) => a + x.hours, 0);
    if (hours > 11) out.push({ person: pid, date, text: `${hours} h rostered` });
  }
  return out;
}

export function hoursFor(s: OpsState, pid: string, mon: string, shifts = s.shifts) {
  const end = addDays(mon, 6);
  return shifts.filter((x) => x.person === pid && x.date >= mon && x.date <= end).reduce((a, x) => a + x.hours, 0);
}

/** Uncovered needs: rostered work that nobody is assigned to. */
export const uncovered = (s: OpsState) =>
  s.needs.filter((n) => {
    const assigned = s.shifts.filter((x) => x.date === n.date && x.kind === "site" && ((n.jobId && x.jobId === n.jobId) || (n.ticketId && x.ticketId === n.ticketId)));
    if (n.needsSupervisor) return !assigned.some((x) => x.lead || person(s, x.person)?.kind === "supervisor");
    return assigned.length < n.people;
  });

/* ── quality ────────────────────────────────────────────────────────── */

export function completionBlockers(s: OpsState, jobId: string): string[] {
  const items = s.quality.filter((q) => q.jobId === jobId && q.status !== "Closed");
  const out: string[] = [];
  for (const q of items) {
    if (q.mandatory) out.push(`Mandatory check open: ${q.title}`);
    else if (q.severity === "Critical") out.push(`Critical snag open: ${q.title}`);
  }
  return out;
}

/* ── the Home briefing ──────────────────────────────────────────────── */

export function briefing(s: OpsState) {
  return {
    active: activeJobs(s).length,
    blocked: blocked(s).length,
    missing: missingOrders(s).length,
    over: overBudget(s).length,
    cmReview: cmLoads(s).filter((c) => c.review).length,
    awaiting: awaitingOutcome(s).length,
    stale: staleJobs(s).length,
    delayed: delayedDeliveries(s).length,
    supervision: supervisionGaps(s).length,
    openActions: s.actions.filter((a) => a.status === "Open").length,
    overdueActions: s.actions.filter((a) => a.status === "Open" && a.due < s.today).length,
    repeat: s.tickets.filter(isRepeat).length,
    newWa: s.wa.filter((w) => w.status === "New").length,
  };
}

/** Management exceptions: the problems that need someone to step in, worst first. */
export interface Exception {
  id: string;
  ref: { kind: "job" | "ticket" | "tender" | "person" | "material"; id: string };
  title: string;
  where: string;
  problem: string;
  impact: string;
  impactValue: number;
  owner: string;
  since: string;
  next: string;
  escalation: "Escalated" | "Watching" | "With owner";
  area: "Commercial" | "Operations" | "Maintenance" | "Purchasing" | "Estimating" | "Workforce" | "Quality";
}

export function exceptions(s: OpsState): Exception[] {
  const out: Exception[] = [];
  for (const j of overBudget(s)) {
    const f = fin(s, j);
    out.push({
      id: "x-ob-" + j.id,
      ref: { kind: "job", id: j.id },
      title: `${j.id} ${j.title}`,
      where: j.site,
      problem: f.gp < 0 ? `Forecast to lose ${eurS(-f.gp)}. Costs are running ahead of the contract value.` : `Forecast ${eurS(-f.variance)} over budget; margin down to ${(f.margin * 100).toFixed(2)}%.`,
      impact: `${eurS(-f.variance)} overrun`,
      impactValue: -f.variance,
      owner: j.cm,
      since: j.recovery ? j.lastUpdate : addDays(s.today, -7),
      next: j.recovery ? `Recovery plan requested: ${j.recovery}` : "Ask the contracts manager for a recovery plan",
      escalation: f.gp < 0 || -f.variance > 20000 ? "Escalated" : "Watching",
      area: "Commercial",
    });
  }
  for (const j of blocked(s)) {
    const b = j.block!;
    out.push({
      id: "x-bl-" + j.id,
      ref: { kind: "job", id: j.id },
      title: `${j.id} ${j.title}`,
      where: j.site,
      problem: b.reason,
      impact: `${daysBetween(b.since, s.today)} days blocked, ${eurS(fin(s, j).contract - fin(s, j).actualTotal)} of work waiting`,
      impactValue: (fin(s, j).contract - fin(s, j).actualTotal) * 0.05,
      owner: b.owner,
      since: b.since,
      next: b.nextAction,
      escalation: b.reviewDate < s.today ? "Escalated" : "With owner",
      area: "Operations",
    });
  }
  for (const m of missingOrders(s)) {
    out.push({
      id: "x-mo-" + m.key,
      ref: m.ref.kind === "ticket" ? { kind: "ticket", id: m.ref.id } : { kind: "job", id: m.ref.id },
      title: `${m.ref.id} ${m.label}`,
      where: m.impact,
      problem: m.reqId ? `Should have been ordered by ${m.since.split("-").reverse().join("/")}. Still at the request stage.` : "Part identified on site but no purchase request or order exists.",
      impact: m.ref.kind === "ticket" ? "Repeat visits continue; customer line stopped" : "Work stops when stock runs out",
      impactValue: 4000,
      owner: m.reqId ? "shane" : "marie",
      since: m.since,
      next: m.reqId ? "Approve and place the order" : "Raise a purchase request",
      escalation: daysBetween(m.since, s.today) > 5 ? "Escalated" : "With owner",
      area: m.ref.kind === "ticket" ? "Maintenance" : "Purchasing",
    });
  }
  for (const c of cmLoads(s).filter((c) => c.review)) {
    out.push({
      id: "x-cm-" + c.id,
      ref: { kind: "person", id: c.id },
      title: `${c.name}: workload review`,
      where: `${c.jobs} active jobs`,
      problem: c.reasons.join("; ") + ".",
      impact: `${c.stale} jobs without a current update`,
      impactValue: c.stale * 1500,
      owner: "sean",
      since: addDays(s.today, -7),
      next: c.jobs >= CM_JOB_LIMIT ? "Reassign jobs to a manager with capacity" : "Request updates on the overdue jobs",
      escalation: "Watching",
      area: "Workforce",
    });
  }
  for (const g of supervisionGaps(s)) {
    const j = s.jobs.find((x) => x.id === g.jobId);
    out.push({
      id: "x-sv-" + g.jobId + g.date,
      ref: { kind: "job", id: g.jobId },
      title: `${g.jobId} ${j?.title || ""}`,
      where: `${g.weekend ? "Weekend" : ""} ${g.date.split("-").reverse().join("/")}`.trim(),
      problem: `${g.people.length} people rostered with no supervisor on site.`,
      impact: "Unsupervised live working; breaks the supervision policy",
      impactValue: 6000,
      owner: j?.cm || "sean",
      since: s.today,
      next: "Allocate a supervisor",
      escalation: "Escalated",
      area: "Quality",
    });
  }
  for (const t of s.tenders.filter((t) => t.conflict)) {
    out.push({
      id: "x-tn-" + t.id,
      ref: { kind: "tender", id: t.id },
      title: `${t.id} ${t.project}`,
      where: t.contractor,
      problem: t.conflict!,
      impact: `${eurS(t.value)} tender with no verified outcome`,
      impactValue: 2000,
      owner: t.estimator,
      since: t.submitted || t.deadline,
      next: "Verify the outcome and the successful contractor",
      escalation: "With owner",
      area: "Estimating",
    });
  }
  const order = { Escalated: 0, Watching: 1, "With owner": 2 };
  return out.sort((a, b) => order[a.escalation] - order[b.escalation] || b.impactValue - a.impactValue);
}

const eurS = (n: number) => "€" + Math.round(Math.abs(n)).toLocaleString("en-IE");

export const STAGE_TONE: Record<Stage, "neutral" | "ok" | "warn" | "bad" | "accent" | "info"> = {
  Awarded: "neutral",
  Planning: "info",
  Scheduled: "info",
  "In Progress": "accent",
  Blocked: "bad",
  "Testing & Snagging": "warn",
  "Ready for Sign-off": "ok",
  Completed: "ok",
};

export function healthOf(s: OpsState, j: Job): { tone: "ok" | "warn" | "bad"; label: string } {
  const f = fin(s, j);
  if (f.gp < 0) return { tone: "bad", label: "Loss-making" };
  if (f.variance < 0) return { tone: "bad", label: "Over budget" };
  if (f.margin < f.budgetMargin - 0.02) return { tone: "warn", label: "Margin slipping" };
  return { tone: "ok", label: "On budget" };
}
