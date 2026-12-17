/* The weekly roster board: field staff as rows (grouped by region or role), Monday to Sunday as
   columns. Click a cell to edit it; drag an entry to another cell to move it. Used for this week,
   for a published next week and for the Roster Assistant's proposal. */

import { Fragment, useState, type DragEvent } from "react";
import { Avatar } from "../../../../components/ui";
import { hoursFor } from "../../../../ops/calc";
import { dayShort, fmtDate } from "../../../../ops/time";
import type { OpsState, Person, Shift } from "../../../../ops/types";
import { cls } from "../kit";
import { REGIONS, ROLE_GROUPS, key, shiftTag } from "./model";

export type BoardProps = {
  s: OpsState;
  dates: string[];
  shifts: Shift[];
  people: Person[];
  groupBy: "region" | "role";
  clash: Map<string, string[]>;
  gaps: Set<string>; // jobId|date without a supervisor
  highlight?: string | null;
  changed?: Set<string>; // shift ids that differ from this week
  onCell: (pid: string, date: string) => void;
  onMove?: (shiftId: string, pid: string, date: string) => void;
  label: string;
};

export default function Board({ s, dates, shifts, people, groupBy, clash, gaps, highlight, changed, onCell, onMove, label }: BoardProps) {
  const [over, setOver] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const mon = dates[0];
  const byCell = new Map<string, Shift[]>();
  for (const sh of shifts) byCell.set(key(sh.person, sh.date), [...(byCell.get(key(sh.person, sh.date)) || []), sh]);

  const groups =
    groupBy === "region"
      ? REGIONS.map((r) => ({ id: r, label: r, rows: people.filter((p) => p.base === r) }))
      : ROLE_GROUPS.map((g) => ({ id: g.kind, label: g.label, rows: people.filter((p) => p.kind === g.kind) }));

  const drop = (e: DragEvent, pid: string, date: string) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData("text/plain") || drag;
    setDrag(null);
    if (id && onMove) onMove(id, pid, date);
  };

  return (
    <div className="rs-scroll">
      <div className="rs-board" role="grid" aria-label={label}>
        <div className="rs-row is-head" role="row">
          <div className="rs-name" role="columnheader">
            {people.length} people
          </div>
          {dates.map((d, i) => {
            const on = shifts.filter((x) => x.date === d && x.kind === "site");
            const gapN = [...gaps].filter((g) => g.endsWith("|" + d)).length;
            return (
              <div key={d} role="columnheader" className={cls("rs-day", d === s.today && "is-today", i >= 5 && "is-weekend")}>
                <b>
                  {dayShort(d)} {fmtDate(d).slice(0, 5)}
                </b>
                <small>
                  {on.length ? `${on.length} on site` : "Nobody rostered"}
                  {gapN > 0 && <em> · {gapN} unsupervised</em>}
                </small>
              </div>
            );
          })}
          <div className="rs-hours" role="columnheader">
            Hours
          </div>
        </div>

        {groups.map((g) =>
          g.rows.length ? (
            <Fragment key={g.id}>
              <div className="rs-group" role="row">
                <span role="rowheader">{g.label}</span>
                <small>
                  {g.rows.length} {g.rows.length === 1 ? "person" : "people"}
                </small>
              </div>
              {g.rows.map((p) => {
                const hrs = hoursFor(s, p.id, mon, shifts);
                const leaveDays = dates.filter((d) => (byCell.get(key(p.id, d)) || []).some((x) => x.kind === "leave")).length;
                return (
                  <div key={p.id} role="row" data-pid={p.id} className={cls("rs-row", highlight === p.id && "is-hl")}>
                    <div className="rs-name" role="rowheader">
                      <Avatar name={p.name} size={26} />
                      <span>
                        <b>{p.name}</b>
                        <small>
                          {p.kind === "supervisor" ? "Supervisor" : p.kind === "apprentice" ? p.role : "Electrician"} · {p.base}
                          {leaveDays ? ` · ${leaveDays} day${leaveDays === 1 ? "" : "s"} leave` : ""}
                        </small>
                        <small className="rs-skills">{p.skills.filter((k) => k !== "Safe Pass").join(", ") || "Safe Pass"}</small>
                      </span>
                    </div>
                    {dates.map((d, i) => {
                      const k = key(p.id, d);
                      const list = byCell.get(k) || [];
                      const cl = clash.get(k);
                      const gap = list.some((x) => x.kind === "site" && x.jobId && gaps.has(x.jobId + "|" + d));
                      const site = list.find((x) => x.kind === "site");
                      const travel = site?.jobId ? s.jobs.find((j) => j.id === site.jobId)?.region : undefined;
                      return (
                        <div
                          key={d}
                          role="gridcell"
                          tabIndex={0}
                          aria-label={`${p.name}, ${dayShort(d)} ${fmtDate(d)}: ${list.length ? list.map((x) => x.label).join(", ") : "nothing rostered"}${cl ? `. Clash: ${cl.join(", ")}` : ""}`}
                          className={cls("rs-cell", i >= 5 && "is-weekend", d === s.today && "is-today", cl && "is-clash", gap && "is-gap", over === k && "is-over")}
                          onClick={() => onCell(p.id, d)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onCell(p.id, d);
                            }
                          }}
                          onDragOver={
                            onMove
                              ? (e) => {
                                  e.preventDefault();
                                  if (over !== k) setOver(k);
                                }
                              : undefined
                          }
                          onDragLeave={onMove ? (e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null) : undefined}
                          onDrop={onMove ? (e) => drop(e, p.id, d) : undefined}
                          title={cl ? cl.join(". ") : gap ? "No supervisor on this job today" : undefined}
                        >
                          {list.map((sh) => (
                            <span
                              key={sh.id}
                              className={cls("rs-shift", "is-" + sh.kind, sh.lead && "is-lead", changed?.has(sh.id) && "is-changed", drag === sh.id && "is-drag", /unallocated/i.test(sh.label) && "is-free")}
                              draggable={!!onMove && sh.kind !== "leave"}
                              onDragStart={(e) => {
                                e.stopPropagation();
                                e.dataTransfer.setData("text/plain", sh.id);
                                e.dataTransfer.effectAllowed = "move";
                                setDrag(sh.id);
                              }}
                              onDragEnd={() => {
                                setDrag(null);
                                setOver(null);
                              }}
                              title={sh.label}
                            >
                              <b>{shiftTag(sh)}</b>
                              <small>
                                {sh.hours ? `${sh.hours} h` : ""}
                                {sh.lead && <i className="rs-lead">Sup</i>}
                              </small>
                            </span>
                          ))}
                          {travel && travel !== p.base && <span className="rs-travel">Travel to {travel}</span>}
                          {!list.length && <span className="rs-add" aria-hidden="true">+</span>}
                        </div>
                      );
                    })}
                    <div className={cls("rs-hours", hrs > 45 && "is-bad", hrs > 0 && hrs < 30 && leaveDays < 2 && "is-low")} role="gridcell">
                      {hrs}
                    </div>
                  </div>
                );
              })}
            </Fragment>
          ) : null,
        )}
      </div>
    </div>
  );
}

export function BoardLegend({ proposal }: { proposal?: boolean }) {
  return (
    <div className="rs-legend">
      <span><i className="rs-shift is-site" />Site</span>
      <span><i className="rs-shift is-site is-lead" />Supervising</span>
      <span><i className="rs-shift is-leave" />Leave (Blip)</span>
      <span><i className="rs-shift is-training" />Training</span>
      <span><i className="rs-shift is-office" />Yard or unallocated</span>
      <span><i className="rs-mark is-gap" />No supervisor</span>
      <span><i className="rs-mark is-clash" />Clash</span>
      {proposal && <span><i className="rs-shift is-site is-changed" />Changed from this week</span>}
    </div>
  );
}
