/* Estimating and tenders: the small pieces of logic the register, pipeline and meeting view share.
   Flags come from calc.tenderFlags so every screen (Home, Management, Reports) agrees. */

import { OPEN_TENDER, nameOf, tenderFlags } from "../../../../ops/calc";
import { addDays, daysBetween, eur, fmtDate, weekday } from "../../../../ops/time";
import type { Tone } from "../../../../components/ui";
import type { Evidence2, OpsState, Tender, TenderStage } from "../../../../ops/types";

export const PIPE: TenderStage[] = ["Enquiry", "Reviewing", "Pricing", "Submitted", "Awaiting Decision"];
export const DECIDED: TenderStage[] = ["Won", "Lost", "Withdrawn"];
export const isDecided = (t: Tender) => DECIDED.includes(t.stage);
export const isPreSubmit = (t: Tender) => t.stage === "Enquiry" || t.stage === "Reviewing" || t.stage === "Pricing";

export const OUTCOME_TONE: Record<TenderStage, Tone> = {
  Enquiry: "neutral",
  Reviewing: "info",
  Pricing: "accent",
  Submitted: "info",
  "Awaiting Decision": "warn",
  Won: "ok",
  Lost: "bad",
  Withdrawn: "neutral",
};

const FLAG_TONE: Record<string, Tone> = {
  "Conflicting information": "bad",
  "Outcome overdue": "bad",
  "Follow-up overdue": "bad",
  "Won, no job created": "warn",
  "Not verified in 3 weeks": "warn",
  "No successful contractor": "warn",
  "Deadline this week": "warn",
};
export const flagTone = (f: string): Tone => FLAG_TONE[f] || "neutral";
const FLAG_RANK = ["Conflicting information", "Outcome overdue", "Follow-up overdue", "Won, no job created", "No successful contractor", "Deadline this week", "Not verified in 3 weeks"];
export const flagRank = (flags: string[]) => (flags.length ? Math.min(...flags.map((f) => (FLAG_RANK.includes(f) ? FLAG_RANK.indexOf(f) : 9))) : 99);

/** Days to the deadline before submission; days since submission after it. */
export function timing(s: OpsState, t: Tender): { text: string; tone?: "bad" | "warn" } {
  if (isPreSubmit(t)) {
    const d = daysBetween(s.today, t.deadline);
    if (d < 0) return { text: `Deadline passed ${-d} day${d === -1 ? "" : "s"} ago`, tone: "bad" };
    if (d === 0) return { text: "Due today", tone: "bad" };
    if (d === 1) return { text: "Due tomorrow", tone: "warn" };
    return { text: `Due in ${d} days, ${fmtDate(t.deadline)}`, tone: d <= 5 ? "warn" : undefined };
  }
  if (t.submitted) {
    const d = daysBetween(t.submitted, s.today);
    return { text: d === 0 ? "Submitted today" : `Submitted ${d} day${d === 1 ? "" : "s"} ago`, tone: t.stage === "Awaiting Decision" && d > 30 ? "bad" : undefined };
  }
  return { text: `Deadline ${fmtDate(t.deadline)}` };
}

/** Sort key for a pipeline column: soonest deadline first, or longest wait first once submitted. */
export const pipeSort = (t: Tender) => (isPreSubmit(t) ? t.deadline : t.submitted || t.deadline);

export type Section = "verify" | "follow" | "convert" | "mail" | null;

/** The one thing to do next with a tender, so each row can carry a single action. */
export function nextStep(s: OpsState, t: Tender): { label: string; section: Section } {
  const f = tenderFlags(s, t);
  if (f.includes("Conflicting information")) return { label: "Check correspondence", section: "mail" };
  if (f.includes("Won, no job created")) return { label: "Create job", section: "convert" };
  if (f.includes("Outcome overdue") || f.includes("No successful contractor")) return { label: "Verify outcome", section: "verify" };
  if (f.includes("Follow-up overdue")) return { label: "Follow up", section: "follow" };
  if (t.stage === "Awaiting Decision" || f.includes("Not verified in 3 weeks")) return { label: "Verify outcome", section: "verify" };
  return { label: "Open", section: null };
}

export const liveTenders = (s: OpsState) => s.tenders.filter((t) => PIPE.includes(t.stage));
export const decidedTenders = (s: OpsState) => s.tenders.filter(isDecided);
export const flagged = (s: OpsState) =>
  s.tenders
    .map((t) => ({ t, f: tenderFlags(s, t) }))
    .filter((x) => x.f.length)
    .sort((a, b) => flagRank(a.f) - flagRank(b.f) || b.t.value - a.t.value);

export const dueWithin = (s: OpsState, days: number) =>
  s.tenders.filter((t) => isPreSubmit(t) && t.deadline >= s.today && daysBetween(s.today, t.deadline) <= days).sort((a, b) => a.deadline.localeCompare(b.deadline));

export const overdueFollowUps = (s: OpsState) => s.tenders.filter((t) => t.followUp && t.followUp.due < s.today);

/** The Thursday estimating meeting: today if it is Thursday, otherwise the next one. */
export const nextThursday = (today: string) => addDays(today, (3 - weekday(today) + 7) % 7);

export const openTenderActions = (s: OpsState, id: string) => s.actions.filter((a) => a.status === "Open" && a.ref?.kind === "tender" && a.ref.id === id);

/* ── supporting correspondence ──────────────────────────────────────────
   The register's evidence entries are one line each. Here they are shown as the messages they came
   from; one that names a winner can fill in the verify form with a tap. */

export interface Letter {
  key: string;
  source: Evidence2["source"];
  date: string;
  from: string;
  to?: string;
  subject: string;
  body: string[];
  matched?: string;
  proposal?: { stage: "Won" | "Lost" | "Withdrawn"; winner: string; price?: number; note: string };
}

/** Pull a named winner and price out of an evidence note ("went to X at €N", "award to X at €N"). */
export function winnerIn(note: string): { winner: string; price?: number } | null {
  const m = note.match(/(?:went to|awarded to|award to|won by)\s+([A-Z][^.,"\u20ac]*?)(?:\s+at\s+\u20ac([\d,]+)|(?=[.,"]|$))/);
  if (!m) return null;
  return { winner: m[1].trim(), price: m[2] ? Number(m[2].replace(/,/g, "")) : undefined };
}

export function correspondence(s: OpsState, t: Tender): Letter[] {
  const est = nameOf(s, t.estimator);
  const settled = !t.conflict && isDecided(t);
  const out: Letter[] = t.evidence.map((e, i) => {
    const base = { key: `ev-${i}-${e.date}`, source: e.source, date: e.date, body: [e.note] };
    const named = winnerIn(e.note);
    const proposal =
      named && !settled && !e.note.startsWith("Verified by")
        ? {
            stage: (/moroney/i.test(named.winner) ? "Won" : "Lost") as "Won" | "Lost",
            winner: named.winner,
            price: named.price,
            note: `${e.source} ${fmtDate(e.date)}: ${named.winner}${named.price ? ` at ${eur(named.price)}` : ""}, confirmed from the correspondence.`,
          }
        : undefined;
    if (e.source === "Excel") return { ...base, from: "Tender log.xlsx, Excel", subject: `Estimating log entry for ${t.id}`, proposal };
    if (e.source === "Outlook") {
      const mail = e.note.match(/^Email from ([^:]+):\s*"([^"]+)"\s*(.*)$/);
      if (mail)
        return { ...base, from: mail[1], to: est, subject: `Re: ${t.project}`, body: [mail[2]], matched: mail[3] || undefined, proposal };
      const verified = e.note.startsWith("Verified by");
      return { ...base, from: verified ? "Tender register" : t.contractor, to: verified ? undefined : est, subject: verified ? `Outcome verified for ${t.id}` : `Re: ${t.project}`, proposal };
    }
    if (e.source === "Phone") return { ...base, from: `${est}, call note`, subject: `Call with ${t.contractor}`, proposal };
    return { ...base, from: "Pulse", subject: "Register entry", proposal };
  });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** What the register says now, for a one-line answer under the title. */
export function outcomeLine(s: OpsState, t: Tender): string {
  if (t.stage === "Won") return `Won at ${eur(t.winningPrice || t.value)}${t.jobId ? `, now job ${t.jobId}` : ", no job created yet"}.`;
  if (t.stage === "Lost") return `Lost to ${t.winner || "an unrecorded contractor"}${t.winningPrice ? ` at ${eur(t.winningPrice)}` : ""}.`;
  if (t.stage === "Withdrawn") return "Withdrawn.";
  if (OPEN_TENDER.includes(t.stage)) return t.conflict ? "No verified outcome: the sources disagree." : `No outcome yet. Last verified ${t.lastVerified ? fmtDate(t.lastVerified) : "never"}.`;
  return `${t.stage}. ${timing(s, t).text}.`;
}
