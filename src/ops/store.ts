/* The operations store: one state object, saved in this browser, with every change made through a
   named action. All modules, reports, the AI answers and the field view read the same records, so a
   change anywhere shows up everywhere. Nothing here talks to a server. */

import { useSyncExternalStore } from "react";
import { addDays, at, isoWeek, todayISO, fmtDate, weekday } from "./time";
import { buildSeed, SEED_VERSION } from "./seed";
import { clashes, completionBlockers, fieldStaff, fin, person, rosterWeek, supervisionGaps } from "./calc";
import type {
  Action,
  CostKind,
  Job,
  MaterialReq,
  MeetingKind,
  OpsState,
  Persona,
  QualityItem,
  ReportId,
  Shift,
  Stage,
  Tender,
  TenderStage,
  Ticket,
} from "./types";

const KEY = "moroney.ops";

function load(): OpsState {
  const today = todayISO();
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) {
      const s = JSON.parse(raw) as OpsState;
      if (s.version === SEED_VERSION) return { ...s, today };
    }
  } catch {
    /* fall through to a fresh seed */
  }
  return buildSeed(today);
}

let state: OpsState = load();
const listeners = new Set<() => void>();
let saveT: number | undefined;

function emit() {
  listeners.forEach((l) => l());
  if (typeof window === "undefined") return;
  window.clearTimeout(saveT);
  saveT = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: the session still works */
    }
  }, 120);
}

export const getOps = () => state;

/** For page-specific changes that have no named action: change the draft, optionally log it. */
export function mutate(fn: (d: OpsState) => void, logText?: string, ref?: OpsState["log"][number]["ref"]) {
  set(fn, logText, ref);
}
export function subscribeOps(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useOps(): OpsState {
  return useSyncExternalStore(subscribeOps, getOps, getOps);
}

/* ── toasts: short confirmations, not stored ───────────────────────── */

export type Toast = { id: number; text: string; tone?: "ok" | "warn" | "bad" };
let toasts: Toast[] = [];
const toastL = new Set<() => void>();
let toastN = 0;
export function toast(text: string, tone: Toast["tone"] = "ok") {
  const t = { id: ++toastN, text, tone };
  toasts = [...toasts, t];
  toastL.forEach((l) => l());
  window.setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    toastL.forEach((l) => l());
  }, 4200);
}
export const useToasts = () =>
  useSyncExternalStore(
    (l) => {
      toastL.add(l);
      return () => toastL.delete(l);
    },
    () => toasts,
    () => toasts,
  );

/* ── helpers ───────────────────────────────────────────────────────── */

function set(fn: (d: OpsState) => void, logText?: string, ref?: OpsState["log"][number]["ref"], who?: string) {
  const d: OpsState = structuredClone(state);
  fn(d);
  if (logText) d.log.unshift({ id: `lg-${++d.seq}`, at: new Date().toISOString(), who: who || actor(d), text: logText, ref });
  if (d.log.length > 160) d.log.length = 160;
  state = d;
  emit();
}

const actor = (d: OpsState) => (d.persona === "sean" ? "sean" : d.persona === "marie" ? "marie" : "jamie");
export const actorId = () => actor(state);
const job = (d: OpsState, id: string) => d.jobs.find((j) => j.id === id)!;
const ticket = (d: OpsState, id: string) => d.tickets.find((t) => t.id === id)!;
const nowIso = () => new Date().toISOString();
const nextId = (d: OpsState, prefix: string, list: { id: string }[], pad = 4) => {
  const nums = list.map((x) => Number(x.id.replace(/\D/g, ""))).filter((n) => !isNaN(n));
  return `${prefix}-${String(Math.max(0, ...nums) + 1).padStart(pad, "0")}`;
};

/** Post an actual cost and burn the same amount off the estimate to complete, so a posting that was
    already forecast does not move the forecast final cost. Anything beyond the estimate is a real overrun. */
function postCost(d: OpsState, jobId: string, kind: CostKind, amount: number, desc: string, source: "LiveCosts" | "Blip" | "Pulse", ref: string, extra: Partial<OpsState["txns"][number]> = {}) {
  const j = job(d, jobId);
  d.txns.push({ id: `LC-${String(d.txns.length + 1 + d.seq).padStart(5, "0")}`, jobId, kind, date: d.today, week: isoWeek(d.today), desc, amount, source, ref, ...extra });
  d.seq++;
  j.etc[kind] = Math.max(0, j.etc[kind] - amount);
}

/* ── demo controls ─────────────────────────────────────────────────── */

export const ops = {
  reset() {
    state = buildSeed(todayISO());
    emit();
    toast("Demo reset to the starting position");
  },
  setPersona(p: Persona) {
    set((d) => {
      d.persona = p;
    });
  },
  setStaleDays(n: number) {
    set((d) => {
      d.staleDays = n;
    }, `Stale update threshold set to ${n} days`);
  },

  /* ── jobs ──────────────────────────────────────────────────────── */

  createJob(input: { title: string; client: string; site: string; region: Job["region"]; dept: Job["dept"]; cm: string; contract: number; budgetPct: number; start: string; finish: string }) {
    let id = "";
    set((d) => {
      id = nextId(d, "ME", d.jobs, 4);
      const total = Math.round(input.contract * input.budgetPct);
      const prof = { Commercial: [0.48, 0.37], Industrial: [0.45, 0.4], Residential: [0.52, 0.4], "Public Lighting": [0.35, 0.45], "Small Works": [0.6, 0.35] }[input.dept];
      const labour = Math.round(total * prof[0]);
      const materials = Math.round(total * prof[1]);
      const budget = { labour, materials, subcontract: total - labour - materials };
      d.jobs.unshift({
        id,
        title: input.title,
        client: input.client,
        site: input.site,
        region: input.region,
        dept: input.dept,
        stage: "Awarded",
        cm: input.cm,
        crew: [],
        contract: input.contract,
        budget,
        etc: { ...budget },
        subCommitted: 0,
        variations: [],
        start: input.start,
        finish: input.finish,
        progress: 0,
        lastUpdate: d.today,
        milestones: [],
        notes: [{ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: "Job created in Pulse.", kind: "system" }],
        docs: [],
        lastWeekFfc: total,
      });
    }, `Created job ${input.title}`);
    toast(`Created ${id}`);
    return id;
  },

  /** Change a job's stage. Blocking needs a reason, owner, next action and review date; completion
      is refused while mandatory checks or critical snags are open. */
  setStage(jobId: string, stage: Stage, block?: { reason: string; owner: string; nextAction: string; reviewDate: string }): string | null {
    const s = state;
    if (stage === "Completed" || stage === "Ready for Sign-off") {
      const bl = completionBlockers(s, jobId);
      if (stage === "Completed" && bl.length) return bl.join(". ");
    }
    if (stage === "Blocked" && (!block || !block.reason.trim() || !block.owner || !block.nextAction.trim() || !block.reviewDate)) return "A blocked job needs a reason, an accountable owner, a next action and a review date.";
    set(
      (d) => {
        const j = job(d, jobId);
        j.stage = stage;
        j.lastUpdate = d.today;
        if (stage === "Blocked" && block) j.block = { ...block, since: d.today };
        else if (stage !== "Blocked") j.block = undefined;
        if (stage === "Completed") j.progress = 100;
        j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: stage === "Blocked" ? `Blocked: ${block!.reason}` : `Stage moved to ${stage}.`, kind: "update" });
      },
      `${jobId} moved to ${stage}`,
      { kind: "job", id: jobId },
    );
    toast(`${jobId} is now ${stage}`);
    return null;
  },

  updateBlock(jobId: string, patch: Partial<NonNullable<Job["block"]>>) {
    set(
      (d) => {
        const j = job(d, jobId);
        if (j.block) Object.assign(j.block, patch);
      },
      `${jobId} blocker updated`,
      { kind: "job", id: jobId },
    );
  },

  recordUpdate(jobId: string, text: string, progress?: number, who?: string) {
    set(
      (d) => {
        const j = job(d, jobId);
        j.lastUpdate = d.today;
        if (progress != null) j.progress = Math.max(0, Math.min(100, progress));
        j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: who || actor(d), text, kind: "update" });
      },
      `Update recorded on ${jobId}`,
      { kind: "job", id: jobId },
      who,
    );
    toast(`Update saved on ${jobId}`);
  },

  requestUpdate(jobId: string) {
    const j = state.jobs.find((x) => x.id === jobId)!;
    set(
      (d) => {
        job(d, jobId).notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: `Update requested from ${person(d, j.cm)?.name}. Sent as an in-app request (no email or WhatsApp sent).`, kind: "system" });
      },
      `Requested an update on ${jobId} from ${person(state, j.cm)?.name}`,
      { kind: "job", id: jobId },
    );
    toast(`Update requested from ${person(state, j.cm)?.name.split(" ")[0]}`);
  },

  assignCm(jobIds: string[], cm: string) {
    set(
      (d) => {
        for (const id of jobIds) {
          const j = job(d, id);
          j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: `Reassigned from ${person(d, j.cm)?.name} to ${person(d, cm)?.name}.`, kind: "decision" });
          j.cm = cm;
          if (j.block && j.block.owner !== cm) j.block.owner = cm;
        }
      },
      `Reassigned ${jobIds.length} job${jobIds.length === 1 ? "" : "s"} to ${person(state, cm)?.name}`,
    );
    toast(`${jobIds.length} job${jobIds.length === 1 ? "" : "s"} moved to ${person(state, cm)?.name}`);
  },

  setEtc(jobId: string, kind: CostKind, value: number) {
    set(
      (d) => {
        job(d, jobId).etc[kind] = Math.max(0, Math.round(value));
      },
      `${jobId} estimate to complete (${kind}) set to €${Math.round(value).toLocaleString("en-IE")}`,
      { kind: "job", id: jobId },
    );
  },

  approveVariation(jobId: string, vid: string) {
    set(
      (d) => {
        const v = job(d, jobId).variations.find((x) => x.id === vid);
        if (v) v.status = "Approved";
      },
      `Variation ${vid} approved on ${jobId}`,
      { kind: "job", id: jobId },
    );
    toast(`Variation ${vid} approved`);
  },

  requestRecovery(jobId: string, owner: string, due: string, note: string) {
    let aid = "";
    set(
      (d) => {
        const j = job(d, jobId);
        j.recovery = note;
        aid = nextId(d, "ACT", d.actions, 3);
        d.actions.unshift({ id: aid, title: `Recovery plan for ${jobId}: ${note}`, ref: { kind: "job", id: jobId }, owner, due, status: "Open", raisedBy: actor(d), raisedOn: d.today, meeting: "contracts", history: [{ at: nowIso(), text: "Raised from Job Costing" }], carried: 0 });
        j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: `Recovery plan requested from ${person(d, owner)?.name} for Thursday's contracts meeting (${aid}).`, kind: "decision" });
      },
      `Requested a recovery plan for ${jobId}`,
      { kind: "job", id: jobId },
    );
    toast(`${aid} added to Thursday's contracts meeting`);
    return aid;
  },

  /* ── management actions ───────────────────────────────────────── */

  addAction(a: { title: string; owner: string; due: string; meeting?: MeetingKind; ref?: Action["ref"] }) {
    let id = "";
    set((d) => {
      id = nextId(d, "ACT", d.actions, 3);
      d.actions.unshift({ id, ...a, status: "Open", raisedBy: actor(d), raisedOn: d.today, history: [{ at: nowIso(), text: "Raised" }], carried: 0 });
    }, `Action raised: ${a.title}`);
    toast(`${id} assigned to ${person(state, a.owner)?.name}`);
    return id;
  },
  completeAction(id: string, note = "Done") {
    set(
      (d) => {
        const a = d.actions.find((x) => x.id === id);
        if (!a) return;
        a.status = "Done";
        a.history.push({ at: nowIso(), text: note });
      },
      `Action ${id} closed`,
      { kind: "action", id },
    );
  },
  updateAction(id: string, patch: Partial<Action>, note?: string) {
    set((d) => {
      const a = d.actions.find((x) => x.id === id);
      if (!a) return;
      Object.assign(a, patch);
      if (note) a.history.push({ at: nowIso(), text: note });
    }, note ? `${id}: ${note}` : undefined);
  },

  /* ── LiveCosts import (simulated) ─────────────────────────────── */

  importPreview() {
    const s = state;
    const week = isoWeek(s.today);
    const pick = s.jobs.filter((j) => ["In Progress", "Testing & Snagging"].includes(j.stage)).slice(0, 7);
    return pick.map((j, i) => {
      const kind: CostKind = i % 3 === 2 ? "materials" : "labour";
      const amount = Math.min(Math.max(380, Math.round((fin(s, j).etc[kind] * (0.06 + (i % 4) * 0.02)) / 10) * 10), fin(s, j).etc[kind]);
      return { jobId: j.id, kind, amount, desc: kind === "labour" ? `Week ${week} labour, ${2 + (i % 4)} operatives (Blip timesheets)` : `Supplier invoice, ${["Nore Electrical Wholesale", "Leinster Cable and Supply"][i % 2]}` };
    }).filter((x) => x.amount > 0);
  },
  commitImport(lines: { jobId: string; kind: CostKind; amount: number; desc: string }[]) {
    set((d) => {
      for (const l of lines) postCost(d, l.jobId, l.kind, l.amount, l.desc, l.kind === "labour" ? "Blip" : "LiveCosts", `IMP-${isoWeek(d.today)}-${l.jobId.slice(3)}`);
      d.lastImport = nowIso();
      const src = d.sources.find((x) => x.id === "LiveCosts");
      if (src) {
        src.lastRefresh = d.lastImport;
        src.records = d.txns.length;
      }
    }, `LiveCosts import: ${lines.length} postings, €${lines.reduce((a, l) => a + l.amount, 0).toLocaleString("en-IE")}`, undefined, "LiveCosts");
    toast(`Imported ${lines.length} postings from LiveCosts`);
  },

  refreshSource(id: string) {
    set((d) => {
      const src = d.sources.find((x) => x.id === id);
      if (src) src.lastRefresh = nowIso();
    }, `${id} refreshed`, undefined, id);
    toast(`${id} refreshed`);
  },
  resolveMatch(sourceId: string, matchId: string) {
    set((d) => {
      const src = d.sources.find((x) => x.id === sourceId);
      const m = src?.matches.find((x) => x.id === matchId);
      if (!m) return;
      m.resolved = true;
      if (matchId === "LCM-1") postCost(d, "ME-2481", "labour", 1260, "Re-coded from job 2841: 3 labour lines, Block B", "LiveCosts", "LC-RECODE-2841");
      if (matchId === "BLM-1") job(d, "ME-2481").notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: "Blip", text: "Rory Dunphy's 9.5 h last Saturday attached to Block B weekend working.", kind: "system" });
    }, `${sourceId}: matching issue resolved`, undefined);
    toast("Matching issue resolved");
  },

  /* ── maintenance tickets ──────────────────────────────────────── */

  createPartsRequest(ticketId: string, partIndex: number) {
    let rid = "";
    set(
      (d) => {
        const t = ticket(d, ticketId);
        const p = t.parts[partIndex];
        rid = nextId(d, "MR", d.materials, 4);
        d.materials.unshift({
          id: rid,
          ticketId,
          item: p.item,
          spec: p.spec,
          qty: p.qty,
          unit: "no.",
          supplier: p.supplier,
          estCost: p.estCost * p.qty,
          stage: "Requested",
          requestedBy: actor(d),
          owner: "shane",
          requestedOn: d.today,
          orderBy: d.today,
          neededBy: addDays(d.today, 2),
          impact: `${t.customer}: ${t.fault}. Return visit cannot be booked until it arrives.`,
        });
        p.reqId = rid;
        t.status = "Awaiting parts";
        t.unresolved = `Waiting for ${p.item.toLowerCase()} (${rid}) to be ordered.`;
        t.lastUpdate = d.today;
        t.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: actor(d), text: `Purchase request ${rid} raised for ${p.item} (${p.spec}).`, kind: "update" });
      },
      `Parts request raised for ${ticketId}`,
      { kind: "ticket", id: ticketId },
    );
    toast(`${rid} sent to purchasing`);
    return rid;
  },
  requestTicketUpdate(ticketId: string) {
    const t = state.tickets.find((x) => x.id === ticketId)!;
    set(
      (d) => {
        ticket(d, ticketId).comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: actor(d), text: `Update requested from ${person(d, t.electrician)?.name || "the team"} (in-app request, nothing sent externally).`, kind: "system" });
      },
      `Requested an update on ${ticketId}`,
      { kind: "ticket", id: ticketId },
    );
    toast(`Update requested from ${person(state, t.electrician)?.name.split(" ")[0] || "the team"}`);
  },
  assignElectrician(ticketId: string, who: string) {
    set(
      (d) => {
        const t = ticket(d, ticketId);
        t.electrician = who;
        if (t.status === "New") t.status = "Assigned";
        t.lastUpdate = d.today;
      },
      `${ticketId} assigned to ${person(state, who)?.name}`,
      { kind: "ticket", id: ticketId },
    );
    toast(`Assigned to ${person(state, who)?.name}`);
  },
  bookVisit(ticketId: string, date: string, who: string) {
    set(
      (d) => {
        const t = ticket(d, ticketId);
        t.nextVisit = date;
        t.electrician = who;
        t.status = "Return visit booked";
        t.lastUpdate = d.today;
        t.unresolved = `Return visit booked for ${fmtDate(date)} with ${person(d, who)?.name}.`;
        t.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: actor(d), text: `Visit ${t.visits.length + 1} booked for ${fmtDate(date)} with ${person(d, who)?.name}. Customer access to be confirmed.`, kind: "update" });
        // On the roster too: replace whatever they had that day.
        d.shifts = d.shifts.filter((x) => !(x.person === who && x.date === date && x.kind === "site"));
        d.shifts.push({ id: `SH-${++d.seq}`, person: who, date, kind: "site", ticketId, label: `${ticketId} ${t.customer}`, hours: 4 });
        d.needs = d.needs.filter((n) => n.ticketId !== ticketId);
      },
      `${ticketId} return visit booked`,
      { kind: "ticket", id: ticketId },
    );
    toast(`Visit booked for ${fmtDate(date)}`);
  },
  recordRepair(ticketId: string, text: string, photo: string, caption: string) {
    set(
      (d) => {
        const t = ticket(d, ticketId);
        const who = t.electrician || actor(d);
        t.visits.push({ date: d.today, who, hours: 2.5, outcome: text });
        t.repair = text;
        t.status = "Awaiting verification";
        t.nextVisit = undefined;
        t.lastUpdate = d.today;
        t.unresolved = "Repair recorded. A supervisor needs to verify before the ticket closes.";
        t.evidence.unshift({ id: `ev-${++d.seq}`, at: nowIso(), who, caption, photo });
        t.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who, text: `Repair recorded: ${text}`, kind: "visit" });
        for (const p of t.parts) {
          const r = d.materials.find((m) => m.id === p.reqId);
          if (r && r.stage === "Delivered") r.stage = "Installed";
        }
      },
      `${ticketId} repair recorded`,
      { kind: "ticket", id: ticketId },
    );
    toast("Repair and evidence submitted for verification");
  },
  verifyCompletion(ticketId: string, supervisor: string) {
    set(
      (d) => {
        const t = ticket(d, ticketId);
        t.status = "Completed";
        t.verifiedBy = supervisor;
        t.lastUpdate = d.today;
        t.unresolved = "";
        t.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: supervisor, text: "Verified on site: test readings and photos checked. Ticket closed.", kind: "update" });
        for (const q of d.quality) if (q.ticketId === ticketId && q.status !== "Closed") Object.assign(q, { status: "Closed", closedBy: supervisor });
      },
      `${ticketId} verified and closed`,
      { kind: "ticket", id: ticketId },
    );
    toast(`${ticketId} verified and closed`);
  },

  /* ── purchasing ───────────────────────────────────────────────── */

  createRequest(input: Omit<MaterialReq, "id" | "stage" | "requestedOn" | "owner"> & { owner?: string }) {
    let id = "";
    set((d) => {
      id = nextId(d, "MR", d.materials, 4);
      d.materials.unshift({ ...input, id, stage: "Requested", requestedOn: d.today, owner: input.owner || "shane" });
    }, `Purchase request raised: ${input.item}`);
    toast(`${id} raised`);
    return id;
  },
  advanceMaterial(id: string) {
    const order: MaterialReq["stage"][] = ["Requested", "Sourcing", "Quotation Received", "Awaiting Approval"];
    set(
      (d) => {
        const r = d.materials.find((m) => m.id === id)!;
        const i = order.indexOf(r.stage);
        if (i > -1 && i < order.length - 1) r.stage = order[i + 1];
      },
      `${id} moved on`,
      { kind: "material", id },
    );
  },
  approveOrder(id: string) {
    let po = "";
    set(
      (d) => {
        const r = d.materials.find((m) => m.id === id)!;
        po = `PO-${55260 + d.materials.filter((m) => m.po).length}`;
        r.stage = "Ordered";
        r.po = po;
        r.orderedOn = d.today;
        r.expected = r.expected && r.expected > d.today ? r.expected : addDays(d.today, r.ticketId ? 1 : 3);
        if (r.ticketId) {
          const t = ticket(d, r.ticketId);
          t.unresolved = `${r.item} on order (${po}), due ${fmtDate(r.expected)}.`;
          t.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: "shane", text: `${po} placed with ${r.supplier}. Due ${fmtDate(r.expected)}.`, kind: "update" });
        }
      },
      `Order approved for ${id}`,
      { kind: "material", id },
    );
    toast(`${po} placed (simulated)`);
    return po;
  },
  recordDelivery(id: string) {
    set(
      (d) => {
        const r = d.materials.find((m) => m.id === id)!;
        r.stage = "Delivered";
        r.deliveredOn = d.today;
        if (r.jobId) {
          // The commitment becomes an actual cost; the estimate to complete is untouched.
          d.txns.push({ id: `GRN-${++d.seq}`, jobId: r.jobId, kind: "materials", date: d.today, week: isoWeek(d.today), desc: `Goods received: ${r.item} (${r.po})`, amount: r.estCost, source: "Pulse", ref: r.po || r.id, supplier: r.supplier });
          const j = job(d, r.jobId);
          j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: "shane", text: `${r.item} delivered (${r.po}). Ready for scheduling.`, kind: "system" });
          if (j.block && /material|deliver|stock|order/i.test(j.block.reason)) j.block.nextAction = "Materials on site. Reschedule the crew.";
        }
        if (r.ticketId) {
          const t = ticket(d, r.ticketId);
          t.status = "Ready to book";
          t.unresolved = `${r.item} delivered ${fmtDate(d.today)}. Book the return visit.`;
          t.lastUpdate = d.today;
          t.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: "shane", text: `${r.item} delivered to Cillin Hill stores. Ready for the return visit.`, kind: "update" });
          d.needs = d.needs.filter((n) => n.ticketId !== r.ticketId);
          d.needs.push({ id: `WN-${++d.seq}`, date: addDays(d.today, 1), ticketId: r.ticketId, label: `${r.ticketId} return visit, ${t.customer}`, people: 1, needsSupervisor: false, region: t.region });
        }
      },
      `Delivery recorded for ${id}`,
      { kind: "material", id },
    );
    toast("Delivery recorded. The linked work can now be scheduled.");
  },
  markInstalled(id: string) {
    set(
      (d) => {
        const r = d.materials.find((m) => m.id === id)!;
        r.stage = "Installed";
      },
      `${id} allocated and installed`,
      { kind: "material", id },
    );
  },

  /* ── tenders ──────────────────────────────────────────────────── */

  setTenderStage(id: string, stage: TenderStage) {
    set(
      (d) => {
        const t = d.tenders.find((x) => x.id === id)!;
        t.stage = stage;
        if (stage === "Submitted" && !t.submitted) t.submitted = d.today;
      },
      `${id} moved to ${stage}`,
      { kind: "tender", id },
    );
  },
  verifyOutcome(id: string, o: { stage: "Won" | "Lost" | "Withdrawn"; winner: string; price?: number; source: Tender["evidence"][number]["source"]; note: string }) {
    set(
      (d) => {
        const t = d.tenders.find((x) => x.id === id)!;
        t.stage = o.stage;
        t.winner = o.winner;
        t.winningPrice = o.price;
        t.lastVerified = d.today;
        t.conflict = undefined;
        t.evidence.unshift({ source: o.source, date: d.today, note: `Verified by ${person(d, actor(d))?.name}: ${o.note}` });
        t.followUp = undefined;
        for (const a of d.actions) if (a.status === "Open" && a.ref?.kind === "tender" && a.ref.id === id) {
          a.status = "Done";
          a.history.push({ at: nowIso(), text: `Outcome verified: ${o.stage}, ${o.winner}` });
        }
        const src = d.sources.find((x) => x.id === "Excel");
        const m = src?.matches.find((x) => x.text.includes(id));
        if (m) m.resolved = true;
      },
      `${id} outcome verified: ${o.stage}, successful contractor ${o.winner}`,
      { kind: "tender", id },
    );
    toast(`${id} outcome recorded and verified`);
  },
  assignFollowUp(id: string, owner: string, due: string, note: string) {
    set(
      (d) => {
        d.tenders.find((x) => x.id === id)!.followUp = { owner, due, note };
      },
      `${id} follow-up assigned to ${person(state, owner)?.name}`,
      { kind: "tender", id },
    );
    toast(`Follow-up assigned to ${person(state, owner)?.name}`);
  },
  convertTender(id: string, cm: string) {
    const t = state.tenders.find((x) => x.id === id)!;
    let jid = "";
    set(
      (d) => {
        jid = nextId(d, "ME", d.jobs, 4);
        const tt = d.tenders.find((x) => x.id === id)!;
        const budget = { ...tt.estimate };
        d.jobs.unshift({
          id: jid,
          title: tt.project,
          client: tt.contractor,
          site: tt.project,
          region: tt.region,
          dept: tt.sector,
          stage: "Awarded",
          cm,
          crew: [],
          contract: tt.winningPrice || tt.value,
          budget,
          etc: { ...budget },
          subCommitted: 0,
          variations: [],
          start: addDays(d.today, 21),
          finish: addDays(d.today, 21 + 70),
          progress: 0,
          lastUpdate: d.today,
          milestones: [],
          notes: [{ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: `Created from tender ${id}. Estimate loaded as the budget; tender documents attached.`, kind: "system" }],
          docs: [...tt.docs],
          lastWeekFfc: budget.labour + budget.materials + budget.subcontract,
          tenderId: id,
        });
        tt.jobId = jid;
      },
      `${id} converted to job`,
      { kind: "tender", id },
    );
    toast(`${t.project} is now job ${jid}`);
    return jid;
  },

  /* ── workforce and roster ─────────────────────────────────────── */

  moveShift(id: string, to: { person?: string; date?: string }) {
    set((d) => {
      const sh = d.shifts.find((x) => x.id === id);
      if (sh) Object.assign(sh, to);
    }, "Roster changed");
  },
  setShift(person: string, date: string, jobId: string | null, opts: { label?: string; hours?: number; lead?: boolean; kind?: Shift["kind"] } = {}) {
    set((d) => {
      d.shifts = d.shifts.filter((x) => !(x.person === person && x.date === date && x.kind !== "leave"));
      if (jobId || opts.kind) {
        const j = jobId ? d.jobs.find((x) => x.id === jobId) : undefined;
        d.shifts.push({ id: `SH-${++d.seq}`, person, date, kind: opts.kind || "site", jobId: jobId || undefined, label: opts.label || (j ? `${j.id} ${j.title.split(",")[0]}` : "Office"), hours: opts.hours ?? 8.5, lead: opts.lead });
      }
    }, `Roster changed for ${person} on ${fmtDate(date)}`);
  },
  assignSupervisor(jobId: string, date: string, supervisor: string) {
    set(
      (d) => {
        d.shifts = d.shifts.filter((x) => !(x.person === supervisor && x.date === date && x.kind === "site"));
        d.shifts.push({ id: `SH-${++d.seq}`, person: supervisor, date, kind: "site", jobId, label: `${jobId} supervising`, hours: weekday(date) >= 5 ? 10 : 8.5, lead: true });
        const j = job(d, jobId);
        j.supervisor = supervisor;
        j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: `${person(d, supervisor)?.name} allocated as supervisor for ${fmtDate(date)}.`, kind: "decision" });
        d.needs = d.needs.filter((n) => !(n.jobId === jobId && n.date === date && n.needsSupervisor));
      },
      `${person(state, supervisor)?.name} allocated to supervise ${jobId}`,
      { kind: "job", id: jobId },
    );
    toast(`${person(state, supervisor)?.name} will supervise ${jobId}`);
  },

  /** Propose next week's roster from availability, skills and job needs. Nothing changes until approved. */
  generateRoster() {
    set((d) => {
      const mon = addDays(rosterWeek(d), 7);
      const days = [0, 1, 2, 3, 4].map((i) => addDays(mon, i));
      const people = fieldStaff(d);
      const leave: Record<string, number[]> = { kevin: [0], niall: [2, 3], josh: [4] };
      const live = d.jobs.filter((j) => ["In Progress", "Testing & Snagging", "Scheduled"].includes(j.stage));
      const want = (j: Job) => Math.max(1, Math.min(6, Math.round(fin(d, j).etc.labour / 9000)));
      const out: Shift[] = [];
      let n = 0;
      for (const date of days) {
        const di = days.indexOf(date);
        const free = new Set(people.filter((p) => !leave[p.id]?.includes(di)).map((p) => p.id));
        for (const p of people) if (leave[p.id]?.includes(di)) out.push({ id: `PR-${++n}`, person: p.id, date, kind: "leave", label: "Annual leave (Blip)", hours: 0 });
        // Biggest remaining labour first; local crews first; supervisors lead where the crew is three or more.
        const ordered = [...live].sort((a, b) => fin(d, b).etc.labour - fin(d, a).etc.labour);
        for (const j of ordered) {
          const need = want(j);
          const local = people.filter((p) => free.has(p.id) && p.kind !== "supervisor" && p.base === j.region);
          const crew = local.slice(0, need);
          for (const p of crew) {
            free.delete(p.id);
            out.push({ id: `PR-${++n}`, person: p.id, date, kind: "site", jobId: j.id, label: `${j.id} ${j.title.split(",")[0]}`, hours: 8.5 });
          }
          if (crew.length >= 3) {
            const sup = people.find((p) => free.has(p.id) && p.kind === "supervisor" && p.base === j.region);
            if (sup) {
              free.delete(sup.id);
              out.push({ id: `PR-${++n}`, person: sup.id, date, kind: "site", jobId: j.id, label: `${j.id} supervising`, hours: 8.5, lead: true });
            }
          }
        }
        for (const id of free) out.push({ id: `PR-${++n}`, person: id, date, kind: "office", label: "Unallocated: yard, stores or small works", hours: 8 });
      }
      d.proposed = out;
    }, "Roster Assistant proposed next week's roster", undefined, "Roster Assistant");
    toast("Proposed roster ready for review. Nothing is published until you approve it.");
  },
  editProposed(id: string, patch: Partial<Shift>) {
    set((d) => {
      const sh = d.proposed?.find((x) => x.id === id);
      if (sh) Object.assign(sh, patch);
    });
  },
  discardProposed() {
    set((d) => {
      d.proposed = null;
    }, "Proposed roster discarded");
  },
  approveRoster() {
    set((d) => {
      if (!d.proposed) return;
      const mon = addDays(rosterWeek(d), 7);
      const end = addDays(mon, 6);
      d.shifts = d.shifts.filter((x) => x.date < mon || x.date > end).concat(d.proposed.map((x, i) => ({ ...x, id: `SH-${d.seq + i + 1}` })));
      d.seq += d.proposed.length + 1;
      d.proposed = null;
      d.rosterPublished = nowIso();
    }, "Next week's roster approved and published (simulated: no messages sent)");
    toast("Roster published in Pulse. No WhatsApp or email was sent.");
  },

  /* ── quality ──────────────────────────────────────────────────── */

  addQuality(q: Omit<QualityItem, "id" | "raised" | "status" | "evidence"> & { evidence?: string[] }) {
    let id = "";
    set((d) => {
      id = nextId(d, "QA", d.quality, 3);
      d.quality.unshift({ evidence: [], ...q, id, raised: d.today, status: "Open" });
    }, `Quality item raised: ${q.title}`, q.jobId ? { kind: "job", id: q.jobId } : undefined);
    toast(`${id} raised`);
    return id;
  },
  updateQuality(id: string, patch: Partial<QualityItem>, text?: string) {
    set(
      (d) => {
        const q = d.quality.find((x) => x.id === id);
        if (q) Object.assign(q, patch);
      },
      text || `${id} updated`,
      { kind: "quality", id },
    );
    if (text) toast(text);
  },
  addEvidence(id: string, name: string) {
    set(
      (d) => {
        d.quality.find((x) => x.id === id)?.evidence.push(name);
      },
      `Evidence attached to ${id}`,
      { kind: "quality", id },
    );
    toast("Evidence attached");
  },

  /* ── meetings ─────────────────────────────────────────────────── */

  startMeeting(kind: MeetingKind) {
    let id = "";
    set((d) => {
      const open = d.meetings.find((m) => m.kind === kind && m.status === "Open");
      if (open) {
        id = open.id;
        return;
      }
      id = `MTG-${40 + d.meetings.length + 1}`;
      d.meetings.unshift({ id, kind, date: d.today, status: "Open", decisions: [], index: 0 });
    }, undefined);
    return id;
  },
  meetingIndex(id: string, index: number) {
    set((d) => {
      const m = d.meetings.find((x) => x.id === id);
      if (m) m.index = index;
    });
  },
  recordDecision(id: string, ref: string, text: string, action?: { title: string; owner: string; due: string }) {
    set(
      (d) => {
        const m = d.meetings.find((x) => x.id === id)!;
        let aid: string | undefined;
        if (action) {
          aid = nextId(d, "ACT", d.actions, 3);
          d.actions.unshift({ id: aid, title: action.title, owner: action.owner, due: action.due, status: "Open", raisedBy: actor(d), raisedOn: d.today, meeting: m.kind, history: [{ at: nowIso(), text: `Raised in meeting ${id}` }], carried: 0, ref: refOf(ref) });
        }
        m.decisions.push({ ref, text, at: nowIso(), action: aid });
        for (const a of d.actions) if (a.status === "Open" && (a.ref?.id === ref || a.id === ref) && a.id !== aid) a.history.push({ at: nowIso(), text: `Reviewed in ${id}: ${text}` });
        const j = d.jobs.find((x) => x.id === ref);
        if (j) j.notes.unshift({ id: `n-${++d.seq}`, at: nowIso(), who: actor(d), text: `Meeting decision: ${text}`, kind: "decision" });
      },
      `Decision recorded on ${ref}`,
    );
    toast("Decision recorded");
  },
  closeMeeting(id: string) {
    let carried = 0;
    set((d) => {
      const m = d.meetings.find((x) => x.id === id)!;
      m.status = "Closed";
      for (const a of d.actions)
        if (a.status === "Open" && a.meeting === m.kind && a.raisedOn < d.today) {
          a.carried += 1;
          carried++;
          a.history.push({ at: nowIso(), text: `Carried to the next ${m.kind} meeting` });
        }
    }, "Meeting closed");
    toast(`Meeting closed. ${carried} open action${carried === 1 ? "" : "s"} carried to next week.`);
  },

  /* ── WhatsApp and schedules ───────────────────────────────────── */

  applyWa(id: string) {
    set((d) => {
      const w = d.wa.find((x) => x.id === id)!;
      w.status = "Applied";
      if (w.jobId) {
        const j = job(d, w.jobId);
        j.lastUpdate = d.today;
        if (w.proposal.progress != null) j.progress = w.proposal.progress;
        if (w.proposal.stage) j.stage = w.proposal.stage;
        j.notes.unshift({ id: `n-${++d.seq}`, at: w.at, who: w.from, text: w.proposal.note, kind: "whatsapp" });
      }
      if (w.ticketId) {
        const t = ticket(d, w.ticketId);
        t.lastUpdate = d.today;
        if (w.proposal.ticketStatus) t.status = w.proposal.ticketStatus;
        t.comms.unshift({ id: `c-${++d.seq}`, at: w.at, who: w.from, text: w.proposal.note, kind: "whatsapp" });
      }
    }, "WhatsApp message applied as a job update");
    toast("Applied to the record");
  },
  dismissWa(id: string) {
    set((d) => {
      d.wa.find((x) => x.id === id)!.status = "Dismissed";
    });
  },
  updateSchedule(id: string, patch: Partial<OpsState["schedules"][number]>) {
    set((d) => {
      const s = d.schedules.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    }, "Report schedule updated");
  },
  sendScheduleNow(id: string) {
    set((d) => {
      const s = d.schedules.find((x) => x.id === id);
      if (s) s.lastSent = nowIso();
    }, "Scheduled report delivered in Pulse (simulated)");
    toast("Delivered to recipients' Pulse inboxes (simulated, no email sent)");
  },
  logReport(report: ReportId, period: string) {
    set((d) => {
      d.reports.unshift({ id: `RPT-${d.reports.length + 1}`, report, at: nowIso(), by: actor(d), period });
    }, `Generated report: ${report} (${period})`, { kind: "report", id: report });
  },
};

function refOf(ref: string): Action["ref"] {
  if (ref.startsWith("ME-")) return { kind: "job", id: ref };
  if (ref.startsWith("SW-")) return { kind: "ticket", id: ref };
  if (ref.startsWith("TN-")) return { kind: "tender", id: ref };
  if (ref.startsWith("MR-")) return { kind: "material", id: ref };
  if (ref.startsWith("ACT-") || ref.startsWith("MTG-")) return undefined;
  return { kind: "person", id: ref };
}

export { clashes, supervisionGaps, at };
