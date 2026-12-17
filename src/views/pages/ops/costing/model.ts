/* Reading the cost postings for Job Costing: which postings are out of the ordinary, what caused a
   variance in plain English, and the week-by-week postings. Every money figure comes from fin(). */

import { KINDS, KIND_LABEL, fin } from "../../../../ops/calc";
import { addDays, eur, isoWeek, pct, signedEur, weekday } from "../../../../ops/time";
import type { CostKind, CostTxn, Job, OpsState } from "../../../../ops/types";

/** Routine postings: weekly Blip labour, supplier invoices and subcontract valuations. Anything else is worth a look. */
const ROUTINE = [/^Week \d+ labour/i, /^Supplier invoice/i, /^Valuation \d/i];
export const isUnusual = (t: CostTxn) => !ROUTINE.some((r) => r.test(t.desc));

export function causeOf(t: CostTxn): string {
  const d = t.desc.toLowerCase();
  if (d.includes("overtime")) return "Overtime premium";
  if (/re-work|rework|re-fix|re-order/.test(d)) return "Re-work";
  if (d.includes("surcharge")) return "Price surcharge";
  if (d.includes("re-sourced") || d.includes("higher price")) return "Re-sourced at a higher price";
  if (d.includes("not yet a variation")) return "Client changes not yet varied";
  return "Other non-routine posting";
}

export interface CauseGroup {
  label: string;
  kind: CostKind;
  amount: number;
  count: number;
}

export function unusualGroups(s: OpsState, jobId: string): CauseGroup[] {
  const m = new Map<string, CauseGroup>();
  for (const t of s.txns) {
    if (t.jobId !== jobId || !isUnusual(t)) continue;
    const label = causeOf(t);
    const k = t.kind + "|" + label;
    const g = m.get(k) || { label, kind: t.kind, amount: 0, count: 0 };
    g.amount += t.amount;
    g.count++;
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.amount - a.amount);
}

/** The variance explained in plain sentences, largest first. */
export function explain(s: OpsState, j: Job): { tone: "bad" | "ok" | "neutral"; text: string }[] {
  const f = fin(s, j);
  const groups = unusualGroups(s, j.id);
  const out: { tone: "bad" | "ok" | "neutral"; text: string }[] = [];
  const byKind = KINDS.map((k) => ({ k, over: f.forecast[k] - f.budgetSplit[k] })).sort((a, b) => b.over - a.over);
  if (f.variance < 0) out.push({ tone: "bad", text: `Forecast final cost is ${eur(f.ffc)} against a revised budget of ${eur(f.budget)}: ${eur(-f.variance)} over. Margin is ${pct(f.margin)} against ${pct(f.budgetMargin)} budgeted.` });
  else out.push({ tone: "ok", text: `Forecast final cost is ${eur(f.ffc)}, ${eur(f.variance)} inside the revised budget of ${eur(f.budget)}. Margin is ${pct(f.margin)} against ${pct(f.budgetMargin)} budgeted.` });
  for (const { k, over } of byKind) {
    if (Math.abs(over) < 500) continue;
    const g = groups.filter((x) => x.kind === k);
    const label = KIND_LABEL[k];
    if (over > 0) {
      let t = `${label} cost is forecast ${eur(over)} over its ${eur(f.budgetSplit[k])} budget (forecast ${eur(f.forecast[k])}).`;
      if (g.length) t += ` Non-routine postings behind it: ${g.map((x) => `${x.label.toLowerCase()} ${eur(x.amount)}${x.count > 1 ? ` over ${x.count} postings` : ""}`).join(", ")}.`;
      if (k === "materials" && f.committed.materials > 0) t += ` ${eur(f.committed.materials)} more is on order and not yet invoiced.`;
      out.push({ tone: "bad", text: t });
    } else {
      out.push({ tone: "ok", text: `${label} cost is forecast ${eur(-over)} under budget${f.variance < 0 ? ", which offsets part of the overrun" : ""}.` });
    }
  }
  if (Math.abs(f.weekMove) >= 1) out.push({ tone: f.weekMove > 0 ? "bad" : "ok", text: `The forecast has moved ${signedEur(f.weekMove)} since Monday's report (${eur(f.lastWeekFfc)}).` });
  for (const v of j.variations.filter((x) => x.status === "Pending")) out.push({ tone: "neutral", text: `Variation ${v.id}, ${v.title.toLowerCase()}, is pending at ${eur(v.value)}. Approving it adds that to the contract value.` });
  return out;
}

/** Postings per week (last n ISO weeks, oldest first), split by cost type. */
export function weeklyPostings(s: OpsState, jobId: string, n = 6) {
  const weeks = Array.from({ length: n }, (_, i) => {
    const date = addDays(s.today, -7 * (n - 1 - i));
    return { week: isoWeek(date), monday: addDays(date, -weekday(date)) };
  });
  return weeks.map((w) => {
    const row: Record<CostKind, number> = { labour: 0, materials: 0, subcontract: 0 };
    for (const t of s.txns) if (t.jobId === jobId && t.date >= w.monday && t.date <= addDays(w.monday, 6)) row[t.kind] += t.amount;
    return { ...w, ...row, total: row.labour + row.materials + row.subcontract };
  });
}

export const nextThursday = (today: string) => {
  const wd = weekday(today);
  return addDays(today, (3 - wd + 7) % 7 || 7);
};
