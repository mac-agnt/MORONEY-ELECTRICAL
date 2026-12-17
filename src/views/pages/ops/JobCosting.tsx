/* Job Costing: the financial control workspace. Portfolio summary, a sortable cost table with
   expandable breakdowns, and the selected job's analysis. Every figure comes from fin()/portfolio()
   in ops/calc.ts, so it reconciles with every other screen. */

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Btn, Chip, Drawer, Seg, SearchField } from "../../../components/ui";
import { ops, toast, useOps } from "../../../ops/store";
import { openOps, useFocus } from "../../../ops/nav";
import { KINDS, KIND_LABEL, activeJobs, fin, healthOf, lossMaking, nameOf, overBudget, portfolio, type Fin } from "../../../ops/calc";
import { eur, eurK, fmtStamp, isoWeek, pct, relAge } from "../../../ops/time";
import type { Job, OpsState } from "../../../ops/types";
import { I, Ico, OpsPage, Select, cls } from "./kit";
import { DEPTS } from "./jobs/forms";
import { Analysis, Move } from "./costing/Analysis";
import { ImportDrawer } from "./costing/ImportDrawer";
import "../../../styles/ops-costing.css";

type Filter = "all" | "over" | "loss" | "slip";
type Mode = "summary" | "full";
type ColKey = "job" | "contract" | "budget" | "vars" | "labour" | "materials" | "sub" | "committed" | "ffc" | "gp" | "margin" | "variance" | "move";
type Col = { key: ColKey; label: string; full?: boolean; sort: (j: Job, f: Fin) => number | string; cell: (j: Job, f: Fin, s: OpsState) => ReactNode; total?: (t: Totals) => ReactNode };
type Totals = { contract: number; budget: number; vars: number; labour: number; materials: number; sub: number; committed: number; ffc: number; gp: number; margin: number; variance: number; move: number };

const K = ({ v, tone }: { v: number; tone?: "bad" | "ok" }) => (
  <span className={cls("ops-num", tone && "is-" + tone)} title={eur(v)}>
    {eurK(v)}
  </span>
);

function VarCell({ v }: { v: number }) {
  if (Math.abs(v) < 1) return <span className="ops-num ops-dim">€0</span>;
  const over = v < 0;
  return (
    <span className={cls("cst-var-cell", over ? "is-bad" : "is-ok")} title={`${over ? "Over budget by" : "Under budget by"} ${eur(Math.abs(v))}`}>
      <Ico d={over ? I.up : I.down} size={10} sw={2.6} />
      {eurK(Math.abs(v))} {over ? "over" : "under"}
    </span>
  );
}

const COLS: Col[] = [
  { key: "job", label: "Job", sort: (j) => j.id, cell: () => null },
  { key: "contract", label: "Contract value", sort: (_j, f) => f.contract, cell: (_j, f) => <K v={f.contract} />, total: (t) => <K v={t.contract} /> },
  { key: "budget", label: "Original budget", full: true, sort: (_j, f) => f.budgetOriginal, cell: (_j, f) => <K v={f.budgetOriginal} />, total: (t) => <K v={t.budget} /> },
  { key: "vars", label: "Approved variations", full: true, sort: (_j, f) => f.variationsApproved, cell: (_j, f) => (f.variationsApproved ? <K v={f.variationsApproved} /> : <span className="ops-dim">None</span>), total: (t) => <K v={t.vars} /> },
  { key: "labour", label: "Labour to date", full: true, sort: (_j, f) => f.actual.labour, cell: (_j, f) => <K v={f.actual.labour} />, total: (t) => <K v={t.labour} /> },
  { key: "materials", label: "Materials to date", full: true, sort: (_j, f) => f.actual.materials, cell: (_j, f) => <K v={f.actual.materials} />, total: (t) => <K v={t.materials} /> },
  { key: "sub", label: "Subcontract to date", full: true, sort: (_j, f) => f.actual.subcontract, cell: (_j, f) => <K v={f.actual.subcontract} />, total: (t) => <K v={t.sub} /> },
  { key: "committed", label: "Open commitments", full: true, sort: (_j, f) => f.committedTotal, cell: (_j, f) => (f.committedTotal ? <K v={f.committedTotal} /> : <span className="ops-dim">None</span>), total: (t) => <K v={t.committed} /> },
  { key: "ffc", label: "Forecast final cost", sort: (_j, f) => f.ffc, cell: (_j, f) => <K v={f.ffc} />, total: (t) => <K v={t.ffc} /> },
  { key: "gp", label: "Forecast GP", sort: (_j, f) => f.gp, cell: (_j, f) => <K v={f.gp} tone={f.gp < 0 ? "bad" : undefined} />, total: (t) => <K v={t.gp} tone={t.gp < 0 ? "bad" : undefined} /> },
  {
    key: "margin",
    label: "Margin",
    sort: (_j, f) => f.margin,
    cell: (_j, f) => {
      const slip = f.margin < f.budgetMargin - 0.02;
      return (
        <span className={cls("ops-num cst-margin", slip && "is-bad")} title={`Budgeted ${pct(f.budgetMargin)}`}>
          {slip && <Ico d={I.down} size={10} sw={2.6} />}
          {pct(f.margin)}
        </span>
      );
    },
    total: (t) => <span className="ops-num">{pct(t.margin)}</span>,
  },
  { key: "variance", label: "Budget variance", sort: (_j, f) => f.variance, cell: (_j, f) => <VarCell v={f.variance} />, total: (t) => <VarCell v={t.variance} /> },
  { key: "move", label: "Week on week", sort: (_j, f) => f.weekMove, cell: (_j, f) => <Move v={f.weekMove} compact={eurK} />, total: (t) => <Move v={t.move} compact={eurK} /> },
];

export default function JobCosting() {
  const s = useOps();
  const [mode, setMode] = useState<Mode>("summary");
  const [filter, setFilter] = useState<Filter>("all");
  const [dept, setDept] = useState("");
  const [cm, setCm] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: ColKey; dir: 1 | -1 }>({ k: "variance", dir: 1 });
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  useFocus("Costing", (f) => {
    if (f.filter === "over" || f.filter === "loss" || f.filter === "slip") setFilter(f.filter);
    if (f.id && s.jobs.some((j) => j.id === f.id)) {
      if (!f.filter) setFilter("all");
      setDept("");
      setCm("");
      setQ("");
      setSel(f.id);
      setOpen((p) => new Set(p).add(f.id!));
      if (mode === "full") setDrawerId(f.id);
      window.setTimeout(() => tableRef.current?.querySelector(`[data-job="${f.id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
    }
  });

  const active = activeJobs(s);
  const p = portfolio(s);
  const nOver = overBudget(s).length;
  const nLoss = lossMaking(s).length;
  const nSlip = active.filter((j) => healthOf(s, j).label === "Margin slipping").length;
  const cms = s.people.filter((x) => x.kind === "cm");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = active.filter((j) => {
      const f = fin(s, j);
      if (filter === "over" && f.variance >= 0) return false;
      if (filter === "loss" && f.gp >= 0) return false;
      if (filter === "slip" && healthOf(s, j).label !== "Margin slipping") return false;
      if (dept && j.dept !== dept) return false;
      if (cm && j.cm !== cm) return false;
      if (needle && !`${j.id} ${j.title} ${j.client} ${nameOf(s, j.cm)}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const col = COLS.find((c) => c.key === sort.k)!;
    return list.sort((a, b) => {
      const x = col.sort(a, fin(s, a)), y = col.sort(b, fin(s, b));
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [s, active, filter, dept, cm, q, sort]);

  // default selection: the job with the biggest overrun
  useEffect(() => {
    if (sel && s.jobs.some((j) => j.id === sel)) return;
    const worst = [...active].sort((a, b) => fin(s, a).variance - fin(s, b).variance)[0];
    if (worst) setSel(worst.id);
  }, [s, sel, active]);

  const totals = useMemo<Totals>(() => {
    const t = portfolio(s, rows);
    const sum = (fn: (f: Fin) => number) => rows.reduce((a, j) => a + fn(fin(s, j)), 0);
    return {
      contract: t.contract,
      budget: sum((f) => f.budgetOriginal),
      vars: sum((f) => f.variationsApproved),
      labour: sum((f) => f.actual.labour),
      materials: sum((f) => f.actual.materials),
      sub: sum((f) => f.actual.subcontract),
      committed: t.committed,
      ffc: t.ffc,
      gp: t.gp,
      margin: t.margin,
      variance: t.variance,
      move: t.move,
    };
  }, [s, rows]);

  const cols = COLS.filter((c) => mode === "full" || !c.full);
  const tpl = cols.map((c) => (c.key === "job" ? (mode === "full" ? "minmax(170px,1.7fr)" : "minmax(170px,2fr)") : mode === "full" ? "minmax(60px,1fr)" : "minmax(64px,1fr)")).join(" ");
  const pickRow = (id: string) => {
    setSel(id);
    if (mode === "full") setDrawerId(id);
  };
  const toggle = (id: string) =>
    setOpen((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const lc = s.sources.find((x) => x.id === "LiveCosts");
  const blip = s.sources.find((x) => x.id === "Blip");
  const week = isoWeek(s.today);
  const chips: { label: string; clear: () => void }[] = [];
  if (filter !== "all") chips.push({ label: { over: "Over budget", loss: "Loss-making", slip: "Margin slipping" }[filter], clear: () => setFilter("all") });
  if (dept) chips.push({ label: `Department: ${dept}`, clear: () => setDept("") });
  if (cm) chips.push({ label: `Manager: ${nameOf(s, cm)}`, clear: () => setCm("") });
  if (q.trim()) chips.push({ label: `Search: ${q.trim()}`, clear: () => setQ("") });

  return (
    <OpsPage
      className="cst-page"
      title="Job Costing"
      sub={`${active.length} live jobs. ${nOver} forecast over budget, ${nLoss} loss-making. The portfolio forecast has moved ${p.move >= 0 ? "+" : "-"}${eur(Math.abs(p.move))} since Monday's report.`}
      actions={
        <Btn
          variant="primary"
          icon={<Ico d={I.doc} size={14} />}
          onClick={() => {
            ops.logReport("costing", `Week ${week}`);
            toast(`Weekly costing report for week ${week} generated`);
            openOps("Reports", { id: "costing" });
          }}
        >
          Generate weekly report
        </Btn>
      }
      controls={
        <div className="cst-source" role="status">
          <span className="cst-source-dot" aria-hidden="true" />
          <span>
            <b>LiveCosts</b> connected. Last refreshed {relAge(s.lastImport)}, {fmtStamp(s.lastImport)}. {lc ? `${lc.records.toLocaleString("en-IE")} postings, ${lc.cadence.toLowerCase()}.` : ""}
          </span>
          {blip && (
            <span className="cst-source-sub">
              Blip hours {relAge(blip.lastRefresh)}, {fmtStamp(blip.lastRefresh)}.
            </span>
          )}
          <Btn size="sm" icon={<Ico d={I.refresh} size={13} />} onClick={() => setImporting(true)}>
            Import from LiveCosts
          </Btn>
        </div>
      }
    >
      <div className="ops-kpis cst-kpis" style={{ ["--n" as string]: 7 }}>
        <div>
          <small>Contract value</small>
          <b className="ops-num">{eur(p.contract)}</b>
          <span>{active.length} live jobs</span>
        </div>
        <div>
          <small>Revised budget</small>
          <b className="ops-num">{eur(p.budget)}</b>
          <span>Incl. approved variations</span>
        </div>
        <div>
          <small>Forecast final cost</small>
          <b className="ops-num">{eur(p.ffc)}</b>
          <Move v={p.move} suffix=" since Monday" />
        </div>
        <div>
          <small>Forecast gross profit</small>
          <b className={cls("ops-num", p.gp < 0 && "is-bad")}>{eur(p.gp)}</b>
          <span>{p.variance < 0 ? `${eur(-p.variance)} over budget overall` : `${eur(p.variance)} inside budget overall`}</span>
        </div>
        <div>
          <small>Forecast margin</small>
          <b className="ops-num">{pct(p.margin)}</b>
          <span>Budgeted {pct(p.contract ? (p.contract - p.budget) / p.contract : 0)}</span>
        </div>
        <button type="button" className={cls(filter === "over" && "is-on")} onClick={() => setFilter(filter === "over" ? "all" : "over")} aria-pressed={filter === "over"}>
          <small>Over budget</small>
          <b className={cls("ops-num", nOver > 0 && "is-bad")}>{nOver}</b>
          <span>Show them</span>
        </button>
        <button type="button" className={cls(filter === "loss" && "is-on")} onClick={() => setFilter(filter === "loss" ? "all" : "loss")} aria-pressed={filter === "loss"}>
          <small>Loss-making</small>
          <b className={cls("ops-num", nLoss > 0 && "is-bad")}>{nLoss}</b>
          <span>Show them</span>
        </button>
      </div>

      <div className="cst-bar">
        <Seg
          size="sm"
          label="Filter jobs"
          value={filter}
          onPick={(v) => setFilter(v as Filter)}
          items={[
            { id: "all", label: "All", count: active.length },
            { id: "over", label: "Over budget", count: nOver },
            { id: "loss", label: "Loss-making", count: nLoss },
            { id: "slip", label: "Margin slipping", count: nSlip },
          ]}
        />
        <Select value={dept} onChange={setDept} aria-label="Department" options={[{ value: "", label: "All departments" }, ...DEPTS]} />
        <Select value={cm} onChange={setCm} aria-label="Contracts manager" options={[{ value: "", label: "All managers" }, ...cms.map((x) => ({ value: x.id, label: x.name }))]} />
        <SearchField value={q} onChange={setQ} placeholder="Search job or client" />
        <div className="cst-bar-end">
          <Seg
            size="sm"
            label="Columns"
            value={mode}
            onPick={(v) => {
              setMode(v as Mode);
              setDrawerId(null);
            }}
            items={[
              { id: "summary", label: "Summary and analysis" },
              { id: "full", label: "Full cost build-up" },
            ]}
          />
        </div>
      </div>
      {chips.length > 0 && (
        <div className="cst-chips">
          {chips.map((c) => (
            <button key={c.label} type="button" className="cst-chip" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
              {c.label}
              <Ico d={I.x} size={11} sw={2.4} />
            </button>
          ))}
          <span className="ops-dim">
            {rows.length} of {active.length} jobs
          </span>
        </div>
      )}

      <div className={cls("cst-layout", mode === "full" && "is-full")}>
        <section className="ui-card is-flush cst-tablecard" aria-label="Portfolio cost table">
          <div className="cst-table" style={{ ["--cols" as string]: `26px ${tpl}` }} role="table" ref={tableRef}>
            <div className="cst-tr is-head" role="row">
              <span role="columnheader" />
              {cols.map((c) => (
                <span key={c.key} role="columnheader" className={cls(c.key !== "job" && "is-num")} aria-sort={sort.k === c.key ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
                  <button type="button" className={cls("ops-sort", sort.k === c.key && "is-on")} onClick={() => setSort((p0) => (p0.k === c.key ? { k: c.key, dir: (p0.dir * -1) as 1 | -1 } : { k: c.key, dir: c.key === "job" || c.key === "variance" || c.key === "margin" || c.key === "gp" ? 1 : -1 }))}>
                    {c.label}
                    <Ico d={sort.k === c.key ? (sort.dir === 1 ? I.up : I.down) : I.sort} size={10} sw={2.2} />
                  </button>
                </span>
              ))}
            </div>
            {rows.map((j, i) => {
              const f = fin(s, j);
              const h = healthOf(s, j);
              const isOpen = open.has(j.id);
              return (
                <Fragment key={j.id}>
                  <div
                    data-job={j.id}
                    role="row"
                    tabIndex={0}
                    aria-selected={sel === j.id}
                    className={cls("cst-tr", sel === j.id && "is-selected", isOpen && "is-open", "is-" + h.tone)}
                    style={{ ["--i" as string]: Math.min(i, 14) }}
                    onClick={() => pickRow(j.id)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === "Enter") pickRow(j.id);
                      if (e.key === " ") {
                        e.preventDefault();
                        toggle(j.id);
                      }
                    }}
                  >
                    <span role="cell">
                      <button
                        type="button"
                        className={cls("cst-exp-btn", isOpen && "is-open")}
                        aria-expanded={isOpen}
                        aria-label={`${isOpen ? "Hide" : "Show"} cost breakdown for ${j.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(j.id);
                        }}
                      >
                        <Ico d={I.down} size={12} sw={2.4} />
                      </button>
                    </span>
                    {cols.map((c) =>
                      c.key === "job" ? (
                        <span key="job" role="cell" className="cst-jobcell">
                          <span className="cst-jobtop">
                            <span className="cst-id">{j.id}</span>
                            {h.tone !== "ok" && <span className={cls("cst-flag", "is-" + h.tone)}>{h.label}</span>}
                          </span>
                          <b>{j.title}</b>
                          <small>{nameOf(s, j.cm)}</small>
                        </span>
                      ) : (
                        <span key={c.key} role="cell" className="is-num">
                          {c.cell(j, f, s)}
                        </span>
                      ),
                    )}
                  </div>
                  {isOpen && <Breakdown job={j} f={f} s={s} onAnalyse={() => (mode === "full" ? setDrawerId(j.id) : setSel(j.id))} />}
                </Fragment>
              );
            })}
            {!rows.length && <div className="ops-empty-row">No live jobs match these filters. Remove a filter chip above to widen the list.</div>}
            {rows.length > 0 && (
              <div className="cst-tr is-total" role="row">
                <span role="cell" />
                {cols.map((c) =>
                  c.key === "job" ? (
                    <span key="job" role="cell" className="cst-jobcell">
                      <b>Total, {rows.length} jobs</b>
                      <small>{rows.length === active.length ? "Whole portfolio" : "Jobs shown"}</small>
                    </span>
                  ) : (
                    <span key={c.key} role="cell" className="is-num">
                      {c.total?.(totals)}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>
          <p className="cst-foot">
            Forecast final cost = actual postings + open commitments + estimate to complete. A delivered order moves from committed to actual, so nothing is counted twice. Figures in thousands; hover for exact values, or open a row.
          </p>
        </section>
        {mode === "summary" && (
          <aside className="cst-side" aria-label="Selected job analysis">
            {sel ? <Analysis jobId={sel} /> : <p className="ops-dim">Pick a job to see its analysis.</p>}
          </aside>
        )}
      </div>

      <Drawer open={!!drawerId} onClose={() => setDrawerId(null)} title={drawerId ? `${drawerId} financial analysis` : ""} width={600}>
        {drawerId && <Analysis jobId={drawerId} compact />}
      </Drawer>
      <ImportDrawer open={importing} onClose={() => setImporting(false)} />
    </OpsPage>
  );
}

function Breakdown({ job, f, s, onAnalyse }: { job: Job; f: Fin; s: OpsState; onAnalyse: () => void }) {
  const pending = job.variations.filter((v) => v.status === "Pending");
  return (
    <div className="cst-exp" role="row">
      <div className="cst-exp-grid" role="cell">
        <div className="cst-exp-row is-head">
          <span>Cost type</span>
          <span>Budget</span>
          <span>Actual</span>
          <span>Committed</span>
          <span>To complete</span>
          <span>Forecast</span>
          <span>Variance</span>
        </div>
        {KINDS.map((k) => {
          const v = f.budgetSplit[k] - f.forecast[k];
          return (
            <div key={k} className="cst-exp-row">
              <span>{KIND_LABEL[k]}</span>
              <span className="ops-num">{eur(f.budgetSplit[k])}</span>
              <span className="ops-num">{eur(f.actual[k])}</span>
              <span className="ops-num">{eur(f.committed[k])}</span>
              <span className="ops-num">{eur(f.etc[k])}</span>
              <span className="ops-num">{eur(f.forecast[k])}</span>
              <span>
                <VarExact v={v} />
              </span>
            </div>
          );
        })}
        <div className="cst-exp-row is-total">
          <span>Total</span>
          <span className="ops-num">{eur(f.budget)}</span>
          <span className="ops-num">{eur(f.actualTotal)}</span>
          <span className="ops-num">{eur(f.committedTotal)}</span>
          <span className="ops-num">{eur(f.etc.labour + f.etc.materials + f.etc.subcontract)}</span>
          <span className="ops-num">{eur(f.ffc)}</span>
          <span>
            <VarExact v={f.variance} />
          </span>
        </div>
      </div>
      <div className="cst-exp-side" role="cell">
        <div>
          <small>Contract {eur(f.contract)}, forecast GP {eur(f.gp)}, margin {pct(f.margin)}</small>
        </div>
        {pending.length ? (
          pending.map((v) => (
            <div key={v.id} className="cst-exp-var">
              <Chip tone="warn">Pending</Chip>
              <span>
                {v.id} {v.title}, {eur(v.value)}
              </span>
            </div>
          ))
        ) : (
          <small className="ops-dim">No pending variations.</small>
        )}
        {job.recovery && <small className="cst-exp-rec">Recovery plan requested: {job.recovery}</small>}
        <div className="ops-row">
          <Btn size="sm" variant="primary" onClick={onAnalyse}>
            Analyse
          </Btn>
          <Btn size="sm" onClick={() => openOps("Jobs", { id: job.id })}>
            Open job
          </Btn>
        </div>
      </div>
    </div>
  );
}

function VarExact({ v }: { v: number }) {
  if (Math.abs(v) < 1) return <span className="ops-num ops-dim">€0</span>;
  return (
    <span className={cls("cst-var-cell", v < 0 ? "is-bad" : "is-ok")}>
      <Ico d={v < 0 ? I.up : I.down} size={10} sw={2.6} />
      {eur(Math.abs(v))} {v < 0 ? "over" : "under"}
    </span>
  );
}
