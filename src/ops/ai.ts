/* Pulse's answers for Moroney Electrical: deterministic, read from the live ops store, never invented.
   Four capabilities: Operations Assistant, Commercial Analyst, Maintenance Coordinator, Roster Assistant
   (plus the tender register). Each answer says what the data shows, names owners, flags anything stale or
   missing, links rows to their records and offers follow-ups. Changes always go through a confirmation. */

import { ops } from "./store";
import {
  KINDS,
  KIND_LABEL,
  activeJobs,
  awaitingOutcome,
  blocked,
  cmLoads,
  daysSinceUpdate,
  delayedDeliveries,
  exceptions,
  fin,
  firstName,
  isRepeat,
  isStale,
  missingOrders,
  nameOf,
  openTickets,
  overBudget,
  person,
  portfolio,
  supervisionGaps,
  ticketQuestions,
  uncovered,
  clashes,
  fieldStaff,
} from "./calc";
import { addDays, daysBetween, eur, fmtDate, fmtStamp, isoWeek, pct, relAge, signedEur, weekday } from "./time";
import type { OpsPage, Ref } from "./nav";
import type { Job, OpsState, Tender, Ticket } from "./types";

export type AiAction =
  | { label: string; primary?: boolean; ask: string }
  | { label: string; primary?: boolean; open: { page: OpsPage; id?: string; filter?: string; tab?: string } }
  | { label: string; primary?: boolean; confirm: { summary: string; run: () => string } };

export interface OpsAnswer {
  tool: string; // which capability answered
  effect: "read" | "write";
  text: string;
  cols?: string[];
  rows?: string[][];
  refs?: (Ref | null)[];
  actions?: AiAction[];
}

const norm = (q: string) => q.toLowerCase().replace(/[’']/g, "'");
const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
const nextThursday = (today: string) => {
  const wd = weekday(today); // 0 = Monday
  const ahead = (3 - wd + 7) % 7 || 7;
  return addDays(today, ahead);
};
const jobRef = (id: string): Ref => ({ kind: "job", id });
const s1 = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/* ── the router ─────────────────────────────────────────────────────── */

export function opsAnswer(raw: string, s: OpsState): OpsAnswer {
  const q = norm(raw);
  const idJob = raw.match(/ME-\d{4}/i)?.[0].toUpperCase();
  const idTicket = raw.match(/SW-\d{4}/i)?.[0].toUpperCase();
  const idTender = raw.match(/TN-\d{4}/i)?.[0].toUpperCase();

  if (s.persona === "field" && has(q, "margin", "cost", "profit", "budget", "money", "losing"))
    return { tool: "Operations Assistant", effect: "read", text: "Commercial figures are not shown in the site view. Ask your contracts manager or switch to the management view." };

  if (has(q, "recovery plan") && (idJob || has(q, "carlow business park"))) return recovery(s, idJob || "ME-2481");
  if (idJob && has(q, "why", "cause", "over", "explain", "cost", "margin", "losing")) return jobCost(s, idJob);
  if (has(q, "carlow business park")) return jobCost(s, "ME-2481");
  if (has(q, "losing", "loss", "costing us money", "over budget", "overrun", "margin", "making money")) return losing(s);
  if (has(q, "cost move", "moved this week", "weekly change", "this week's costs", "forecast move")) return weekMoves(s);

  if (idTicket && has(q, "raise", "order", "parts request", "purchase")) return raiseParts(s, idTicket);
  if (idTicket) return ticketAsk(s, idTicket);
  if (has(q, "contactor", "packaging works", "fifth visit", "conveyor")) return ticketAsk(s, "SW-1042");
  if (has(q, "small works", "maintenance", "ticket", "callout", "call-out", "repair")) return smallWorks(s);

  if (idTender || has(q, "tender", "who won", "outcome")) return tenders(s, q, idTender);

  if (has(q, "thursday", "management meeting", "meeting", "agenda")) return thursday(s);
  if (has(q, "not been ordered", "not ordered", "missing order", "materials", "missing part", "parts", "deliver")) return materials(s);
  if (has(q, "overloaded", "contracts manager", "workload", "capacity")) return workload(s);
  if (has(q, "allocate", "supervisor for", "cover saturday", "cover the saturday")) return allocateSupervisor(s);
  if (has(q, "roster", "next week", "supervis", "saturday", "weekend", "who should cover", "clash", "leave")) return roster(s);
  if (has(q, "blocked", "unfinished", "holding", "stuck", "why", "held up")) return blockedJobs(s);
  if (has(q, "who is responsible", "responsible", "owner", "commitment", "actions", "outstanding")) return commitments(s);
  if (has(q, "stale", "no update", "not updated")) return stale(s);
  if (has(q, "attention", "today", "briefing", "what needs", "decision", "priorit", "what changed")) return attention(s);
  if (idJob) return jobStatus(s, idJob);
  if (has(q, "jobs", "active")) return jobsSummary(s);

  return {
    tool: "Operations Assistant",
    effect: "read",
    text:
      "I don't hold anything that answers that. I can read jobs and contracts, job costs from LiveCosts, small works tickets, purchasing, tenders, the roster from Blip, quality checks and management actions. Try one of the questions below.",
    actions: [
      { label: "What needs my attention today?", primary: true, ask: "What needs my attention today?" },
      { label: "Which jobs are losing us money?", ask: "Which jobs are losing us money?" },
      { label: "Who won the Carlow tender?", ask: "Who won the Carlow tender?" },
    ],
  };
}

/* ── Commercial Analyst ─────────────────────────────────────────────── */

function importNote(s: OpsState) {
  const age = daysBetween(s.lastImport.slice(0, 10), s.today);
  return age > 7 ? ` LiveCosts was last imported ${fmtStamp(s.lastImport)}, so actual costs may be ${age} days behind.` : ` Costs as of the LiveCosts import ${relAge(s.lastImport)}.`;
}

function losing(s: OpsState): OpsAnswer {
  const jobs = overBudget(s).sort((a, b) => fin(s, a).variance - fin(s, b).variance);
  const loss = jobs.filter((j) => fin(s, j).gp < 0);
  const worst = jobs[0];
  const p = portfolio(s);
  if (!jobs.length) return { tool: "Commercial Analyst", effect: "read", text: `No active job is forecast over budget. Portfolio margin is ${pct(p.margin)}.${importNote(s)}` };
  const wf = fin(s, worst);
  return {
    tool: "Commercial Analyst",
    effect: "read",
    text:
      `${s1(jobs.length, "job is", "jobs are")} forecast over budget${loss.length ? `, and ${loss.map((j) => j.id).join(", ")} ${loss.length === 1 ? "is" : "are"} forecast to lose money outright` : ""}. ` +
      `The biggest overrun is ${worst.id} ${worst.title}: forecast final cost ${eur(wf.ffc)} against a budget of ${eur(wf.budget)}, so ${eur(-wf.variance)} over and the margin is down to ${pct(wf.margin)}. ` +
      `Together these jobs are ${eur(jobs.reduce((a, j) => a - fin(s, j).variance, 0))} over budget.${importNote(s)}`,
    cols: ["Job", "Owner", "Forecast cost", "Over", "Margin"],
    rows: jobs.map((j) => {
      const f = fin(s, j);
      return [`${j.id} ${j.title}`, nameOf(s, j.cm), eur(f.ffc), eur(-f.variance), pct(f.margin)];
    }),
    refs: jobs.map((j) => jobRef(j.id)),
    actions: [
      { label: `Why is ${worst.id} over?`, primary: true, ask: `Why is ${worst.id} over budget?` },
      { label: "Open in Job Costing", open: { page: "Costing", filter: "over" } },
      { label: "How did costs move this week?", ask: "How did costs move this week?" },
    ],
  };
}

function causes(s: OpsState, j: Job) {
  const f = fin(s, j);
  const kinds = KINDS.map((k) => ({ k, over: f.forecast[k] - f.budgetSplit[k] })).sort((a, b) => b.over - a.over);
  const tx = s.txns.filter((t) => t.jobId === j.id);
  const flagged = tx.filter((t) => /overtime|re-?work|surcharge|re-?source|weekend|premium|price increase/i.test(t.desc));
  return { f, kinds, flagged };
}

function jobCost(s: OpsState, id: string): OpsAnswer {
  const j = s.jobs.find((x) => x.id === id);
  if (!j) return { tool: "Commercial Analyst", effect: "read", text: `There is no job ${id} in the register.` };
  const { f, kinds, flagged } = causes(s, j);
  const overKinds = kinds.filter((k) => k.over > 0);
  const flagSum = (re: RegExp) => flagged.filter((t) => re.test(t.desc)).reduce((a, t) => a + t.amount, 0);
  const labourFlag = flagSum(/overtime|re-?work|weekend|premium/i);
  const matFlag = flagSum(/surcharge|re-?source|price increase/i);
  const pending = j.variations.filter((v) => v.status === "Pending");
  const text =
    `${j.id} ${j.title}: contract ${eur(f.contract)}, budget ${eur(f.budget)}, forecast final cost ${eur(f.ffc)}. That leaves forecast gross profit of ${eur(f.gp)}, a ${pct(f.margin)} margin, and a budget ${f.variance < 0 ? "overrun" : "saving"} of ${eur(Math.abs(f.variance))}. ` +
    (overKinds.length
      ? `The overrun sits in ${overKinds.map((k) => `${KIND_LABEL[k.k].toLowerCase()} (${eur(k.over)} over)`).join(" and ")}. `
      : "") +
    (labourFlag ? `LiveCosts and Blip show ${eur(labourFlag)} of overtime and re-work labour. ` : "") +
    (matFlag ? `Materials include ${eur(matFlag)} of supplier surcharges and re-sourced items. ` : "") +
    (f.weekMove ? `The forecast moved ${signedEur(f.weekMove)} since last Monday's report. ` : "") +
    (pending.length ? `${pending.map((v) => `${v.id} (${eur(v.value)}, ${v.title.toLowerCase()})`).join(", ")} ${pending.length === 1 ? "is" : "are"} still pending and not counted. ` : "") +
    (j.recovery ? `A recovery plan is already requested: ${j.recovery}.` : `${nameOf(s, j.cm)} is the contracts manager.`);
  return {
    tool: "Commercial Analyst",
    effect: "read",
    text,
    cols: ["Cost type", "Budget", "Forecast", "Over"],
    rows: KINDS.map((k) => [KIND_LABEL[k], eur(f.budgetSplit[k]), eur(f.forecast[k]), eur(f.forecast[k] - f.budgetSplit[k])]),
    refs: KINDS.map(() => jobRef(j.id)),
    actions: [
      ...(j.recovery ? [] : [{ label: `Request a recovery plan for ${j.id}`, primary: true, ask: `Request a recovery plan for ${j.id}` }]),
      { label: "Open the transactions", primary: !!j.recovery, open: { page: "Costing", id: j.id } },
      { label: "Open the job", open: { page: "Jobs", id: j.id } },
    ],
  };
}

function recovery(s: OpsState, id: string): OpsAnswer {
  const j = s.jobs.find((x) => x.id === id);
  if (!j) return { tool: "Commercial Analyst", effect: "read", text: `There is no job ${id} in the register.` };
  const f = fin(s, j);
  if (j.recovery) return { tool: "Commercial Analyst", effect: "read", text: `A recovery plan is already requested for ${j.id}: ${j.recovery}.`, actions: [{ label: "Open meeting mode", primary: true, open: { page: "Reports", tab: "meeting", id: "contracts" } }] };
  const due = nextThursday(s.today);
  const note = `Recover ${eur(-f.variance)} on ${j.id}: labour productivity, re-work and material re-pricing, with pending variations pursued`;
  return {
    tool: "Commercial Analyst",
    effect: "write",
    text: `I'll ask ${nameOf(s, j.cm)} for a recovery plan on ${j.id}, due ${fmtDate(due)}, and add it to Thursday's contracts meeting as an action. Nothing is sent outside Pulse.`,
    actions: [
      {
        label: "Confirm",
        primary: true,
        confirm: {
          summary: `Recovery plan for ${j.id} from ${nameOf(s, j.cm)}, due ${fmtDate(due)}, added to the contracts meeting.`,
          run: () => {
            const aid = ops.requestRecovery(j.id, j.cm, due, note);
            return `Done. ${aid} is on Thursday's contracts meeting, owned by ${nameOf(s, j.cm)}.`;
          },
        },
      },
      { label: "Not now", ask: "What needs my attention today?" },
    ],
  };
}

function weekMoves(s: OpsState): OpsAnswer {
  const moved = activeJobs(s)
    .map((j) => ({ j, m: fin(s, j).weekMove }))
    .filter((x) => x.m !== 0)
    .sort((a, b) => Math.abs(b.m) - Math.abs(a.m))
    .slice(0, 8);
  const p = portfolio(s);
  return {
    tool: "Commercial Analyst",
    effect: "read",
    text: `Since last Monday's report (week ${isoWeek(addDays(s.today, -7))}) the portfolio forecast final cost moved ${signedEur(p.move)}. ${moved.length ? `The largest movement is ${moved[0].j.id} at ${signedEur(moved[0].m)}.` : "No job moved."}${importNote(s)}`,
    cols: ["Job", "Owner", "Moved", "Margin"],
    rows: moved.map(({ j, m }) => [`${j.id} ${j.title}`, nameOf(s, j.cm), signedEur(m), pct(fin(s, j).margin)]),
    refs: moved.map(({ j }) => jobRef(j.id)),
    actions: [
      { label: "Generate the weekly report", primary: true, open: { page: "Reports", id: "costing" } },
      { label: "Which jobs are losing us money?", ask: "Which jobs are losing us money?" },
    ],
  };
}

/* ── Maintenance Coordinator ────────────────────────────────────────── */

function smallWorks(s: OpsState): OpsAnswer {
  const open = openTickets(s);
  const noOrder = open.filter((t) => t.parts.some((p) => !p.reqId));
  const waiting = open.filter((t) => t.status === "Awaiting parts" && !noOrder.includes(t));
  const book = open.filter((t) => t.status === "Ready to book");
  const verify = open.filter((t) => t.status === "Awaiting verification");
  const repeat = open.filter(isRepeat);
  const silent = open.filter((t) => daysBetween(t.lastUpdate, s.today) > s.staleDays);
  const reasons: [string, Ticket[]][] = [
    ["Part identified, nothing ordered", noOrder],
    ["Waiting on a part on order", waiting],
    ["Part here, visit not booked", book],
    ["Repaired, waiting on a supervisor", verify],
  ];
  const rows = open
    .filter((t) => t.status !== "New")
    .sort((a, b) => b.visits.length - a.visits.length)
    .slice(0, 8)
    .map((t) => [`${t.id} ${t.customer}`, nameOf(s, t.electrician), String(t.visits.length), t.status, t.unresolved]);
  const refs = open
    .filter((t) => t.status !== "New")
    .sort((a, b) => b.visits.length - a.visits.length)
    .slice(0, 8)
    .map((t) => ({ kind: "ticket", id: t.id }));
  const worst = noOrder.find((t) => t.id === "SW-1042") || noOrder[0] || repeat[0];
  return {
    tool: "Maintenance Coordinator",
    effect: "read",
    text:
      `${s1(open.length, "small works ticket is", "small works tickets are")} open. ` +
      reasons.filter(([, l]) => l.length).map(([r, l]) => `${r}: ${l.map((t) => t.id).join(", ")}.`).join(" ") +
      ` ${s1(repeat.length, "ticket has", "tickets have")} had two or more visits without a fix.` +
      (silent.length ? ` ${silent.map((t) => t.id).join(", ")} ${silent.length === 1 ? "has" : "have"} had no update for over ${s.staleDays} days, so treat ${silent.length === 1 ? "its" : "their"} status as stale.` : ""),
    cols: ["Ticket", "Electrician", "Visits", "Status", "Why it is open"],
    rows,
    refs,
    actions: [
      ...(worst ? [{ label: `What should I ask about ${worst.id}?`, primary: true, ask: `What should I ask about ${worst.id}?` }] : []),
      { label: "Open Small Works", open: { page: "SmallWorks", filter: "repeat" } },
    ],
  };
}

function ticketAsk(s: OpsState, id: string): OpsAnswer {
  const t = s.tickets.find((x) => x.id === id);
  if (!t) return { tool: "Maintenance Coordinator", effect: "read", text: `There is no ticket ${id}.` };
  const qs = ticketQuestions(s, t);
  const missing = t.parts.findIndex((p) => !p.reqId);
  const last = t.visits[t.visits.length - 1];
  return {
    tool: "Maintenance Coordinator",
    effect: "read",
    text:
      `${t.id}, ${t.customer}: ${t.fault}. Status ${t.status.toLowerCase()}, ${s1(t.visits.length, "visit")} so far` +
      (last ? `, the last on ${fmtDate(last.date)} by ${nameOf(s, last.who)}: ${last.outcome}` : "") +
      `. ${t.unresolved ? "Still open because " + t.unresolved.charAt(0).toLowerCase() + t.unresolved.slice(1) + (t.unresolved.endsWith(".") ? "" : ".") : ""} Questions to ask: ${qs.join(" ")}`,
    cols: ["Visit", "Electrician", "Hours", "Outcome"],
    rows: t.visits.map((v) => [fmtDate(v.date), nameOf(s, v.who), String(v.hours), v.outcome]),
    refs: t.visits.map(() => ({ kind: "ticket", id: t.id })),
    actions: [
      ...(missing >= 0 ? [{ label: `Raise the ${t.parts[missing].item.toLowerCase()} request`, primary: true, ask: `Raise the parts order for ${t.id}` }] : []),
      { label: `Open ${t.id}`, primary: missing < 0, open: { page: "SmallWorks", id: t.id } },
    ],
  };
}

function raiseParts(s: OpsState, id: string): OpsAnswer {
  const t = s.tickets.find((x) => x.id === id);
  if (!t) return { tool: "Maintenance Coordinator", effect: "read", text: `There is no ticket ${id}.` };
  const i = t.parts.findIndex((p) => !p.reqId);
  if (i < 0) {
    const r = t.parts.map((p) => s.materials.find((m) => m.id === p.reqId)).find(Boolean);
    return { tool: "Maintenance Coordinator", effect: "read", text: r ? `${t.id} already has ${r.id} at "${r.stage}"${r.po ? `, ${r.po}` : ""}.` : `${t.id} has no parts listed.`, actions: [{ label: "Open Purchasing", primary: true, open: { page: "Purchasing", id: r?.id } }] };
  }
  const p = t.parts[i];
  return {
    tool: "Maintenance Coordinator",
    effect: "write",
    text: `I'll raise a purchase request for ${p.qty} × ${p.item} (${p.spec}) from ${p.supplier}, about ${eur(p.estCost * p.qty)}, linked to ${t.id}. Purchasing approves the order; nothing is sent to the supplier from here.`,
    actions: [
      {
        label: "Confirm",
        primary: true,
        confirm: {
          summary: `Purchase request for ${p.item}, ${eur(p.estCost * p.qty)}, linked to ${t.id}.`,
          run: () => {
            const rid = ops.createPartsRequest(t.id, i);
            return `Done. ${rid || "The request"} is with purchasing at "Requested". ${t.id} now shows it under parts.`;
          },
        },
      },
      { label: "Not now", ask: "What is stopping our small works from being completed?" },
    ],
  };
}

/* ── tenders ─────────────────────────────────────────────────────────── */

function pickTender(s: OpsState, q: string, id?: string): Tender | undefined {
  if (id) return s.tenders.find((t) => t.id === id);
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !["tender", "won", "who", "the", "what", "about", "with", "which"].includes(w));
  const scored = s.tenders
    .map((t) => {
      const hay = `${t.project} ${t.contractor} ${t.region} ${t.sector}`.toLowerCase();
      let sc = words.filter((w) => hay.includes(w)).length * 2;
      if (t.conflict) sc += 1;
      if (t.sector === "Industrial") sc += has(q, "industrial") ? 2 : 0.5;
      if (["Submitted", "Awaiting Decision", "Won", "Lost"].includes(t.stage)) sc += 0.5;
      return { t, sc };
    })
    .filter((x) => x.sc >= 2)
    .sort((a, b) => b.sc - a.sc);
  return scored[0]?.t;
}

function tenders(s: OpsState, q: string, id?: string): OpsAnswer {
  const t = pickTender(s, q, id);
  if (!t) {
    const aw = awaitingOutcome(s);
    return {
      tool: "Operations Assistant",
      effect: "read",
      text: `${s1(aw.length, "tender is", "tenders are")} awaiting an outcome. ${aw.filter((x) => x.conflict).map((x) => `${x.id} has conflicting outcome notes.`).join(" ")}`,
      cols: ["Tender", "Main contractor", "Estimator", "Value", "Status"],
      rows: aw.map((x) => [`${x.id} ${x.project}`, x.contractor, nameOf(s, x.estimator), eur(x.value), x.conflict ? "Conflicting" : x.stage]),
      refs: aw.map((x) => ({ kind: "tender", id: x.id })),
      actions: [{ label: "Open the tender register", primary: true, open: { page: "Tenders", filter: "awaiting" } }],
    };
  }
  const others = s.tenders.filter((x) => x !== t && x.region === t.region && ["Submitted", "Awaiting Decision"].includes(x.stage));
  const also = others.length ? ` Also in ${t.region}: ${others.map((x) => `${x.id} ${x.project} (${x.stage.toLowerCase()})`).join("; ")}.` : "";
  const ev = t.evidence.map((e) => `${e.source}, ${fmtDate(e.date)}: ${e.note}`);
  if (t.winner && (t.stage === "Won" || t.stage === "Lost")) {
    const verified = t.lastVerified ? `verified ${fmtDate(t.lastVerified)}` : "not verified";
    const src = t.evidence[t.evidence.length - 1];
    return {
      tool: "Operations Assistant",
      effect: "read",
      text:
        `${t.id} ${t.project} (${t.contractor}): ${t.winner === "Moroney Electrical" ? "won by Moroney Electrical" : `lost to ${t.winner}`}${t.winningPrice ? ` at ${eur(t.winningPrice)}` : ""}, against our ${eur(t.value)}. Outcome ${verified}${src ? ` from ${src.source}` : ""} in the tender register.` +
        (t.stage === "Won" && !t.jobId ? " It has not been converted to a job yet." : "") +
        also,
      cols: ["Source", "Date", "Note"],
      rows: t.evidence.map((e) => [e.source, fmtDate(e.date), e.note]),
      refs: t.evidence.map(() => ({ kind: "tender", id: t.id })),
      actions: [{ label: `Open ${t.id}`, primary: true, open: { page: "Tenders", id: t.id } }],
    };
  }
  return {
    tool: "Operations Assistant",
    effect: "read",
    text:
      `${t.id} ${t.project} (${t.contractor}, ${eur(t.value)}, estimator ${nameOf(s, t.estimator)}) has no verified outcome. ` +
      (t.conflict ? `The records disagree: ${t.conflict} ` : `It is ${t.stage.toLowerCase()}. `) +
      `Last verified ${t.lastVerified ? fmtDate(t.lastVerified) + ", " + daysBetween(t.lastVerified, s.today) + " days ago" : "never"}, so I won't name a winner. ` +
      (t.followUp ? `${nameOf(s, t.followUp.owner)} has the follow-up, due ${fmtDate(t.followUp.due)}${t.followUp.due < s.today ? " and overdue" : ""}.` : "") +
      also,
    cols: ["Source", "Date", "Note"],
    rows: ev.length ? t.evidence.map((e) => [e.source, fmtDate(e.date), e.note]) : [["None", "", "No correspondence on file"]],
    refs: (ev.length ? t.evidence : [null]).map(() => ({ kind: "tender", id: t.id })),
    actions: [
      { label: "Open it and verify the outcome", primary: true, open: { page: "Tenders", id: t.id } },
      { label: "Which tenders are awaiting an outcome?", ask: "Which tenders are awaiting an outcome?" },
    ],
  };
}

/* ── Operations Assistant ───────────────────────────────────────────── */

function attention(s: OpsState): OpsAnswer {
  const xs = exceptions(s).slice(0, 7);
  const esc = exceptions(s).filter((x) => x.escalation === "Escalated").length;
  const overdue = s.actions.filter((a) => a.status === "Open" && a.due < s.today);
  return {
    tool: "Operations Assistant",
    effect: "read",
    text: `${s1(exceptions(s).length, "thing needs", "things need")} someone to step in, ${esc} escalated. Start with ${xs[0]?.title}: ${xs[0]?.problem} ${overdue.length ? `${s1(overdue.length, "management action is", "management actions are")} overdue.` : ""}`,
    cols: ["Problem", "Owner", "Next action", "Status"],
    rows: xs.map((x) => [x.title, nameOf(s, x.owner), x.next, x.escalation]),
    refs: xs.map((x) => x.ref),
    actions: [
      { label: "Open the intervention queue", primary: true, open: { page: "Mgmt" } },
      { label: "Prepare my Thursday management meeting", ask: "Prepare my Thursday management meeting" },
    ],
  };
}

function thursday(s: OpsState): OpsAnswer {
  const day = nextThursday(addDays(s.today, -1));
  const esc = exceptions(s).filter((x) => x.escalation === "Escalated" && ["Commercial", "Operations", "Workforce", "Quality"].includes(x.area));
  const acts = s.actions.filter((a) => a.status === "Open" && (!a.meeting || a.meeting === "contracts"));
  const carried = acts.filter((a) => a.carried > 0);
  const rows: string[][] = [
    ...esc.map((x) => ["Decide", x.title, nameOf(s, x.owner), x.next]),
    ...acts.map((a) => [a.carried ? `Carried ${a.carried}×` : a.due < s.today ? "Overdue" : "Action", a.title, nameOf(s, a.owner), "Due " + fmtDate(a.due)]),
  ];
  const refs: (Ref | null)[] = [...esc.map((x) => x.ref as Ref), ...acts.map((a) => (a.ref ? (a.ref as Ref) : null))];
  return {
    tool: "Operations Assistant",
    effect: "read",
    text: `Agenda for Thursday ${fmtDate(day)}, contracts managers: ${s1(esc.length, "decision")} on escalated problems, then ${s1(acts.length, "open action")}, ${carried.length} carried from earlier meetings. Commercial position: ${overBudget(s).length} jobs over budget, portfolio margin ${pct(portfolio(s).margin)}.`,
    cols: ["Item", "What", "Owner", "Next"],
    rows,
    refs,
    actions: [
      { label: "Open meeting mode", primary: true, open: { page: "Reports", tab: "meeting", id: "contracts" } },
      { label: "Generate the meeting pack", open: { page: "Reports", id: "contracts" } },
    ],
  };
}

function blockedJobs(s: OpsState): OpsAnswer {
  const b = blocked(s).sort((a, b2) => (a.block!.reviewDate < b2.block!.reviewDate ? -1 : 1));
  const notStarted = activeJobs(s).filter((j) => ["Awarded", "Planning"].includes(j.stage));
  const st = activeJobs(s).filter((j) => isStale(s, j));
  return {
    tool: "Operations Assistant",
    effect: "read",
    text: `${s1(b.length, "job is", "jobs are")} blocked. Each has a named owner and a next action; ${b.filter((j) => j.block!.reviewDate < s.today).length} ${b.filter((j) => j.block!.reviewDate < s.today).length === 1 ? "is" : "are"} past its review date. ${st.length ? `${s1(st.length, "job has", "jobs have")} no update in over ${s.staleDays} days, so their position may be out of date.` : ""} ${notStarted.length} more are awarded or in planning.`,
    cols: ["Job", "Owner", "Why", "Review"],
    rows: b.map((j) => [`${j.id} ${j.title}`, nameOf(s, j.block!.owner), j.block!.reason, fmtDate(j.block!.reviewDate)]),
    refs: b.map((j) => jobRef(j.id)),
    actions: [
      { label: "Open blocked jobs", primary: true, open: { page: "Jobs", filter: "blocked" } },
      { label: "Which jobs have gone stale?", ask: "Which jobs have no update?" },
    ],
  };
}

function stale(s: OpsState): OpsAnswer {
  const st = activeJobs(s).filter((j) => isStale(s, j)).sort((a, b) => daysSinceUpdate(s, b) - daysSinceUpdate(s, a));
  return {
    tool: "Operations Assistant",
    effect: "read",
    text: `${s1(st.length, "active job has", "active jobs have")} no update in over ${s.staleDays} days. I can't tell you where they stand beyond the last update shown.`,
    cols: ["Job", "Owner", "Last update", "Days"],
    rows: st.map((j) => [`${j.id} ${j.title}`, nameOf(s, j.cm), fmtDate(j.lastUpdate), String(daysSinceUpdate(s, j))]),
    refs: st.map((j) => jobRef(j.id)),
    actions: [{ label: "Open stale jobs", primary: true, open: { page: "Jobs", filter: "stale" } }],
  };
}

function commitments(s: OpsState): OpsAnswer {
  const acts = s.actions.filter((a) => a.status === "Open").sort((a, b) => a.due.localeCompare(b.due));
  return {
    tool: "Operations Assistant",
    effect: "read",
    text: `${s1(acts.length, "management action is", "management actions are")} open, ${acts.filter((a) => a.due < s.today).length} overdue. Every one has a named owner.`,
    cols: ["Action", "Owner", "Due", "Status"],
    rows: acts.map((a) => [a.title, nameOf(s, a.owner), fmtDate(a.due), a.due < s.today ? "Overdue" : a.carried ? `Carried ${a.carried}×` : "Open"]),
    refs: acts.map((a) => (a.ref ? (a.ref as Ref) : null)),
    actions: [{ label: "Open meeting mode", primary: true, open: { page: "Reports", tab: "meeting" } }],
  };
}

function materials(s: OpsState): OpsAnswer {
  const m = missingOrders(s);
  const d = delayedDeliveries(s);
  return {
    tool: "Operations Assistant",
    effect: "read",
    text:
      `${s1(m.length, "material order is", "material orders are")} missing: needed but not on order. ` +
      `${m.filter((x) => !x.reqId).length ? `${m.filter((x) => !x.reqId).map((x) => `${x.label} for ${x.ref.id}`).join(", ")} has no purchase request at all. ` : ""}` +
      `Separately, ${s1(d.length, "delivery is", "deliveries are")} late: ordered, but past the expected date (${d.map((r) => r.id).join(", ") || "none"}).`,
    cols: ["Part", "For", "Owner", "Since"],
    rows: m.map((x) => [x.label, x.ref.id, nameOf(s, x.owner), fmtDate(x.since)]),
    refs: m.map((x) => (x.reqId ? { kind: "material", id: x.reqId } : (x.ref as Ref))),
    actions: [
      { label: "Open missing orders", primary: true, open: { page: "Purchasing", filter: "missing" } },
      { label: "Show late deliveries", open: { page: "Purchasing", filter: "delayed" } },
    ],
  };
}

function workload(s: OpsState): OpsAnswer {
  const l = cmLoads(s).sort((a, b) => b.jobs - a.jobs);
  const r = l.filter((c) => c.review);
  const light = [...l].sort((a, b) => a.jobs - b.jobs)[0];
  return {
    tool: "Roster Assistant",
    effect: "read",
    text: `${s1(r.length, "contracts manager needs", "contracts managers need")} a workload review: ${r.map((c) => `${c.name} (${c.reasons.join(", ")})`).join("; ") || "none"}. ${light && r.length ? `${light.name} has the most room with ${light.jobs} jobs.` : ""}`,
    cols: ["Manager", "Jobs", "Stale", "Blocked", "Status"],
    rows: l.map((c) => [c.name, String(c.jobs), String(c.stale), String(c.blocked), c.review ? "Review" : "OK"]),
    refs: l.map((c) => ({ kind: "person", id: c.id })),
    actions: [
      { label: "Open contracts manager capacity", primary: true, open: { page: "Roster", tab: "capacity" } },
      { label: "Is the weekend supervised?", ask: "Is Saturday's work supervised?" },
    ],
  };
}

function bestSupervisor(s: OpsState, date: string, jobId: string) {
  const j = s.jobs.find((x) => x.id === jobId);
  const sups = s.people.filter((p) => p.kind === "supervisor");
  const busy = new Set(s.shifts.filter((x) => x.date === date && x.kind !== "office").map((x) => x.person));
  return sups.filter((p) => !busy.has(p.id)).sort((a, b) => (a.base === j?.region ? -1 : 0) - (b.base === j?.region ? -1 : 0))[0];
}

function roster(s: OpsState): OpsAnswer {
  const gaps = supervisionGaps(s);
  const cl = clashes(s);
  const un = uncovered(s);
  const onLeave = s.shifts.filter((x) => x.kind === "leave");
  const leavers = [...new Set(onLeave.map((x) => x.person))];
  const g = gaps[0];
  const sup = g ? bestSupervisor(s, g.date, g.jobId) : undefined;
  const rows: string[][] = [
    ...gaps.map((x) => ["No supervisor", `${x.jobId}, ${fmtDate(x.date)}${x.weekend ? " (weekend)" : ""}`, x.people.map((p) => firstName(s, p)).join(", ")]),
    ...cl.map((c) => ["Clash", `${nameOf(s, c.person)}, ${fmtDate(c.date)}`, c.text]),
    ...un.map((n) => ["Not covered", `${n.label}, ${fmtDate(n.date)}`, `${n.people} needed${n.skill ? ", " + n.skill : ""}`]),
  ];
  return {
    tool: "Roster Assistant",
    effect: "read",
    text:
      `This roster has ${s1(gaps.length, "site day", "site days")} without supervision, ${s1(cl.length, "clash", "clashes")} and ${s1(un.length, "piece", "pieces")} of uncovered work. ` +
      (g ? `${g.jobId} on ${fmtDate(g.date)} has ${g.people.map((p) => firstName(s, p)).join(", ")} and no supervisor. ${sup ? `${sup.name} (${sup.base}) is free that day.` : "No supervisor is free that day."} ` : "") +
      `${leavers.length} people have leave booked: ${leavers.map((p) => firstName(s, p)).join(", ")}. ${s.rosterPublished ? `Next week's roster was published ${fmtDate(s.rosterPublished.slice(0, 10))}.` : "Next week's roster has not been generated yet."}`,
    cols: ["Issue", "Where", "Detail"],
    rows,
    refs: [...gaps.map((x) => jobRef(x.jobId)), ...cl.map((c) => ({ kind: "person", id: c.person })), ...un.map((n) => (n.jobId ? jobRef(n.jobId) : n.ticketId ? { kind: "ticket", id: n.ticketId } : null))],
    actions: [
      ...(g && sup ? [{ label: `Allocate ${firstName(s, sup.id)} to ${g.jobId}`, primary: true, ask: "Allocate a supervisor for Saturday" }] : []),
      { label: "Open the roster", primary: !(g && sup), open: { page: "Roster", tab: "board", filter: gaps.length ? "supervision" : undefined } },
      { label: "Generate next week's roster", open: { page: "Roster", tab: "board" } },
    ],
  };
}

function allocateSupervisor(s: OpsState): OpsAnswer {
  const g = supervisionGaps(s)[0];
  if (!g) return { tool: "Roster Assistant", effect: "read", text: "Every site day that needs a supervisor has one.", actions: [{ label: "Open the roster", primary: true, open: { page: "Roster" } }] };
  const sup = bestSupervisor(s, g.date, g.jobId);
  if (!sup) return { tool: "Roster Assistant", effect: "read", text: `No supervisor is free on ${fmtDate(g.date)}. Move one from another site in the roster.`, actions: [{ label: "Open the roster", primary: true, open: { page: "Roster", filter: "supervision" } }] };
  return {
    tool: "Roster Assistant",
    effect: "write",
    text: `I'll roster ${sup.name} as supervisor on ${g.jobId} for ${fmtDate(g.date)}, alongside ${g.people.map((p) => firstName(s, p)).join(", ")}. ${sup.name} has nothing else that day. The roster changes in Pulse only; nobody is messaged.`,
    actions: [
      {
        label: "Confirm",
        primary: true,
        confirm: {
          summary: `${sup.name} supervises ${g.jobId} on ${fmtDate(g.date)}.`,
          run: () => {
            ops.assignSupervisor(g.jobId, g.date, sup.id);
            return `Done. ${g.jobId} on ${fmtDate(g.date)} is supervised by ${sup.name}. The Quality and Roster pages no longer flag it.`;
          },
        },
      },
      { label: "Not now", ask: "Show me the roster issues" },
    ],
  };
}

function jobsSummary(s: OpsState): OpsAnswer {
  const a = activeJobs(s);
  const by = new Map<string, number>();
  for (const j of a) by.set(j.stage, (by.get(j.stage) || 0) + 1);
  return {
    tool: "Operations Assistant",
    effect: "read",
    text: `${a.length} jobs are active, worth ${eur(portfolio(s).contract)}. ${blocked(s).length} blocked, ${overBudget(s).length} forecast over budget, ${a.filter((j) => isStale(s, j)).length} without a recent update.`,
    cols: ["Stage", "Jobs"],
    rows: [...by.entries()].map(([k, n]) => [k, String(n)]),
    actions: [{ label: "Open Jobs & Contracts", primary: true, open: { page: "Jobs" } }],
  };
}

function jobStatus(s: OpsState, id: string): OpsAnswer {
  const j = s.jobs.find((x) => x.id === id);
  if (!j) return { tool: "Operations Assistant", effect: "read", text: `There is no job ${id} in the register.` };
  const days = daysSinceUpdate(s, j);
  const last = j.notes[j.notes.length - 1];
  return {
    tool: "Operations Assistant",
    effect: "read",
    text:
      `${j.id} ${j.title} for ${j.client}, ${j.site}. ${j.stage}, ${j.progress}% complete, contracts manager ${nameOf(s, j.cm)}${j.supervisor ? `, supervisor ${nameOf(s, j.supervisor)}` : ""}. ` +
      (j.block ? `Blocked: ${j.block.reason} Owner ${nameOf(s, j.block.owner)}, next action: ${j.block.nextAction}, review ${fmtDate(j.block.reviewDate)}. ` : "") +
      `Last update ${fmtDate(j.lastUpdate)}${days > s.staleDays ? `, ${days} days ago, which is stale` : ""}${last ? `: ${last.text}` : "."}` +
      (person(s, j.cm) ? "" : ""),
    actions: [
      { label: `Open ${j.id}`, primary: true, open: { page: "Jobs", id: j.id } },
      ...(s.persona === "field" ? [] : [{ label: `Why is ${j.id} where it is on cost?`, ask: `Explain the cost position of ${j.id}` }]),
    ],
  };
}

/** The roster helper also needs the field staff list for "who is free" questions in future; kept here so the import stays used. */
export const fieldCount = (s: OpsState) => fieldStaff(s).length;
