import type { CSSProperties } from "react";
import { Card } from "../../components/ui";
import { useOps } from "../../ops/store";
import { briefing } from "../../ops/calc";
import { openOps, type OpsPage } from "../../ops/nav";
import { fmtDate } from "../../ops/time";

/* Home's operations briefing: the handful of counts that decide the day, each one a door into the
   module that holds the records behind it. Numbers come from the shared ops store, so acting on a
   record anywhere changes them here. */

type Row = { n: number; label: string; one?: string; page: OpsPage; filter?: string; tab?: string; tone?: "bad" | "warn" };

export default function OpsBriefWidget({ index }: { index: number }) {
  const s = useOps();
  const b = briefing(s);
  const marie = s.persona === "marie";
  const open = s.tickets.filter((t) => t.status !== "Completed");
  const rows: Row[] = marie
    ? [
        { n: open.length, label: "open small works tickets", one: "open small works ticket", page: "SmallWorks" },
        { n: b.repeat, label: "tickets on a second visit or more", one: "ticket on a second visit or more", page: "SmallWorks", filter: "repeat", tone: "bad" },
        { n: open.filter((t) => t.parts.some((p) => !p.reqId)).length, label: "parts identified, not ordered", page: "SmallWorks", filter: "parts", tone: "bad" },
        { n: b.delayed, label: "deliveries past their expected date", one: "delivery past its expected date", page: "Purchasing", filter: "delayed", tone: "warn" },
        { n: open.filter((t) => t.status === "Awaiting verification").length, label: "repairs waiting on a supervisor", one: "repair waiting on a supervisor", page: "SmallWorks" },
        { n: b.newWa, label: "WhatsApp updates to review", one: "WhatsApp update to review", page: "Sources", tab: "whatsapp" },
      ]
    : [
        { n: b.active, label: "active jobs", one: "active job", page: "Jobs" },
        { n: b.blocked, label: "jobs blocked", one: "job blocked", page: "Jobs", filter: "blocked", tone: "bad" },
        { n: b.missing, label: "missing material orders", one: "missing material order", page: "Purchasing", filter: "missing", tone: "bad" },
        { n: b.over, label: "jobs forecast over budget", one: "job forecast over budget", page: "Costing", filter: "over", tone: "bad" },
        { n: b.cmReview, label: "contracts managers need a workload review", one: "contracts manager needs a workload review", page: "Roster", tab: "capacity", tone: "warn" },
        { n: b.awaiting, label: "tenders awaiting an outcome", one: "tender awaiting an outcome", page: "Tenders", filter: "awaiting", tone: "warn" },
        { n: b.supervision, label: "weekend site days without a supervisor", one: "weekend site day without a supervisor", page: "Roster", tab: "board", filter: "supervision", tone: "bad" },
      ];
  return (
    <Card
      className="hm-w ob"
      style={{ "--i": index } as CSSProperties}
      title={marie ? "Small works today" : "Operations briefing"}
      meta={`${fmtDate(s.today)} · from LiveCosts, Blip and Pulse`}
    >
      <ul className="ob-list">
        {rows.map((r, i) => (
          <li key={r.label} style={{ "--i": i } as CSSProperties}>
            <button type="button" className={"ob-row" + (r.n && r.tone ? " is-" + r.tone : "")} onClick={() => openOps(r.page, { filter: r.filter, tab: r.tab })}>
              <b>{r.n}</b>
              <span>{r.n === 1 && r.one ? r.one : r.label}</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
