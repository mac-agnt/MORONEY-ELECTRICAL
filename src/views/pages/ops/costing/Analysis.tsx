/* The selected job's financial analysis: headline numbers, cost by type, the cause in plain English,
   the weekly comparison, the source postings, the forecast and variations, and the recovery plan. */

import { useMemo, useState } from "react";
import { Btn, Chip, Seg, Tabs } from "../../../../components/ui";
import { ops, toast, useOps } from "../../../../ops/store";
import { openOps } from "../../../../ops/nav";
import { KINDS, KIND_LABEL, fin, nameOf } from "../../../../ops/calc";
import { eur, fmtDate, fmtStamp, pct, signedEur } from "../../../../ops/time";
import type { CostKind, Job, OpsState } from "../../../../ops/types";
import { CostBar, Field, HealthChip, I, Ico, Input, Legend, Select, TextArea, Who, cls, downloadCSV, peopleOptions } from "../kit";
import { causeOf, explain, isUnusual, nextThursday, weeklyPostings } from "./model";

type Tab = "analysis" | "txns" | "forecast" | "recovery";

export function Analysis({ jobId, compact }: { jobId: string; compact?: boolean }) {
  const s = useOps();
  const job = s.jobs.find((j) => j.id === jobId);
  const [tab, setTab] = useState<Tab>("analysis");
  if (!job) return null;
  const f = fin(s, job);
  const nTx = s.txns.filter((t) => t.jobId === job.id).length;
  return (
    <div className={cls("cst-an", compact && "is-compact")}>
      <header className="cst-an-head">
        <div className="cst-an-title">
          <span className="cst-id">{job.id}</span>
          <h3>{job.title}</h3>
          <p>
            {job.client}. {job.dept}, {job.region}.
          </p>
        </div>
        <div className="ops-row">
          <HealthChip s={s} job={job} />
          <Btn size="sm" icon={<Ico d={I.arrow} size={13} />} onClick={() => openOps("Jobs", { id: job.id })}>
            Open job
          </Btn>
        </div>
      </header>
      <div className="cst-an-cm">
        <Who id={job.cm} sub="Contracts manager" size={26} />
        {job.recovery && <Chip tone="accent">Recovery plan requested</Chip>}
      </div>
      <div className="cst-head-nums">
        <Num label="Contract value" v={f.contract} note={f.variationsApproved ? `incl. ${eur(f.variationsApproved)} approved variations` : "No approved variations"} />
        <Num label="Revised budget" v={f.budget} note={`Original ${eur(f.budgetOriginal)}`} />
        <Num label="Forecast final cost" v={f.ffc} note={<Move v={f.weekMove} suffix=" since Monday" />} />
        <Num label="Forecast gross profit" v={f.gp} tone={f.gp < 0 ? "bad" : undefined} note={`Budgeted ${eur(f.contract - f.budget)}`} />
        <div className="cst-num">
          <small>Forecast margin</small>
          <b className={cls("ops-num", f.margin < f.budgetMargin - 0.02 && "is-bad")}>{pct(f.margin)}</b>
          <span>Budgeted {pct(f.budgetMargin)}</span>
        </div>
        <div className="cst-num">
          <small>Budget variance</small>
          <b className={cls("ops-num", f.variance < 0 ? "is-bad" : "is-ok")}>{eur(Math.abs(f.variance))}</b>
          <span>{f.variance < 0 ? "Forecast overrun" : "Forecast saving"}</span>
        </div>
      </div>
      <p className="cst-equation">
        Actual <b>{eur(f.actualTotal)}</b> + committed <b>{eur(f.committedTotal)}</b> + to complete <b>{eur(f.etc.labour + f.etc.materials + f.etc.subcontract)}</b> = forecast <b>{eur(f.ffc)}</b>
      </p>
      <Tabs
        label="Analysis sections"
        value={tab}
        onPick={(v) => setTab(v as Tab)}
        items={[
          { id: "analysis", label: "Cause" },
          { id: "txns", label: "Transactions", count: nTx },
          { id: "forecast", label: "Forecast" },
          { id: "recovery", label: "Recovery plan", count: job.recovery ? "1" : "" },
        ]}
      />
      <div className="cst-an-body" key={job.id + tab}>
        {tab === "analysis" && <Cause job={job} s={s} />}
        {tab === "txns" && <Txns job={job} s={s} />}
        {tab === "forecast" && <Forecast job={job} s={s} />}
        {tab === "recovery" && <Recovery job={job} s={s} />}
      </div>
    </div>
  );
}

function Num({ label, v, note, tone }: { label: string; v: number; note?: React.ReactNode; tone?: "bad" }) {
  return (
    <div className="cst-num">
      <small>{label}</small>
      <b className={cls("ops-num", tone && "is-" + tone)}>{eur(v)}</b>
      {note && <span>{note}</span>}
    </div>
  );
}

/** A week-on-week move: sign, arrow and tone together, so it reads without colour. */
export function Move({ v, suffix = "", compact }: { v: number; suffix?: string; compact?: (n: number) => string }) {
  if (Math.abs(v) < 1) return <span className="cst-move is-flat">No change{suffix}</span>;
  const up = v > 0;
  return (
    <span className={cls("cst-move", up ? "is-bad" : "is-ok")} title={`${up ? "Cost up" : "Cost down"} ${eur(Math.abs(v))}${suffix}`}>
      <Ico d={up ? I.up : I.down} size={11} sw={2.4} />
      {compact ? (up ? "+" : "-") + compact(Math.abs(v)) : signedEur(v)}
      {suffix}
    </span>
  );
}

/* ── cause ─────────────────────────────────────────────────────────── */

function Cause({ job, s }: { job: Job; s: OpsState }) {
  const f = fin(s, job);
  const max = Math.max(...KINDS.map((k) => Math.max(f.forecast[k], f.budgetSplit[k])));
  const lines = explain(s, job);
  const weeks = weeklyPostings(s, job.id, 6);
  const wMax = Math.max(1, ...weeks.map((w) => w.total));
  const thisW = weeks[weeks.length - 1];
  const lastW = weeks[weeks.length - 2];
  return (
    <div className="ops-stack">
      <div className="cst-kinds">
        {KINDS.map((k) => {
          const over = f.forecast[k] - f.budgetSplit[k];
          return (
            <div key={k} className="cst-kind">
              <div className="cst-kind-top">
                <b>{KIND_LABEL[k]}</b>
                <span className="ops-num">
                  {eur(f.forecast[k])} <small>of {eur(f.budgetSplit[k])}</small>
                </span>
                <span className={cls("ops-num cst-kind-var", over > 0 ? "is-bad" : "is-ok")}>
                  {over > 0 ? "+" : over < 0 ? "-" : ""}
                  {eur(Math.abs(over))} {over > 0 ? "over" : "under"}
                </span>
              </div>
              <CostBar actual={f.actual[k]} committed={f.committed[k]} etc={f.etc[k]} budget={f.budgetSplit[k]} max={max} />
            </div>
          );
        })}
        <Legend items={[{ label: "Actual", cls: "is-actual" }, { label: "Committed", cls: "is-committed" }, { label: "To complete", cls: "is-etc" }, { label: "Budget", cls: "is-budget" }]} />
      </div>
      <div className="cst-cause">
        <h4>What is driving it</h4>
        <ul>
          {lines.map((l, i) => (
            <li key={i} className={"is-" + l.tone}>
              {l.text}
            </li>
          ))}
        </ul>
      </div>
      <div className="cst-week">
        <h4>Week on week</h4>
        <div className="cst-week-ffc">
          <div>
            <small>Forecast at Monday's report</small>
            <b className="ops-num">{eur(f.lastWeekFfc)}</b>
          </div>
          <div>
            <small>Forecast now</small>
            <b className="ops-num">{eur(f.ffc)}</b>
          </div>
          <div>
            <small>Moved</small>
            <Move v={f.weekMove} />
          </div>
        </div>
        <div className="cst-wtable" role="table" aria-label="Postings by week">
          <div className="cst-wrow is-head" role="row">
            <span role="columnheader">Postings</span>
            {KINDS.map((k) => (
              <span key={k} role="columnheader">
                {KIND_LABEL[k]}
              </span>
            ))}
            <span role="columnheader">Total</span>
          </div>
          {[lastW, thisW].map((w, i) => (
            <div key={w.week} className="cst-wrow" role="row">
              <span role="cell">{i ? "This week" : "Last week"} (W{w.week})</span>
              {KINDS.map((k) => (
                <span key={k} role="cell" className="ops-num">
                  {eur(w[k])}
                </span>
              ))}
              <span role="cell" className="ops-num">
                {eur(w.total)}
              </span>
            </div>
          ))}
          <div className="cst-wrow is-delta" role="row">
            <span role="cell">Change</span>
            {KINDS.map((k) => (
              <span key={k} role="cell">
                <Move v={thisW[k] - lastW[k]} />
              </span>
            ))}
            <span role="cell">
              <Move v={thisW.total - lastW.total} />
            </span>
          </div>
        </div>
        {thisW.total === 0 && <p className="cst-note">Nothing posted to this job yet in week {thisW.week}. LiveCosts posts nightly.{Math.abs(f.weekMove) >= 1 ? " The move since Monday comes from re-estimated costs to complete." : ""}</p>}
        <div className="cst-wbars" aria-label="Postings over six weeks">
          {weeks.map((w) => (
            <div key={w.week} title={`Week ${w.week}: ${eur(w.total)}`}>
              <span className="cst-wstack" style={{ transform: `scaleY(${w.total / wMax})` }}>
                {KINDS.map((k) => (
                  <i key={k} className={"is-" + k} style={{ flexGrow: w[k] }} />
                ))}
              </span>
              <small>W{w.week}</small>
            </div>
          ))}
        </div>
        <Legend items={[{ label: "Labour", cls: "cst-lg-labour" }, { label: "Materials", cls: "cst-lg-materials" }, { label: "Subcontract", cls: "cst-lg-subcontract" }]} />
      </div>
    </div>
  );
}

/* ── transactions ──────────────────────────────────────────────────── */

function Txns({ job, s }: { job: Job; s: OpsState }) {
  const all = s.txns.filter((t) => t.jobId === job.id);
  const [kind, setKind] = useState<"all" | CostKind>("all");
  const [week, setWeek] = useState("all");
  const [src, setSrc] = useState("all");
  const [unusualOnly, setUnusualOnly] = useState(false);
  const [sort, setSort] = useState<{ k: "date" | "amount"; dir: 1 | -1 }>({ k: "date", dir: -1 });
  const [more, setMore] = useState(false);
  const weeks = [...new Set(all.map((t) => t.week))].sort((a, b) => b - a);
  const rows = useMemo(
    () =>
      all
        .filter((t) => (kind === "all" || t.kind === kind) && (week === "all" || String(t.week) === week) && (src === "all" || t.source === src) && (!unusualOnly || isUnusual(t)))
        .sort((a, b) => (sort.k === "date" ? a.date.localeCompare(b.date) || a.id.localeCompare(b.id) : a.amount - b.amount) * sort.dir),
    [all, kind, week, src, unusualOnly, sort],
  );
  const shown = more ? rows : rows.slice(0, 14);
  const sum = rows.reduce((a, t) => a + t.amount, 0);
  const nUnusual = all.filter(isUnusual).length;
  const head = (k: "date" | "amount", label: string) => (
    <button type="button" className={cls("ops-sort", sort.k === k && "is-on")} onClick={() => setSort((p) => (p.k === k ? { k, dir: (p.dir * -1) as 1 | -1 } : { k, dir: -1 }))}>
      {label}
      <Ico d={sort.k === k ? (sort.dir === 1 ? I.up : I.down) : I.sort} size={11} sw={2.2} />
    </button>
  );
  return (
    <div className="ops-stack">
      <div className="cst-txf">
        <Seg size="sm" label="Cost type" value={kind} onPick={(v) => setKind(v as "all" | CostKind)} items={[{ id: "all", label: "All" }, ...KINDS.map((k) => ({ id: k, label: KIND_LABEL[k] }))]} />
        <Select value={week} onChange={setWeek} aria-label="Week" options={[{ value: "all", label: "All weeks" }, ...weeks.map((w) => ({ value: String(w), label: `Week ${w}` }))]} />
        <Select value={src} onChange={setSrc} aria-label="Source" options={[{ value: "all", label: "All sources" }, "LiveCosts", "Blip", "Pulse"]} />
        <Btn size="sm" on={unusualOnly} aria-pressed={unusualOnly} onClick={() => setUnusualOnly((v) => !v)}>
          Non-routine ({nUnusual})
        </Btn>
      </div>
      <div className="cst-tx" role="table" aria-label={`Postings for ${job.id}`}>
        <div className="cst-txrow is-head" role="row">
          <span role="columnheader">{head("date", "Date")}</span>
          <span role="columnheader">Posting</span>
          <span role="columnheader">Source</span>
          <span role="columnheader" className="is-num">
            {head("amount", "Amount")}
          </span>
        </div>
        {shown.map((t) => (
          <div key={t.id} className={cls("cst-txrow", isUnusual(t) && "is-unusual")} role="row">
            <span role="cell" className="ops-date">
              {fmtDate(t.date)}
            </span>
            <span role="cell" className="ops-cell2">
              <b>{t.desc}</b>
              <small>
                {KIND_LABEL[t.kind]}, {t.ref}
                {t.hours ? `, ${t.hours} h` : ""}
                {isUnusual(t) ? `. ${causeOf(t)}` : ""}
              </small>
            </span>
            <span role="cell">
              <Chip tone={t.source === "Blip" ? "info" : t.source === "Pulse" ? "accent" : "neutral"}>{t.source}</Chip>
            </span>
            <span role="cell" className="ops-num is-num">
              {eur(t.amount)}
            </span>
          </div>
        ))}
        {!rows.length && <div className="ops-empty-row">No postings match these filters.</div>}
      </div>
      <div className="ops-row cst-txfoot">
        <span className="ops-dim">
          {rows.length} posting{rows.length === 1 ? "" : "s"}, {eur(sum)}
        </span>
        {rows.length > 14 && (
          <Btn size="sm" variant="ghost" onClick={() => setMore((v) => !v)}>
            {more ? "Show fewer" : `Show all ${rows.length}`}
          </Btn>
        )}
        <Btn
          size="sm"
          icon={<Ico d={I.download} size={13} />}
          onClick={() => {
            downloadCSV(
              `${job.id}-postings`,
              ["Date", "Job", "Type", "Description", "Source", "Reference", "Hours", "Amount (EUR)", "Non-routine"],
              rows.map((t) => [fmtDate(t.date), t.jobId, KIND_LABEL[t.kind], t.desc, t.source, t.ref, t.hours || "", t.amount, isUnusual(t) ? causeOf(t) : ""]),
            );
            toast(`Exported ${rows.length} postings for ${job.id}`);
          }}
        >
          Export CSV
        </Btn>
      </div>
    </div>
  );
}

/* ── forecast: estimate to complete and variations ─────────────────── */

function Forecast({ job, s }: { job: Job; s: OpsState }) {
  const f = fin(s, job);
  const [vals, setVals] = useState<Record<CostKind, string>>({ labour: String(f.etc.labour), materials: String(f.etc.materials), subcontract: String(f.etc.subcontract) });
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [varConfirm, setVarConfirm] = useState<string | null>(null);
  const parsed = KINDS.reduce((a, k) => ({ ...a, [k]: Number(vals[k].replace(/[€,\s]/g, "")) }), {} as Record<CostKind, number>);
  const changed = KINDS.filter((k) => !isNaN(parsed[k]) && Math.round(parsed[k]) !== f.etc[k]);
  const preview = useMemo(() => {
    if (!changed.length || KINDS.some((k) => isNaN(parsed[k]) || parsed[k] < 0)) return null;
    const c: OpsState = structuredClone(s);
    const cj = c.jobs.find((x) => x.id === job.id)!;
    for (const k of KINDS) cj.etc[k] = Math.round(parsed[k]);
    return fin(c, job.id);
  }, [s, job.id, vals]);

  const review = () => {
    if (KINDS.some((k) => isNaN(parsed[k]) || parsed[k] < 0)) return setErr("Each estimate must be a number of euro, zero or more.");
    if (!changed.length) return setErr("Nothing has changed yet.");
    setErr(null);
    setConfirm(true);
  };
  const save = () => {
    for (const k of changed) ops.setEtc(job.id, k, parsed[k]);
    toast(`Estimate to complete updated on ${job.id}: forecast now ${eur(preview?.ffc || f.ffc)}`);
    setConfirm(false);
  };
  const varPreview = (vid: string) => {
    const c: OpsState = structuredClone(s);
    const v = c.jobs.find((x) => x.id === job.id)!.variations.find((x) => x.id === vid);
    if (v) v.status = "Approved";
    return fin(c, job.id);
  };
  return (
    <div className="ops-stack">
      <div className="cst-etc">
        <h4>Estimate to complete</h4>
        <p className="cst-note">Set by {nameOf(s, job.cm)}. Postings from LiveCosts burn it down, so only a change here or a posting above the estimate moves the forecast.</p>
        {KINDS.map((k) => (
          <div key={k} className="cst-etc-row">
            <Field label={KIND_LABEL[k]} hint={`Actual ${eur(f.actual[k])}, committed ${eur(f.committed[k])}, budget ${eur(f.budgetSplit[k])}`}>
              <Input
                inputMode="numeric"
                value={vals[k]}
                onChange={(e) => {
                  setVals((p) => ({ ...p, [k]: e.target.value }));
                  setConfirm(false);
                }}
              />
            </Field>
            <span className="ops-num cst-etc-ffc">
              <small>Forecast</small>
              {eur(f.actual[k] + f.committed[k] + (isNaN(parsed[k]) ? f.etc[k] : Math.round(parsed[k])))}
            </span>
          </div>
        ))}
        {err && <span className="ops-field-error">{err}</span>}
        {confirm && preview && (
          <div className="cst-confirm" role="alert">
            Save {changed.map((k) => KIND_LABEL[k].toLowerCase()).join(", ")}? Forecast final cost moves from {eur(f.ffc)} to <b>{eur(preview.ffc)}</b>, gross profit to <b>{eur(preview.gp)}</b> and margin to <b>{pct(preview.margin)}</b>.
          </div>
        )}
        <div className="ops-form-actions">
          {confirm ? (
            <>
              <Btn variant="ghost" onClick={() => setConfirm(false)}>
                Back
              </Btn>
              <Btn variant="primary" onClick={save}>
                Confirm and save
              </Btn>
            </>
          ) : (
            <>
              <Btn variant="ghost" onClick={() => setVals({ labour: String(f.etc.labour), materials: String(f.etc.materials), subcontract: String(f.etc.subcontract) })} disabled={!changed.length}>
                Reset
              </Btn>
              <Btn variant="primary" onClick={review} disabled={!changed.length}>
                Review change
              </Btn>
            </>
          )}
        </div>
      </div>
      <div className="cst-vars">
        <h4>Variations</h4>
        {job.variations.length ? (
          job.variations.map((v) => {
            const after = v.status === "Pending" && varConfirm === v.id ? varPreview(v.id) : null;
            return (
              <div key={v.id} className="cst-var">
                <div className="cst-var-top">
                  <b>{v.id}</b>
                  <span>{v.title}</span>
                  <span className="ops-num">{eur(v.value)}</span>
                  <Chip tone={v.status === "Approved" ? "ok" : "warn"}>{v.status}</Chip>
                </div>
                <small className="ops-dim">
                  Value {eur(v.value)}, cost budget {eur(v.budget)}.
                </small>
                {v.status === "Pending" &&
                  (after ? (
                    <div className="cst-confirm" role="alert">
                      Approve {v.id}? Contract value goes from {eur(fin(s, job).contract)} to <b>{eur(after.contract)}</b>, forecast gross profit to <b>{eur(after.gp)}</b> and margin to <b>{pct(after.margin)}</b>.
                      <div className="ops-row is-end">
                        <Btn size="sm" variant="ghost" onClick={() => setVarConfirm(null)}>
                          Back
                        </Btn>
                        <Btn
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            ops.approveVariation(job.id, v.id);
                            setVarConfirm(null);
                          }}
                        >
                          Confirm approval
                        </Btn>
                      </div>
                    </div>
                  ) : (
                    <Btn size="sm" variant="primary" onClick={() => setVarConfirm(v.id)}>
                      Approve variation
                    </Btn>
                  ))}
              </div>
            );
          })
        ) : (
          <p className="ops-dim">No variations on this job.</p>
        )}
      </div>
    </div>
  );
}

/* ── recovery plan ─────────────────────────────────────────────────── */

function Recovery({ job, s }: { job: Job; s: OpsState }) {
  const f = fin(s, job);
  const acts = s.actions.filter((a) => a.ref?.kind === "job" && a.ref.id === job.id && a.title.startsWith("Recovery plan"));
  const worst = KINDS.map((k) => ({ k, over: f.forecast[k] - f.budgetSplit[k] })).filter((x) => x.over > 0).sort((a, b) => b.over - a.over);
  const suggestion = f.variance < 0 ? `recover the ${eur(-f.variance)} overrun${worst.length ? `, starting with ${worst.map((w) => `${KIND_LABEL[w.k].toLowerCase()} (+${eur(w.over)})`).join(" and ")}` : ""}` : "protect the forecast margin";
  const [owner, setOwner] = useState(job.cm);
  const [due, setDue] = useState(nextThursday(s.today));
  const [note, setNote] = useState(suggestion);
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [done, setDone] = useState<string | null>(null);
  const submit = () => {
    const e = { note: note.trim().length < 10 ? "Say what the plan must cover." : null, due: !due ? "Pick a due date." : due < s.today ? "The due date cannot be in the past." : null, owner: owner ? null : "Choose an owner." };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    const aid = ops.requestRecovery(job.id, owner, due, note.trim());
    setDone(aid);
  };
  return (
    <div className="ops-stack">
      {(done || acts.length > 0) && (
        <div className="cst-recovered">
          <h4>
            <Ico d={I.check} size={14} />
            {done ? `${done} raised for Thursday's contracts meeting` : "Recovery plan already requested"}
          </h4>
          {acts.map((a) => (
            <div key={a.id} className="cst-act">
              <span className="cst-id">{a.id}</span>
              <span className="ops-cell2">
                <b>{a.title}</b>
                <small>
                  {nameOf(s, a.owner)}, due {fmtDate(a.due)}. Raised {fmtDate(a.raisedOn)} by {nameOf(s, a.raisedBy)}. {a.history.length ? `Last: ${a.history[a.history.length - 1].text}, ${fmtStamp(a.history[a.history.length - 1].at)}.` : ""}
                </small>
              </span>
              <Chip tone={a.status === "Open" ? (a.due < s.today ? "bad" : "warn") : "ok"}>{a.status === "Open" ? (a.due < s.today ? "Overdue" : "Open") : "Done"}</Chip>
            </div>
          ))}
          <Btn size="sm" variant="primary" icon={<Ico d={I.calendar} size={13} />} onClick={() => openOps("Reports", { tab: "meeting" })}>
            Open Thursday meeting
          </Btn>
        </div>
      )}
      <div className="cst-etc">
        <h4>{acts.length || done ? "Request a revised plan" : "Request a recovery plan"}</h4>
        <p className="cst-note">This adds an action to Thursday's contracts meeting and records it on the job. Nothing is emailed.</p>
        <div className="ops-form">
          <Field label="Owner" error={err.owner}>
            <Select value={owner} onChange={setOwner} options={peopleOptions(s, ["cm", "director", "finance"])} />
          </Field>
          <Field label="Due" error={err.due} hint={due === nextThursday(s.today) ? "Thursday's contracts meeting" : undefined}>
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
          <div className="is-wide">
            <Field label="What the plan must cover" error={err.note}>
              <TextArea value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
        </div>
        <div className="ops-form-actions">
          <Btn variant="primary" onClick={submit}>
            Request recovery plan
          </Btn>
        </div>
      </div>
    </div>
  );
}
