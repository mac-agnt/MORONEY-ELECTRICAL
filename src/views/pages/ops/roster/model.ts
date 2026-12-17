/* Workforce and rostering: shared logic for the weekly board, the pickers, the contracts-manager
   capacity view and the proposed roster. Coverage, clashes and hours come from ops/calc so the
   board, Home and Management count the same things. */

import { activeJobs, cmLoads, fieldStaff, person, supervisionGaps } from "../../../../ops/calc";
import { getOps, mutate, ops } from "../../../../ops/store";
import { addDays, fmtDate, weekday } from "../../../../ops/time";
import type { Job, OpsState, Person, Region, Shift, WorkNeed } from "../../../../ops/types";

export const REGIONS: Region[] = ["Kilkenny", "Carlow", "Waterford", "Wexford", "Dublin"];
export const ROLE_GROUPS: { kind: Person["kind"]; label: string }[] = [
  { kind: "supervisor", label: "Site supervisors" },
  { kind: "electrician", label: "Electricians" },
  { kind: "apprentice", label: "Apprentices" },
];
const stateRef = () => getOps();
export const key = (pid: string, date: string) => pid + "|" + date;
export const ON_SITE: Job["stage"][] = ["In Progress", "Testing & Snagging", "Scheduled"];
export const liveJobs = (s: OpsState) => activeJobs(s).filter((j) => ON_SITE.includes(j.stage));

/** The short text a cell shows for a shift. */
export function shiftTag(sh: Shift): string {
  if (sh.kind === "leave") return "Leave";
  if (sh.kind === "training") return "Training";
  if (sh.kind === "office") return /unallocated/i.test(sh.label) ? "Unallocated" : "Yard";
  return sh.jobId || sh.ticketId || sh.label.split(" ")[0];
}

export type Avail = { state: "free" | "leave" | "site" | "training" | "office"; text: string; shift?: Shift };
export function availability(_s: OpsState, pid: string, date: string, shifts: Shift[]): Avail {
  const mine = shifts.filter((x) => x.person === pid && x.date === date);
  const leave = mine.find((x) => x.kind === "leave");
  if (leave) return { state: "leave", text: leave.label, shift: leave };
  const site = mine.find((x) => x.kind === "site");
  if (site) return { state: "site", text: `On ${site.jobId || site.ticketId || site.label}`, shift: site };
  const tr = mine.find((x) => x.kind === "training");
  if (tr) return { state: "training", text: tr.label, shift: tr };
  const off = mine.find((x) => x.kind === "office");
  if (off) return { state: "office", text: /unallocated/i.test(off.label) ? "Unallocated" : "Yard and stores", shift: off };
  return { state: "free", text: "Free" };
}
export const AVAIL_RANK: Record<Avail["state"], number> = { free: 0, office: 1, training: 3, site: 2, leave: 9 };

/** People who could take a piece of work on a date: free and local first, then by skill. */
export function candidates(s: OpsState, o: { date: string; region: Region; skill?: string; shifts: Shift[]; supervisors?: boolean; anyRegion?: boolean; anySkill?: boolean }) {
  const pool = o.supervisors ? s.people.filter((p) => p.kind === "supervisor" || p.kind === "cm") : fieldStaff(s);
  return pool
    .map((p) => {
      const a = availability(s, p.id, o.date, o.shifts);
      const local = p.base === o.region;
      const skilled = !o.skill || o.skill === "Supervisor" || p.skills.includes(o.skill);
      return { p, a, local, skilled };
    })
    .filter((c) => (o.anyRegion || c.local) && (o.anySkill || c.skilled))
    .sort((x, y) => AVAIL_RANK[x.a.state] - AVAIL_RANK[y.a.state] || Number(y.local) - Number(x.local) || Number(y.skilled) - Number(x.skilled) || (x.p.kind === "cm" ? 1 : 0) - (y.p.kind === "cm" ? 1 : 0) || x.p.name.localeCompare(y.p.name));
}

/* ── writes ─────────────────────────────────────────────────────────── */

export type Mode = "live" | "proposed";
export type Spec = { kind: Shift["kind"]; jobId?: string; ticketId?: string; label: string; hours: number; lead?: boolean };

const list = (d: OpsState, mode: Mode) => (mode === "live" ? d.shifts : d.proposed || (d.proposed = []));

/** Replace what a person is doing on a day (leave stays unless the new entry is leave). */
export function putShift(mode: Mode, pid: string, date: string, spec: Spec | null) {
  const who = person(stateRef(), pid)?.name || pid;
  if (mode === "live" && spec && !spec.ticketId) {
    ops.setShift(pid, date, spec.kind === "site" ? spec.jobId || null : null, { kind: spec.kind, label: spec.label, hours: spec.hours, lead: spec.lead });
    return;
  }
  if (mode === "live" && !spec) {
    ops.setShift(pid, date, null);
    return;
  }
  mutate(
    (d) => {
      const arr = list(d, mode);
      const keep = arr.filter((x) => !(x.person === pid && x.date === date && (spec?.kind === "leave" || x.kind !== "leave")));
      if (spec) keep.push({ id: `${mode === "live" ? "SH" : "PR"}-${++d.seq}`, person: pid, date, ...spec });
      if (mode === "live") d.shifts = keep;
      else d.proposed = keep;
    },
    mode === "live" ? `Roster changed for ${who} on ${fmtDate(date)}` : undefined,
  );
}

export function removeShift(mode: Mode, id: string) {
  mutate(
    (d) => {
      if (mode === "live") d.shifts = d.shifts.filter((x) => x.id !== id);
      else if (d.proposed) d.proposed = d.proposed.filter((x) => x.id !== id);
    },
    mode === "live" ? "Roster entry removed" : undefined,
  );
}

export function patchShift(mode: Mode, id: string, patch: Partial<Shift>) {
  if (mode === "proposed") return ops.editProposed(id, patch);
  if (patch.person || patch.date) return ops.moveShift(id, { person: patch.person, date: patch.date });
  mutate((d) => {
    const sh = d.shifts.find((x) => x.id === id);
    if (sh) Object.assign(sh, patch);
  }, "Roster entry updated");
}

/** Assign one person to a piece of unallocated work. A supervisor need goes through the store's own action. */
export function assignNeed(n: WorkNeed, pid: string) {
  if (n.needsSupervisor && n.jobId) return ops.assignSupervisor(n.jobId, n.date, pid);
  const who = person(stateRef(), pid)?.name || pid;
  mutate(
    (d) => {
      d.shifts = d.shifts.filter((x) => !(x.person === pid && x.date === n.date && x.kind !== "leave"));
      d.shifts.push({ id: `SH-${++d.seq}`, person: pid, date: n.date, kind: "site", jobId: n.jobId, ticketId: n.ticketId, label: n.label, hours: 8.5 });
    },
    `${who} assigned to ${n.label} on ${fmtDate(n.date)}`,
    n.jobId ? { kind: "job", id: n.jobId } : n.ticketId ? { kind: "ticket", id: n.ticketId } : undefined,
  );
}

/** Put a supervisor on a job-day in the proposed roster (nothing is published). */
export function superviseProposed(jobId: string, date: string, pid: string) {
  mutate((d) => {
    if (!d.proposed) return;
    d.proposed = d.proposed.filter((x) => !(x.person === pid && x.date === date && x.kind !== "leave"));
    d.proposed.push({ id: `PR-${++d.seq}`, person: pid, date, kind: "site", jobId, label: `${jobId} supervising`, hours: weekday(date) >= 5 ? 10 : 8.5, lead: true });
  });
}

/** Give a job crew in the proposed roster on every day this person is unallocated. */
export function crewProposed(job: Job, pid: string, dates: string[]) {
  let n = 0;
  mutate((d) => {
    if (!d.proposed) return;
    for (const date of dates) {
      const mine = d.proposed.filter((x) => x.person === pid && x.date === date);
      if (mine.some((x) => x.kind === "leave" || x.kind === "site" || x.kind === "training")) continue;
      d.proposed = d.proposed.filter((x) => !(x.person === pid && x.date === date));
      d.proposed.push({ id: `PR-${++d.seq}`, person: pid, date, kind: "site", jobId: job.id, label: `${job.id} ${job.title.split(",")[0]}`, hours: 8.5 });
      n++;
    }
  });
  return n;
}

/* ── proposal checks ────────────────────────────────────────────────── */

/** Work the proposal leaves uncovered: open needs in that week, and live jobs with nobody on them. */
export function proposalUncovered(s: OpsState, proposed: Shift[], mon: string) {
  const end = addDays(mon, 6);
  const needs = s.needs.filter((n) => n.date >= mon && n.date <= end).filter((n) => {
    const on = proposed.filter((x) => x.date === n.date && x.kind === "site" && ((n.jobId && x.jobId === n.jobId) || (n.ticketId && x.ticketId === n.ticketId)));
    return n.needsSupervisor ? !on.some((x) => x.lead) : on.length < n.people;
  });
  const jobs = liveJobs(s).filter((j) => !proposed.some((x) => x.kind === "site" && x.jobId === j.id));
  return { needs, jobs };
}

/** Whether a proposed shift differs from what that person does on the same weekday this week. */
export function changedFromNow(s: OpsState, sh: Shift) {
  const prev = s.shifts.filter((x) => x.person === sh.person && x.date === addDays(sh.date, -7));
  if (!prev.length) return true;
  return !prev.some((p) => p.kind === sh.kind && (p.jobId || "") === (sh.jobId || "") && !!p.lead === !!sh.lead);
}

/* ── contracts managers ─────────────────────────────────────────────── */

/** cmLoads as it would be with some jobs moved to another manager. */
export function loadsIf(s: OpsState, jobIds: string[], to: string) {
  if (!jobIds.length) return cmLoads(s);
  const sim: OpsState = { ...s, jobs: s.jobs.map((j) => (jobIds.includes(j.id) ? { ...j, cm: to } : j)) };
  return cmLoads(sim);
}

export const gapsFor = (s: OpsState, shifts?: Shift[]) => supervisionGaps(s, shifts);
