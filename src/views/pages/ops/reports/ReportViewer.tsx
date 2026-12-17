import { useMemo, useState } from "react";
import { Btn, Card, Chip, IconBtn, SectionHead } from "../../../../components/ui";
import { ops, toast, useOps } from "../../../../ops/store";
import { openRef } from "../../../../ops/nav";
import { nameOf } from "../../../../ops/calc";
import { addDays, fmtStamp, relAge } from "../../../../ops/time";
import { buildReport, fmtCell, periodLabel, reportCsv, reportDef, reportHtml, weekOf, type ReportRow, type ReportSection, type RowRef } from "../../../../ops/reports";
import type { Action, ReportId } from "../../../../ops/types";
import { Field, Ico, I, Input, cls, downloadCSV, h, printDoc } from "../kit";

const ACTIONABLE: RowRef["kind"][] = ["job", "ticket", "tender", "person", "material"];
const SHOW = 12;

/** One report: pick the week, preview it, file it, print it or export it. Rows open their record. */
export default function ReportViewer({ id, date, setDate, onBack, onCreateAction, onActions }: {
  id: ReportId;
  date: string;
  setDate: (d: string) => void;
  onBack: () => void;
  onCreateAction: (row: ReportRow, section: string) => void;
  onActions: () => void;
}) {
  const s = useOps();
  const def = reportDef(id);
  const model = useMemo(() => buildReport(s, id, date), [s, id, date]);
  const period = periodLabel(date);
  const filed = s.reports.find((r) => r.report === id && r.period === period) || s.reports.find((r) => r.report === id && r.period === `Week ${weekOf(date).week}`);
  const sched = s.schedules.find((x) => x.report === id);

  const exportCsv = () => {
    const { header, rows } = reportCsv(model);
    downloadCSV(`moroney-${id}-${model.from}`, header, rows);
    toast("CSV downloaded");
  };
  const print = (pdf: boolean) => {
    const ok = printDoc(`${model.title}, ${model.period}`, reportHtml(model, h));
    if (!ok) toast("Your browser blocked the print window. Allow pop-ups for Pulse and try again.", "warn");
    else if (pdf) toast("Print view open. Choose Save as PDF as the destination.");
  };

  return (
    <div className="rp-viewer">
      <Card className="rp-bar">
        <div className="rp-bar-top">
          <Btn variant="ghost" size="sm" icon={<Ico d="M19 12H6 M11 6.5 5.5 12 11 17.5" />} onClick={onBack}>
            All reports
          </Btn>
          <div className="rp-bar-title">
            <h2>{def.title}</h2>
            <p>
              {def.when}, for {def.audience}.{" "}
              {sched ? (sched.enabled ? `Scheduled ${sched.cadence.toLowerCase()} at ${sched.time}.` : "Schedule paused.") : "Not scheduled."}
            </p>
          </div>
          <div className="rp-bar-filed">
            {filed ? (
              <Chip tone="ok" dot>
                Filed {fmtStamp(filed.at)}
              </Chip>
            ) : (
              <Chip tone="neutral">Preview, not filed</Chip>
            )}
          </div>
        </div>
        <div className="rp-bar-controls">
          <div className="rp-week">
            <IconBtn label="Previous week" onClick={() => setDate(addDays(date, -7))}>
              <Ico d="M14.5 6 8.5 12l6 6" />
            </IconBtn>
            <Field label="Week containing">
              <Input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </Field>
            <IconBtn label="Next week" onClick={() => setDate(addDays(date, 7))}>
              <Ico d="M9.5 6l6 6-6 6" />
            </IconBtn>
            <span className="rp-period">{model.period}</span>
            {date !== s.today && (
              <Btn variant="ghost" size="sm" onClick={() => setDate(s.today)}>
                This week
              </Btn>
            )}
          </div>
          <div className="ops-row is-end">
            <Btn size="sm" icon={<Ico d={I.print} />} onClick={() => print(false)}>
              Print
            </Btn>
            <Btn size="sm" icon={<Ico d={I.download} />} onClick={exportCsv}>
              Export CSV
            </Btn>
            <Btn size="sm" icon={<Ico d={I.doc} />} title="Opens the print view; choose Save as PDF in your browser's print dialog" onClick={() => print(true)}>
              Export PDF
            </Btn>
            <Btn
              variant="primary"
              size="sm"
              icon={<Ico d={I.check} />}
              onClick={() => {
                ops.logReport(id, period);
                toast(`${def.title} filed for ${period}`);
              }}
            >
              {filed ? "Generate again" : "Generate"}
            </Btn>
          </div>
        </div>
      </Card>

      <div className="rp-doc">
        <p className="rp-intro">{model.intro}</p>
        <div className="ops-kpis rp-kpis" style={{ ["--n" as string]: model.summary.length }}>
          {model.summary.map((k) => (
            <div key={k.label}>
              <span className="rp-kpi-label">{k.label}</span>
              <b className={cls("rp-kpi-value", k.tone && "is-" + k.tone)}>{k.value}</b>
            </div>
          ))}
        </div>
        <p className="rp-asat">
          Built from the live records at {fmtStamp(new Date().toISOString())}. {filed ? `Last filed ${relAge(filed.at)} by ${filed.by === "Scheduled" ? "the schedule" : nameOf(s, filed.by)}.` : "Generate files it in the report history."} Figures update as records change.
        </p>
        {model.sections.map((sec, i) => (
          <SectionBlock key={sec.title} sec={sec} i={i} actions={s.actions} onCreateAction={onCreateAction} onActions={onActions} />
        ))}
      </div>
    </div>
  );
}

function SectionBlock({ sec, i, actions, onCreateAction, onActions }: { sec: ReportSection; i: number; actions: Action[]; onCreateAction: (row: ReportRow, section: string) => void; onActions: () => void }) {
  const [all, setAll] = useState(false);
  const canAct = sec.rows.some((r) => r.ref && ACTIONABLE.includes(r.ref.kind));
  const cols = sec.columns.map((c) => c.w || "1fr").join(" ") + (canAct ? " 230px" : "");
  const rows = all ? sec.rows : sec.rows.slice(0, SHOW);
  return (
    <section className="rp-sec" style={{ ["--i" as string]: Math.min(i, 6) }}>
      <SectionHead title={sec.title} meta={sec.rows.length ? `${sec.rows.length} row${sec.rows.length === 1 ? "" : "s"}` : undefined} />
      {sec.note && <p className="rp-sec-note">{sec.note}</p>}
      <Card pad={false} className="rp-table-card">
        <div className="rp-scroll">
          <div className="ui-table ops-table is-dense rp-table" style={{ ["--cols" as string]: cols }} role="table" aria-label={sec.title}>
            <div className="ui-tr is-head" role="row">
              {sec.columns.map((c) => (
                <div key={c.key} className={cls("ui-td", c.num && "is-num")} role="columnheader">
                  {c.label}
                </div>
              ))}
              {canAct && <div className="ui-td" role="columnheader" aria-label="Actions" />}
            </div>
            {rows.map((r, ri) => {
              const open = r.ref ? actions.find((a) => a.status === "Open" && (a.ref?.id === r.ref!.id || a.id === r.ref!.id)) : undefined;
              const drill = r.ref ? () => (r.ref!.kind === "action" ? onActions() : openRef(r.ref!)) : undefined;
              return (
                <div
                  key={ri}
                  className={cls("ui-tr", drill && "is-click", r.tone && "rp-tone-" + r.tone)}
                  role="row"
                  tabIndex={drill ? 0 : undefined}
                  onClick={drill}
                  onKeyDown={drill ? (e) => e.key === "Enter" && e.target === e.currentTarget && drill() : undefined}
                  title={drill ? `Open ${r.ref!.id}` : undefined}
                >
                  {sec.columns.map((c, ci) => {
                    const v = r.cells[c.key];
                    const neg = typeof v === "number" && v < 0 && (c.fmt === "eur" || c.fmt === "pct" || c.fmt === "signed");
                    return (
                      <div key={c.key} className={cls("ui-td", c.num && "is-num", neg && "ops-bad", ci === 0 && "rp-first")} role="cell" title={typeof v === "string" && v.length > 30 ? v : undefined}>
                        {fmtCell(c, v)}
                      </div>
                    );
                  })}
                  {canAct && (
                    <div className="ui-td rp-act" role="cell">
                      {r.ref && ACTIONABLE.includes(r.ref.kind) ? (
                        <>
                          {open && (
                            <button
                              type="button"
                              className="rp-act-chip"
                              title={`${open.id}: ${open.title}. Open the actions register.`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onActions();
                              }}
                            >
                              <Ico d={I.flag} size={12} />
                              {open.id}
                            </button>
                          )}
                          <Btn
                            size="sm"
                            variant="secondary"
                            icon={<Ico d={I.plus} size={13} />}
                            onClick={(e) => {
                              e.stopPropagation();
                              onCreateAction(r, sec.title);
                            }}
                          >
                            Create action
                          </Btn>
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
            {!sec.rows.length && <div className="ops-empty-row">{sec.empty || "Nothing to show."}</div>}
          </div>
        </div>
        {sec.rows.length > SHOW && (
          <div className="rp-more">
            <Btn variant="ghost" size="sm" icon={<Ico d={all ? I.up : I.down} />} onClick={() => setAll(!all)}>
              {all ? "Show fewer" : `Show all ${sec.rows.length}`}
            </Btn>
          </div>
        )}
      </Card>
    </section>
  );
}
