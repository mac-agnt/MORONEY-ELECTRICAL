/* How the operations modules open each other. PulseLogic registers its page switcher; a module asks
   to open a page with a focus (a filter, a record, a tab), and the page picks that up when it renders. */

import { useEffect, useRef, useSyncExternalStore } from "react";
import { blocked, briefing, cmLoads, exceptions, missingOrders, overBudget, supervisionGaps } from "./calc";
import type { OpsState } from "./types";

export type OpsPage = "Mgmt" | "Jobs" | "Costing" | "SmallWorks" | "Purchasing" | "Tenders" | "Roster" | "Quality" | "Reports" | "Sources";

/* Rail rows for the Operations group: page key, label, icon path (24px grid, stroke) and a count. */
export const OPS_NAV: { page: OpsPage; label: string; d: string; count: (s: OpsState) => number }[] = [
  { page: "Mgmt", label: "Management", d: "M4 20V10 M10 20V4 M16 20v-7 M21 20H3", count: (s) => exceptions(s).filter((e) => e.escalation === "Escalated").length },
  { page: "Jobs", label: "Jobs & Contracts", d: "M4.5 7.5h15v12h-15Z M9 7.5V5.2A1.2 1.2 0 0 1 10.2 4h3.6A1.2 1.2 0 0 1 15 5.2v2.3 M4.5 12.5h15", count: (s) => blocked(s).length },
  { page: "Costing", label: "Job Costing", d: "M12 3.5v17 M16.5 7.2c-.6-1.5-2.3-2.4-4.5-2.4-2.6 0-4.3 1.3-4.3 3.2 0 4.4 9 2.4 9 6.9 0 2-1.9 3.3-4.7 3.3-2.3 0-4.1-1-4.8-2.6", count: (s) => overBudget(s).length },
  { page: "SmallWorks", label: "Small Works", d: "M14.7 6.3a4 4 0 0 0-5.4 5.3L4 16.9 7.1 20l5.3-5.3a4 4 0 0 0 5.3-5.4l-2.4 2.4-2.6-.5-.5-2.6Z", count: (s) => s.tickets.filter((t) => t.status !== "Completed" && (t.visits.length >= 2 || t.parts.some((p) => !p.reqId))).length },
  { page: "Purchasing", label: "Purchasing", d: "M3.5 4.5h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.1a1.5 1.5 0 0 0 1.5-1.1l1.6-6.3H6.6 M9.5 20a1 1 0 1 0 0-.01 M17 20a1 1 0 1 0 0-.01", count: (s) => missingOrders(s).length },
  { page: "Tenders", label: "Estimating & Tenders", d: "M7 3.5h7l4.5 4.5v11A1.5 1.5 0 0 1 17 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z M14 3.5V8h4.5 M8.5 13.5l2.2 2.2 4.3-4.4", count: (s) => briefing(s).awaiting },
  { page: "Roster", label: "Workforce & Rostering", d: "M4 5.5h16v14H4Z M4 9.5h16 M8.5 3.5v4 M15.5 3.5v4 M7.5 13h3 M13.5 13h3 M7.5 16.5h3", count: (s) => supervisionGaps(s).length + cmLoads(s).filter((c) => c.review).length },
  { page: "Quality", label: "Quality & Supervision", d: "M12 3.5 5 6.3v5.4c0 4.2 3 7.6 7 8.8 4-1.2 7-4.6 7-8.8V6.3Z M9 12l2.2 2.2L15.5 10", count: (s) => s.quality.filter((q) => q.status !== "Closed" && (q.severity === "Critical" || q.mandatory)).length },
  { page: "Reports", label: "Reports & Meetings", d: "M5 4.5h14v15H5Z M8.5 15.5v-3 M12 15.5V9 M15.5 15.5v-5", count: (s) => s.actions.filter((a) => a.status === "Open" && a.due < s.today).length },
  { page: "Sources", label: "Connected Systems", d: "M8 7.5 4.5 12 8 16.5 M16 7.5l3.5 4.5-3.5 4.5 M13.5 5.5l-3 13", count: (s) => s.sources.reduce((a, x) => a + x.matches.filter((m) => !m.resolved).length, 0) + s.wa.filter((w) => w.status === "New").length },
];
export const OPS_PAGES = OPS_NAV.map((n) => n.page) as string[];
export const isOpsPage = (p: string): p is OpsPage => OPS_PAGES.includes(p);
export const opsLabel = (p: string) => OPS_NAV.find((n) => n.page === p)?.label || p;

let goFn: (page: string, extra?: Record<string, unknown>) => void = () => {};
export function registerGo(fn: typeof goFn) {
  goFn = fn;
}
/** Open any Pulse page (Home, Work, Records…), for links from the operations modules. */
export const goPage = (page: string, extra?: Record<string, unknown>) => goFn(page, extra);

export type Focus = { page: OpsPage; id?: string; filter?: string; tab?: string; n: number };
let focus: Focus | null = null;
let n = 0;
const fl = new Set<() => void>();

export function openOps(page: OpsPage, opts: { id?: string; filter?: string; tab?: string } = {}) {
  focus = { page, ...opts, n: ++n };
  fl.forEach((l) => l());
  goFn(page);
}

export type Ref = { kind: string; id: string };
export function openRef(ref: Ref, tab?: string) {
  const map: Record<string, OpsPage> = { job: "Jobs", ticket: "SmallWorks", tender: "Tenders", material: "Purchasing", person: "Roster", quality: "Quality", action: "Mgmt", report: "Reports" };
  const page = map[ref.kind] || "Mgmt";
  openOps(page, { id: ref.id, tab: tab || (ref.kind === "person" ? "capacity" : undefined) });
}

/** A page's pending focus. The callback runs once per request, after the page has rendered. */
export function useFocus(page: OpsPage, apply: (f: Focus) => void) {
  const f = useSyncExternalStore(
    (l) => {
      fl.add(l);
      return () => fl.delete(l);
    },
    () => focus,
    () => focus,
  );
  const seen = useRef(0);
  useEffect(() => {
    if (f && f.page === page && f.n !== seen.current) {
      seen.current = f.n;
      focus = null; // consumed: coming back to the page later does not replay it
      apply(f);
    }
  });
}
