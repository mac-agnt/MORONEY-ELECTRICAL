/* Estimating and tenders: a deadline-led pipeline, the outcomes register and the Thursday estimating
   meeting, all reading the one tender register in the ops store. */

import { useMemo, useState, type DragEvent } from "react";
import { Btn, Card, Chip, Empty, SearchField, Seg } from "../../../components/ui";
import { OPEN_TENDER, awaitingOutcome, nameOf, tenderFlags, winRate } from "../../../ops/calc";
import { openOps, useFocus } from "../../../ops/nav";
import { ops, toast, useOps } from "../../../ops/store";
import { daysBetween, eur, eurK, fmtDate, fmtDay, pct } from "../../../ops/time";
import type { OpsState, Tender, TenderStage } from "../../../ops/types";
import { I, Ico, Money, OpsPage, RefLink, Table, Who, cls, downloadCSV, h, printDoc, type Col } from "./kit";
import TenderDrawer from "./tenders/TenderDrawer";
import {
  DECIDED,
  OUTCOME_TONE,
  PIPE,
  decidedTenders,
  dueWithin,
  flagTone,
  flagged,
  isPreSubmit,
  liveTenders,
  nextStep,
  nextThursday,
  overdueFollowUps,
  pipeSort,
  timing,
  type Section,
} from "./tenders/model";
import "../../../styles/ops-tenders.css";

type Tab = "pipeline" | "register" | "thursday";
const FILTERS: Record<string, { label: string; test: (s: OpsState, t: Tender) => boolean }> = {
  awaiting: { label: "Awaiting a decision", test: (_s, t) => t.stage === "Awaiting Decision" },
  conflict: { label: "Conflicting information", test: (_s, t) => !!t.conflict },
  flags: { label: "Needs attention", test: (s, t) => tenderFlags(s, t).length > 0 },
  due14: { label: "Deadline in the next 14 days", test: (s, t) => isPreSubmit(t) && t.deadline >= s.today && daysBetween(s.today, t.deadline) <= 14 },
};

export default function Tenders() {
  const s = useOps();
  const [tab, setTab] = useState<Tab>("pipeline");
  const [filter, setFilter] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string; section: Section } | null>(null);

  useFocus("Tenders", (f) => {
    if (f.tab === "thursday" || f.tab === "register" || f.tab === "pipeline") setTab(f.tab);
    if (f.filter && FILTERS[f.filter]) {
      setFilter(f.filter);
      if (!f.tab) setTab("pipeline");
    }
    if (f.id && s.tenders.some((t) => t.id === f.id)) {
      const t = s.tenders.find((x) => x.id === f.id)!;
      setOpen({ id: f.id, section: nextStep(s, t).section });
    }
  });

  const live = liveTenders(s);
  const awaiting = awaitingOutcome(s);
  const decided = s.tenders.filter((t) => t.stage === "Won" || t.stage === "Lost");
  const won = decided.filter((t) => t.stage === "Won").length;
  const att = flagged(s);
  const overdueOutcomes = awaiting.filter((t) => tenderFlags(s, t).includes("Outcome overdue")).length;
  const due14 = dueWithin(s, 14);
  const openT = (t: Tender, section: Section = null) => setOpen({ id: t.id, section });

  const exportCsv = () =>
    downloadCSV(
      `moroney-tender-register-${s.today}`,
      ["Tender", "Project", "Main contractor", "Estimator", "Value (EUR)", "Deadline", "Submitted", "Stage", "Successful contractor", "Winning price (EUR)", "Evidence source", "Last verified", "Flags", "Job"],
      s.tenders.map((t) => [t.id, t.project, t.contractor, nameOf(s, t.estimator), t.value, fmtDate(t.deadline), fmtDate(t.submitted), t.stage, t.winner || "", t.winningPrice || "", t.evidence[0]?.source || "", fmtDate(t.lastVerified), tenderFlags(s, t).join("; "), t.jobId || ""]),
    );

  return (
    <OpsPage
      className="tn-page"
      title="Estimating & Tenders"
      sub={`${live.length} live tenders worth ${eurK(live.reduce((a, t) => a + t.value, 0))}, ${awaiting.length} awaiting a decision, ${att.length} needing attention. Won ${won} of ${decided.length} decided (${pct(winRate(s), 0)}).`}
      actions={
        <Btn variant="secondary" onClick={exportCsv} icon={<Ico d={I.download} size={14} />}>
          Export register
        </Btn>
      }
      controls={
        <>
          <Seg
            label="View"
            value={tab}
            onPick={(v) => setTab(v as Tab)}
            items={[
              { id: "pipeline", label: "Pipeline", count: live.length },
              { id: "register", label: "Outcomes register", count: decidedTenders(s).length },
              { id: "thursday", label: "Thursday meeting" },
            ]}
          />
          {filter && tab === "pipeline" && (
            <button type="button" className="tn-filter" onClick={() => setFilter(null)} aria-label={`Remove filter: ${FILTERS[filter].label}`}>
              {FILTERS[filter].label}
              <Ico d={I.x} size={12} sw={2.2} />
            </button>
          )}
        </>
      }
    >
      {tab !== "thursday" && (
        <div className="ops-kpis tn-kpis" style={{ ["--n" as string]: 5 }}>
          <button type="button" onClick={() => { setTab("pipeline"); setFilter(null); }}>
            <Kpi label="Live pipeline" value={eurK(live.reduce((a, t) => a + t.value, 0))} note={`${live.length} tenders from enquiry to decision`} />
          </button>
          <button type="button" onClick={() => { setTab("pipeline"); setFilter("awaiting"); }}>
            <Kpi label="Awaiting a decision" value={String(awaiting.length)} note={overdueOutcomes ? `${overdueOutcomes} past 30 days with no outcome` : "All within 30 days"} tone={overdueOutcomes ? "bad" : undefined} />
          </button>
          <button type="button" onClick={() => { setTab("pipeline"); setFilter("conflict"); }}>
            <Kpi label="Conflicting records" value={String(s.tenders.filter((t) => t.conflict).length)} note="Sources disagree on the outcome" tone={s.tenders.some((t) => t.conflict) ? "bad" : "ok"} />
          </button>
          <button type="button" onClick={() => { setTab("pipeline"); setFilter("due14"); }}>
            <Kpi label="Deadlines, next 14 days" value={String(due14.length)} note={due14[0] ? `Next: ${due14[0].id} on ${fmtDate(due14[0].deadline)}` : "Nothing due"} />
          </button>
          <button type="button" onClick={() => setTab("register")}>
            <Kpi label="Win rate" value={pct(winRate(s), 0)} note={`${won} won, ${decided.length - won} lost`} />
          </button>
        </div>
      )}

      {tab !== "thursday" && <Attention s={s} items={att} onOpen={openT} />}

      {tab === "pipeline" && <Pipeline s={s} filter={filter} onOpen={openT} />}
      {tab === "register" && <Register s={s} onOpen={openT} />}
      {tab === "thursday" && <Thursday s={s} onOpen={openT} />}

      <TenderDrawer id={open?.id || null} section={open?.section || null} onClose={() => setOpen(null)} />
    </OpsPage>
  );
}

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "bad" | "ok" }) {
  return (
    <span className="tn-kpi">
      <small>{label}</small>
      <b className={cls(tone && "is-" + tone)}>{value}</b>
      <em>{note}</em>
    </span>
  );
}

/* ── needs attention ──────────────────────────────────────────────── */

function Attention({ s, items, onOpen }: { s: OpsState; items: { t: Tender; f: string[] }[]; onOpen: (t: Tender, sec?: Section) => void }) {
  if (!items.length)
    return (
      <div className="tn-clear">
        <Ico d={I.check} size={15} />
        Every tender has a current, verified record. Nothing needs attention.
      </div>
    );
  return (
    <section className="tn-attn" aria-label="Needs attention">
      <div className="tn-attn-head">
        <h2>Needs attention</h2>
        <span>{items.length} tender{items.length === 1 ? "" : "s"} with a missing or conflicting record</span>
      </div>
      <div className="tn-attn-row">
        {items.slice(0, 6).map(({ t, f }, i) => {
          const step = nextStep(s, t);
          return (
            <article key={t.id} className={cls("tn-attn-card", f.some((x) => flagTone(x) === "bad") && "is-bad")} style={{ ["--i" as string]: i }}>
              <button type="button" className="tn-attn-main" onClick={() => onOpen(t)}>
                <span className="tn-id">{t.id}</span>
                <b>{t.project}</b>
                <small>
                  {t.contractor} · {nameOf(s, t.estimator)}
                </small>
              </button>
              <div className="tn-flags">
                {f.slice(0, 2).map((x) => (
                  <Chip key={x} tone={flagTone(x)}>{x}</Chip>
                ))}
                {f.length > 2 && <Chip>+{f.length - 2}</Chip>}
              </div>
              <Btn size="sm" variant={i === 0 ? "primary" : "secondary"} onClick={() => onOpen(t, step.section)}>
                {step.label}
              </Btn>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ── pipeline ─────────────────────────────────────────────────────── */

function Pipeline({ s, filter, onOpen }: { s: OpsState; filter: string | null; onOpen: (t: Tender, sec?: Section) => void }) {
  const [over, setOver] = useState<TenderStage | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const rows = liveTenders(s).filter((t) => !filter || FILTERS[filter].test(s, t));
  const drop = (e: DragEvent, st: TenderStage) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData("text/plain") || drag;
    const t = s.tenders.find((x) => x.id === id);
    if (t && t.stage !== st) {
      ops.setTenderStage(t.id, st);
      toast(`${t.id} moved to ${st}`);
    }
    setDrag(null);
  };
  const recent = decidedTenders(s)
    .filter((t) => t.lastVerified)
    .sort((a, b) => (b.lastVerified || "").localeCompare(a.lastVerified || ""))
    .slice(0, 5);
  const estimators = s.people.filter((p) => p.kind === "estimator");

  return (
    <>
      <div className="tn-sechead">
        <h2>Pipeline</h2>
        <span>Soonest deadline first before submission; longest wait first after it. Drag a card to move its stage, or open it and use Stage.</span>
      </div>
      <div className="ops-board tn-board">
        {PIPE.map((st) => {
          const list = rows.filter((t) => t.stage === st).sort((a, b) => pipeSort(a).localeCompare(pipeSort(b)));
          const value = list.reduce((a, t) => a + t.value, 0);
          return (
            <div
              key={st}
              className={cls("ops-col tn-col", over === st && "is-over")}
              onDragOver={(e) => {
                e.preventDefault();
                if (over !== st) setOver(st);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
              }}
              onDrop={(e) => drop(e, st)}
            >
              <div className="ops-col-head">
                {st}
                <span>
                  {list.length}
                  {value ? ` · ${eurK(value)}` : ""}
                </span>
              </div>
              {list.map((t) => {
                const tm = timing(s, t);
                const f = tenderFlags(s, t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={cls("ops-card tn-card", drag === t.id && "is-drag", f.some((x) => flagTone(x) === "bad") && "is-bad")}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", t.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDrag(t.id);
                    }}
                    onDragEnd={() => {
                      setDrag(null);
                      setOver(null);
                    }}
                    onClick={() => onOpen(t)}
                  >
                    <span className="tn-card-top">
                      <span className="tn-id">{t.id}</span>
                      <span className="ops-num">{t.value ? eurK(t.value) : "Not priced"}</span>
                    </span>
                    <b>{t.project}</b>
                    <small>{t.contractor}</small>
                    <span className={cls("tn-when", tm.tone && "is-" + tm.tone)}>
                      <Ico d={I.clock} size={12} />
                      {tm.text}
                    </span>
                    {f.length > 0 && (
                      <span className="tn-flags">
                        {f.slice(0, 2).map((x) => (
                          <Chip key={x} tone={flagTone(x)}>{x}</Chip>
                        ))}
                      </span>
                    )}
                    <span className="tn-card-foot">
                      <Who id={t.estimator} size={18} />
                    </span>
                  </button>
                );
              })}
              {!list.length && <div className="tn-col-empty">{filter ? "None match the filter" : "Nothing at this stage"}</div>}
            </div>
          );
        })}
      </div>

      <div className="tn-below">
        <Card title="Latest outcomes" meta="Recorded in the register, most recently verified first" pad={false}>
          <ul className="tn-list">
            {recent.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => onOpen(t)}>
                  <Chip tone={OUTCOME_TONE[t.stage]} dot>{t.stage}</Chip>
                  <span className="tn-list-main">
                    <b>{t.id} {t.project}</b>
                    <small>
                      {t.stage === "Won" ? `Ours at ${eur(t.winningPrice || t.value)}` : t.stage === "Lost" ? `${t.winner || "Unknown"}${t.winningPrice ? ` at ${eur(t.winningPrice)}` : ""}, ours ${eur(t.value)}` : "Withdrawn"}
                    </small>
                  </span>
                  <span className="ops-date ops-muted">{fmtDate(t.lastVerified)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Estimators" meta="What each estimator is carrying this week">
          <div className="tn-est-grid">
            {estimators.map((p) => {
              const mine = liveTenders(s).filter((t) => t.estimator === p.id);
              const pricing = mine.filter(isPreSubmit);
              const waiting = mine.filter((t) => OPEN_TENDER.includes(t.stage));
              const late = overdueFollowUps(s).filter((t) => t.followUp!.owner === p.id);
              return (
                <div key={p.id} className="tn-est">
                  <Who id={p.id} sub={p.role} />
                  <dl>
                    <dt>Pricing</dt>
                    <dd>{pricing.length} <small>{eurK(pricing.reduce((a, t) => a + t.value, 0))}</small></dd>
                    <dt>Awaiting outcome</dt>
                    <dd>{waiting.length} <small>{eurK(waiting.reduce((a, t) => a + t.value, 0))}</small></dd>
                    <dt>Follow-ups overdue</dt>
                    <dd className={cls(late.length > 0 && "ops-bad")}>{late.length}</dd>
                  </dl>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}

/* ── outcomes register ────────────────────────────────────────────── */

function Register({ s, onOpen }: { s: OpsState; onOpen: (t: Tender, sec?: Section) => void }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<string>("all");
  const all = decidedTenders(s);
  const rows = all.filter((t) => (only === "all" || t.stage === only) && (!q || `${t.id} ${t.project} ${t.contractor} ${t.winner || ""}`.toLowerCase().includes(q.toLowerCase())));
  const lost = all.filter((t) => t.stage === "Lost" && t.winningPrice && t.value);
  const gap = lost.length ? lost.reduce((a, t) => a + (t.value - t.winningPrice!) / t.value, 0) / lost.length : 0;
  const wonValue = all.filter((t) => t.stage === "Won").reduce((a, t) => a + (t.winningPrice || t.value), 0);
  const competitors = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of all) if (t.stage === "Lost" && t.winner) m.set(t.winner, (m.get(t.winner) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const cols: Col<Tender>[] = [
    { key: "t", label: "Tender", w: "minmax(220px,2.2fr)", sort: (t) => t.id, render: (t) => <span className="ops-cell2"><b>{t.id} {t.project}</b><small>{t.region} · {t.sector}</small></span> },
    { key: "c", label: "Main contractor", w: "minmax(120px,1.2fr)", sort: (t) => t.contractor, render: (t) => t.contractor },
    { key: "e", label: "Estimator", w: "minmax(120px,1.1fr)", sort: (t) => nameOf(s, t.estimator), render: (t) => <Who id={t.estimator} size={20} /> },
    { key: "v", label: "Our price", w: "minmax(90px,.9fr)", num: true, sort: (t) => t.value, render: (t) => <Money v={t.value} /> },
    { key: "o", label: "Outcome", w: "minmax(96px,.8fr)", sort: (t) => t.stage, render: (t) => <span className="ops-row"><Chip tone={OUTCOME_TONE[t.stage]} dot>{t.stage}</Chip></span> },
    { key: "w", label: "Successful contractor", w: "minmax(140px,1.3fr)", sort: (t) => t.winner || "", render: (t) => (t.winner ? t.winner : <span className="ops-bad">Not recorded</span>) },
    {
      key: "p",
      label: "Winning price",
      w: "minmax(110px,1fr)",
      num: true,
      sort: (t) => t.winningPrice || 0,
      render: (t) =>
        t.winningPrice ? (
          <span className="ops-cell2 tn-right">
            <b className="ops-num">{eur(t.winningPrice)}</b>
            {t.stage === "Lost" && t.value > 0 && <small>{pct((t.value - t.winningPrice) / t.value, 1)} under ours</small>}
          </span>
        ) : (
          <span className="ops-muted">Not known</span>
        ),
    },
    {
      key: "ev",
      label: "Evidence, last verified",
      w: "minmax(120px,1.1fr)",
      sort: (t) => t.lastVerified || "",
      render: (t) => (
        <span className="ops-cell2">
          <b>{t.evidence[0]?.source || "None"}</b>
          <small>{t.lastVerified === s.today ? "Verified today" : t.lastVerified ? fmtDate(t.lastVerified) : "Never verified"}</small>
        </span>
      ),
    },
    {
      key: "j",
      label: "Job",
      w: "minmax(96px,.8fr)",
      render: (t) =>
        t.jobId ? (
          <RefLink r={{ kind: "job", id: t.jobId }} />
        ) : t.stage === "Won" ? (
          <Btn size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); onOpen(t, "convert"); }}>
            Create job
          </Btn>
        ) : (
          <span className="ops-muted">None</span>
        ),
    },
  ];

  return (
    <>
      <div className="tn-reg-sum">
        <div>
          <small>Won value</small>
          <b className="ops-num">{eur(wonValue)}</b>
        </div>
        <div>
          <small>Average gap to the winner on losses</small>
          <b className="ops-num">{lost.length ? pct(gap, 1) : "No data"}</b>
        </div>
        <div>
          <small>Lost most often to</small>
          <b>{competitors[0] ? `${competitors[0][0]} (${competitors[0][1]})` : "No losses recorded"}</b>
        </div>
        <div>
          <small>Awaiting a decision, not in this register</small>
          <b className="ops-num">{awaitingOutcome(s).length}</b>
        </div>
      </div>
      <Card
        pad={false}
        title="Outcomes register"
        meta="Every decided tender with who won, at what price and the evidence behind it. Select a row to open its record."
        actions={
          <div className="ops-row">
            <SearchField value={q} onChange={setQ} placeholder="Search tenders or contractors" />
            <Seg size="sm" label="Outcome" value={only} onPick={setOnly} items={[{ id: "all", label: "All" }, ...DECIDED.map((d) => ({ id: d, label: d, count: all.filter((t) => t.stage === d).length }))]} />
          </div>
        }
      >
        <Table cols={cols} rows={rows} rowKey={(t) => t.id} onRow={(t) => onOpen(t)} initialSort={{ key: "ev", dir: -1 }} empty="No decided tenders match." />
      </Card>
    </>
  );
}

/* ── Thursday estimating meeting ──────────────────────────────────── */

function Thursday({ s, onOpen }: { s: OpsState; onOpen: (t: Tender, sec?: Section) => void }) {
  const thu = nextThursday(s.today);
  const sched = s.schedules.find((x) => x.report === "estimating");
  const awaiting = awaitingOutcome(s).sort((a, b) => (a.submitted || "").localeCompare(b.submitted || ""));
  const conflicts = s.tenders.filter((t) => t.conflict);
  const fus = overdueFollowUps(s);
  const due = dueWithin(s, 14);
  const recent = decidedTenders(s).filter((t) => t.lastVerified && daysBetween(t.lastVerified, s.today) <= 30);
  const acts = s.actions.filter((a) => a.meeting === "estimating" && a.status === "Open");
  const total = awaiting.length + conflicts.length + fus.length + due.length + recent.length + acts.length;

  const print = () => {
    const sec = (title: string, rows: string[]) => `<h2>${h(title)}</h2>${rows.length ? `<table><tbody>${rows.join("")}</tbody></table>` : "<p>Nothing to bring.</p>"}`;
    const tr = (t: Tender, extra: string) => `<tr><td>${h(t.id)}</td><td>${h(t.project)}<br><span class="meta">${h(t.contractor)}</span></td><td>${h(nameOf(s, t.estimator))}</td><td class="n">${h(eur(t.value))}</td><td>${h(extra)}</td></tr>`;
    const ok = printDoc(
      `Estimating meeting, ${fmtDate(thu)}`,
      `<p class="meta">Agenda built from the tender register on ${h(fmtDate(s.today))}. ${total} items.</p>` +
        sec("Conflicting records", conflicts.map((t) => tr(t, t.conflict || ""))) +
        sec("Awaiting a decision", awaiting.map((t) => tr(t, timing(s, t).text))) +
        sec("Overdue follow-ups", fus.map((t) => tr(t, `${nameOf(s, t.followUp!.owner)}: ${t.followUp!.note}, due ${fmtDate(t.followUp!.due)}`))) +
        sec("Deadlines in the next 14 days", due.map((t) => tr(t, `Due ${fmtDate(t.deadline)}`))) +
        sec("Outcomes in the last 30 days", recent.map((t) => tr(t, `${t.stage}${t.winner ? `, ${t.winner}` : ""}`))) +
        sec("Open estimating actions", acts.map((a) => `<tr><td>${h(a.id)}</td><td>${h(a.title)}</td><td>${h(nameOf(s, a.owner))}</td><td>Due ${h(fmtDate(a.due))}</td></tr>`)),
    );
    if (!ok) toast("Allow pop-ups to print the agenda", "warn");
  };

  return (
    <>
      <div className="tn-meet-head">
        <div>
          <h2>Estimating meeting, {thu === s.today ? "today" : fmtDay(thu)} {sched ? `at ${sched.time}` : ""}</h2>
          <p>
            {total} items from the register, each with the one thing to do. Attendees: {sched ? sched.recipients.map((r) => nameOf(s, r)).join(", ") : "Sean, Fiona and Eamon"}.
          </p>
        </div>
        <div className="ops-row">
          <Btn variant="secondary" onClick={print} icon={<Ico d={I.print} size={14} />}>
            Print agenda
          </Btn>
          <Btn variant="primary" onClick={() => openOps("Reports", { tab: "meeting", id: "estimating" })} icon={<Ico d={I.play} size={13} />}>
            Open in meeting mode
          </Btn>
        </div>
      </div>

      <div className="tn-meet">
        <MeetList title="Conflicting records" note="Settle these first: the register cannot be trusted until they are." items={conflicts} empty="No tender has conflicting notes." render={(t) => ({ line: t.conflict || "", action: "Check correspondence", section: "mail" })} s={s} onOpen={onOpen} tone="bad" />
        <MeetList title="Awaiting a decision" note="Oldest submission first. Over 30 days is overdue." items={awaiting} empty="Nothing is waiting on a main contractor." render={(t) => ({ line: `${timing(s, t).text}. Last verified ${t.lastVerified ? fmtDate(t.lastVerified) : "never"}.`, action: "Verify outcome", section: "verify" })} s={s} onOpen={onOpen} />
        <MeetList title="Overdue follow-ups" note="Promised checks that did not happen." items={fus} empty="No follow-up is overdue." render={(t) => ({ line: `${nameOf(s, t.followUp!.owner)}: ${t.followUp!.note}. Due ${fmtDate(t.followUp!.due)}.`, action: "Follow up", section: "follow" })} s={s} onOpen={onOpen} tone="bad" />
        <MeetList title="Deadlines in the next 14 days" note="Agree who prices what and by when." items={due} empty="No submission deadline in the next two weeks." render={(t) => ({ line: `${timing(s, t).text}. ${t.value ? `Working figure ${eur(t.value)}.` : "Not priced yet."}`, action: "Open", section: null })} s={s} onOpen={onOpen} />
        <MeetList title="Outcomes in the last 30 days" note="Won work needs a job and a contracts manager." items={recent} empty="No outcomes recorded in the last 30 days." render={(t) => ({ line: t.stage === "Won" ? `Won at ${eur(t.winningPrice || t.value)}${t.jobId ? `, job ${t.jobId}` : ", no job created"}.` : `${t.stage}${t.winner ? ` to ${t.winner}` : ""}${t.winningPrice ? ` at ${eur(t.winningPrice)}` : ""}.`, action: t.stage === "Won" && !t.jobId ? "Create job" : "Open", section: t.stage === "Won" && !t.jobId ? "convert" : null })} s={s} onOpen={onOpen} />
        <Card title="Open estimating actions" meta="Carried until someone closes them" pad={false} className="tn-meet-card">
          {acts.length ? (
            <ul className="tn-list">
              {acts.map((a) => {
                const t = a.ref?.kind === "tender" ? s.tenders.find((x) => x.id === a.ref!.id) : undefined;
                return (
                  <li key={a.id}>
                    <div className="tn-meet-row">
                      <span className="tn-list-main">
                        <b>{a.id} {a.title}</b>
                        <small>
                          {nameOf(s, a.owner)}, due {fmtDate(a.due)}
                          {a.carried ? `, carried ${a.carried} time${a.carried === 1 ? "" : "s"}` : ""}
                        </small>
                      </span>
                      {a.due < s.today && <Chip tone="bad">Overdue</Chip>}
                      {t ? (
                        <Btn size="sm" variant="secondary" onClick={() => onOpen(t, nextStep(s, t).section)}>
                          Open {t.id}
                        </Btn>
                      ) : (
                        <Btn size="sm" variant="secondary" onClick={() => openOps("Reports", { tab: "meeting", id: "estimating" })}>
                          Review
                        </Btn>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No open actions" sub="Everything raised at earlier meetings is closed." />
          )}
        </Card>
      </div>
    </>
  );
}

function MeetList({ title, note, items, empty, render, s, onOpen, tone }: { title: string; note: string; items: Tender[]; empty: string; render: (t: Tender) => { line: string; action: string; section: Section }; s: OpsState; onOpen: (t: Tender, sec?: Section) => void; tone?: "bad" }) {
  return (
    <Card
      pad={false}
      className={cls("tn-meet-card", tone && items.length > 0 && "is-" + tone)}
      title={
        <>
          {title} <span className="tn-count">{items.length}</span>
        </>
      }
      meta={note}
    >
      {items.length ? (
        <ul className="tn-list">
          {items.map((t) => {
            const r = render(t);
            return (
              <li key={t.id}>
                <div className="tn-meet-row">
                  <button type="button" className="tn-list-main tn-link" onClick={() => onOpen(t)}>
                    <b>{t.id} {t.project}</b>
                    <small>{r.line}</small>
                    <small className="tn-who">
                      {t.contractor} · {nameOf(s, t.estimator)}
                    </small>
                  </button>
                  <Btn size="sm" variant="secondary" onClick={() => onOpen(t, r.section)}>
                    {r.action}
                  </Btn>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="tn-empty">{empty}</p>
      )}
    </Card>
  );
}

