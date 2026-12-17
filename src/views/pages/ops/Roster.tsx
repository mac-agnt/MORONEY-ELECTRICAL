/* Workforce and rostering: this week's board with the work nobody is on yet, contracts-manager
   capacity, and next week's roster from the Roster Assistant, approved by a person before it goes
   anywhere. All of it reads the shifts and needs in the ops store. */

import { useEffect, useState } from "react";
import { Btn, Card, Chip, Seg } from "../../../components/ui";
import { clashes, cmLoads, fieldStaff, hoursFor, nameOf, rosterWeek, supervisionGaps, uncovered, weekDates } from "../../../ops/calc";
import { useFocus } from "../../../ops/nav";
import { ops, toast, useOps } from "../../../ops/store";
import { dayLong, dayShort, fmtDate, mondayOf } from "../../../ops/time";
import type { Job, WorkNeed } from "../../../ops/types";
import { I, Ico, OpsPage, cls, downloadCSV } from "./kit";
import Board, { BoardLegend } from "./roster/Board";
import Capacity from "./roster/Capacity";
import { AssignDrawer, CellEditor, type AssignTarget } from "./roster/Editors";
import Proposal from "./roster/Proposal";
import { key, type Mode } from "./roster/model";
import "../../../styles/ops-roster.css";

type Tab = "board" | "next" | "capacity";

export default function Roster() {
  const s = useOps();
  const [tab, setTab] = useState<Tab>("board");
  const [groupBy, setGroupBy] = useState<"region" | "role">("region");
  const [filter, setFilter] = useState<string | null>(null);
  const [hl, setHl] = useState<string | null>(null);
  const [cmFocus, setCmFocus] = useState<string | null>(null);
  const [cell, setCell] = useState<{ pid: string; date: string; mode: Mode } | null>(null);
  const [assign, setAssign] = useState<AssignTarget | null>(null);

  useFocus("Roster", (f) => {
    if (f.tab === "board" || f.tab === "capacity") setTab(f.tab);
    if (f.tab === "next" || f.tab === "proposal") setTab("next");
    if (f.filter === "supervision") {
      setFilter("supervision");
      if (!f.tab) setTab("board");
    }
    if (f.id) {
      const p = s.people.find((x) => x.id === f.id);
      if (p?.kind === "cm") {
        setCmFocus(p.id);
        setTab("capacity");
      } else if (p) {
        setHl(p.id);
        if (!f.tab) setTab("board");
      }
    }
  });
  useEffect(() => {
    if (!hl || tab !== "board") return;
    const t = window.setTimeout(() => {
      const el = document.querySelector(`[data-pid="${hl}"]`);
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }, 300);
    return () => window.clearTimeout(t);
  }, [hl, tab]);

  const mon = rosterWeek(s);
  const dates = weekDates(mon);
  const staff = fieldStaff(s);
  const gaps = supervisionGaps(s);
  const cl = clashes(s).filter((c) => c.date >= mon && c.date <= dates[6]);
  const un = uncovered(s);
  const weekShifts = s.shifts.filter((x) => x.date >= mon && x.date <= dates[6]);
  const hours = weekShifts.reduce((a, x) => a + x.hours, 0);
  const review = cmLoads(s).filter((c) => c.review);
  const leave = staff
    .map((p) => ({ p, days: dates.filter((d) => weekShifts.some((x) => x.person === p.id && x.date === d && x.kind === "leave")) }))
    .filter((x) => x.days.length);
  const today = dates.includes(s.today) ? s.today : dates[0];
  const onToday = new Set(weekShifts.filter((x) => x.date === today && x.kind === "site").map((x) => x.person)).size;

  const clashMap = new Map<string, string[]>();
  for (const c of cl) clashMap.set(key(c.person, c.date), [...(clashMap.get(key(c.person, c.date)) || []), c.text]);
  const gapSet = new Set(gaps.map((g) => g.jobId + "|" + g.date));
  const people =
    filter === "supervision"
      ? staff.filter((p) => p.kind === "supervisor" || gaps.some((g) => g.people.includes(p.id)))
      : staff;

  const generate = () => {
    if (!s.proposed) ops.generateRoster();
    setTab("next");
  };
  const exportCsv = () =>
    downloadCSV(
      `moroney-roster-${mon}`,
      ["Person", "Role", "Base", "Date", "Day", "Type", "Job or ticket", "Label", "Hours", "Supervising"],
      [...weekShifts]
        .sort((a, b) => a.person.localeCompare(b.person) || a.date.localeCompare(b.date))
        .map((x) => {
          const p = s.people.find((q) => q.id === x.person);
          return [p?.name || x.person, p?.role || "", p?.base || "", fmtDate(x.date), dayShort(x.date), x.kind, x.jobId || x.ticketId || "", x.label, x.hours, x.lead ? "Yes" : ""];
        }),
    );
  const needDone = (n: WorkNeed) => s.shifts.filter((x) => x.date === n.date && x.kind === "site" && ((n.jobId && x.jobId === n.jobId) || (n.ticketId && x.ticketId === n.ticketId))).length;

  return (
    <OpsPage
      className="rs-page"
      title="Workforce & Rostering"
      sub={`Week of ${fmtDate(mon)}: ${staff.length} field staff, ${hours} hours rostered, ${gaps.length} job-day${gaps.length === 1 ? "" : "s"} without a supervisor, ${cl.length} clash${cl.length === 1 ? "" : "es"}, ${un.length} piece${un.length === 1 ? "" : "s"} of work unallocated. ${review.length} contracts manager${review.length === 1 ? "" : "s"} need a workload review.`}
      actions={
        <>
          <Btn variant="secondary" onClick={exportCsv} icon={<Ico d={I.download} size={14} />}>
            Export week
          </Btn>
          <Btn variant="primary" onClick={generate} icon={<Ico d={I.spark} size={14} />}>
            {s.proposed ? "Review proposed roster" : "Generate next week's roster"}
          </Btn>
        </>
      }
      controls={
        <>
          <Seg
            label="View"
            value={tab}
            onPick={(v) => setTab(v as Tab)}
            items={[
              { id: "board", label: "This week", count: gaps.length + cl.length + un.length || "" },
              { id: "next", label: "Next week", count: s.proposed ? "Draft" : "" },
              { id: "capacity", label: "Contracts managers", count: review.length || "" },
            ]}
          />
          {tab !== "capacity" && (
            <Seg
              size="sm"
              label="Group rows by"
              value={groupBy}
              onPick={(v) => setGroupBy(v as "region" | "role")}
              items={[
                { id: "region", label: "By region" },
                { id: "role", label: "By role" },
              ]}
            />
          )}
          {filter && tab === "board" && (
            <button type="button" className="rs-filter" onClick={() => setFilter(null)} aria-label="Remove filter: supervision gaps">
              Supervision gaps only
              <Ico d={I.x} size={12} sw={2.2} />
            </button>
          )}
          {hl && tab === "board" && (
            <button type="button" className="rs-filter" onClick={() => setHl(null)} aria-label={`Stop highlighting ${nameOf(s, hl)}`}>
              Showing {nameOf(s, hl)}
              <Ico d={I.x} size={12} sw={2.2} />
            </button>
          )}
        </>
      }
    >
      {tab === "board" && (
        <>
          <div className="ops-kpis rs-kpis" style={{ ["--n" as string]: 6 }}>
            <div><small>On site {s.today === today ? "today" : dayLong(today)}</small><b>{onToday}</b><em>of {staff.length} field staff</em></div>
            <div><small>Hours rostered</small><b>{hours}</b><em>{(hours / Math.max(1, staff.length)).toFixed(1)} h a head</em></div>
            <button type="button" onClick={() => setFilter(filter ? null : "supervision")}><small>Without a supervisor</small><b className={cls(gaps.length > 0 && "ops-bad")}>{gaps.length}</b><em>{gaps.some((g) => g.weekend) ? "Includes weekend work" : "Job-days"}</em></button>
            <div><small>Clashes</small><b className={cls(cl.length > 0 && "ops-bad")}>{cl.length}</b><em>Leave, double booking, long days</em></div>
            <div><small>Unallocated work</small><b className={cls(un.length > 0 && "ops-warn")}>{un.length}</b><em>of {s.needs.length} open needs</em></div>
            <div><small>On leave</small><b>{leave.length}</b><em>{leave.reduce((a, x) => a + x.days.length, 0)} days, from Blip</em></div>
          </div>

          <div className="ops-split rs-split">
            <div className="ops-stack">
              <Board
                s={s}
                dates={dates}
                shifts={s.shifts}
                people={people}
                groupBy={groupBy}
                clash={clashMap}
                gaps={gapSet}
                highlight={hl}
                onCell={(pid, date) => setCell({ pid, date, mode: "live" })}
                onMove={(id, pid, date) => {
                  const sh = s.shifts.find((x) => x.id === id);
                  if (!sh || (sh.person === pid && sh.date === date)) return;
                  ops.moveShift(id, { person: pid, date });
                  toast(`${sh.jobId || sh.ticketId || sh.label} moved to ${nameOf(s, pid).split(" ")[0]}, ${dayShort(date)}`);
                }}
                label={`Roster for the week of ${fmtDate(mon)}`}
              />
              <BoardLegend />
            </div>

            <div className="ops-stack ops-sticky">
              <Card title="Supervision gaps" meta={gaps.length ? "Weekend work, or three or more on site, needs a supervisor" : "None this week"} pad={false} className={cls(gaps.length > 0 && "rs-card-bad")}>
                {gaps.length ? (
                  <ul className="rs-gaps is-flush">
                    {gaps.map((g) => {
                      const j = s.jobs.find((x) => x.id === g.jobId);
                      return (
                        <li key={g.jobId + g.date}>
                          <span>
                            <b>{g.jobId} {j?.title}</b>
                            <small>
                              {dayLong(g.date)} {fmtDate(g.date)}{g.weekend ? ", weekend" : ""}: {g.people.map((p) => nameOf(s, p).split(" ")[0]).join(", ")}. CM {nameOf(s, j?.cm)}.
                            </small>
                          </span>
                          <Btn size="sm" variant="primary" onClick={() => setAssign({ kind: "gap", jobId: g.jobId, date: g.date, mode: "live" })}>
                            Allocate supervisor
                          </Btn>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rs-ok">Every job-day that needs a supervisor has one.</p>
                )}
              </Card>

              <Card title="Unallocated work" meta={un.length ? `${un.length} of ${s.needs.length} needs have nobody on them` : "Everything is covered"} pad={false}>
                {un.length ? (
                  <ul className="rs-gaps is-flush">
                    {un.map((n) => (
                      <li key={n.id}>
                        <span>
                          <b>{n.label}</b>
                          <small>
                            {dayShort(n.date)} {fmtDate(n.date)} · {n.region} · {n.needsSupervisor ? "supervisor" : `${needDone(n)} of ${n.people} assigned`}
                          </small>
                          <span className="rs-tags">
                            {n.skill && <Chip tone={n.needsSupervisor ? "bad" : "neutral"}>{n.skill}</Chip>}
                          </span>
                        </span>
                        <Btn size="sm" variant="secondary" onClick={() => setAssign({ kind: "need", need: n })}>
                          Assign
                        </Btn>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rs-ok">All {s.needs.length} pieces of work this week have people on them.</p>
                )}
              </Card>

              <Card title="Clashes" meta={cl.length ? `${cl.length} this week` : "None this week"} pad={false}>
                {cl.length ? (
                  <ul className="rs-gaps is-flush">
                    {cl.map((c) => (
                      <li key={c.person + c.date + c.text}>
                        <span>
                          <b>{nameOf(s, c.person)}</b>
                          <small>{dayShort(c.date)} {fmtDate(c.date)}: {c.text}</small>
                        </span>
                        <Btn size="sm" variant="secondary" onClick={() => setCell({ pid: c.person, date: c.date, mode: "live" })}>
                          Fix
                        </Btn>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rs-ok">Nobody is double booked or rostered on leave.</p>
                )}
              </Card>

              <Card title="Availability" meta="Leave and training this week, from Blip">
                <ul className="rs-avail">
                  {leave.map(({ p, days }) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => setHl(p.id)}>
                        <b>{p.name}</b>
                        <small>
                          Leave {days.map((d) => dayShort(d)).join(", ")} · {hoursFor(s, p.id, mon)} h rostered
                        </small>
                      </button>
                    </li>
                  ))}
                  {weekShifts
                    .filter((x) => x.kind === "training")
                    .map((x) => (
                      <li key={x.id}>
                        <button type="button" onClick={() => setHl(x.person)}>
                          <b>{nameOf(s, x.person)}</b>
                          <small>{x.label}, {dayShort(x.date)}</small>
                        </button>
                      </li>
                    ))}
                  {!leave.length && !weekShifts.some((x) => x.kind === "training") && <li className="ops-muted">Everyone is available all week.</li>}
                </ul>
              </Card>
            </div>
          </div>
        </>
      )}

      {tab === "next" && (
        <Proposal
          groupBy={groupBy}
          onCell={(pid, date, mode) => setCell({ pid, date, mode })}
          onAllocate={(jobId, date, mode) => setAssign({ kind: "gap", jobId, date, mode })}
          onCrew={(job: Job, ds: string[]) => setAssign({ kind: "job", job, dates: ds })}
        />
      )}

      {tab === "capacity" && <Capacity key={cmFocus || "cap"} initial={cmFocus} onAllocate={(jobId, date) => setAssign({ kind: "gap", jobId, date, mode: "live" })} />}

      <CellEditor target={cell} mode={cell?.mode || "live"} dates={cell ? weekDates(mondayOf(cell.date)) : dates} onClose={() => setCell(null)} />
      <AssignDrawer target={assign} onClose={() => setAssign(null)} />
    </OpsPage>
  );
}

