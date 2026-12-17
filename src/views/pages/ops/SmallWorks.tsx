/* Small Works & Maintenance: Marie-Claire's service coordination workspace. A prioritised queue on
   the left, the selected ticket on the right with its route to done, the one next step, plain-English
   questions to ask and the full history. Every change goes through the ops store. */

import { useMemo, useState, type ReactNode } from "react";
import { Avatar, Btn, Check, Chip, Menu, SearchField, Seg, type MenuItem, type Tone } from "../../../components/ui";
import { actorId, mutate, ops, toast, useOps } from "../../../ops/store";
import { openOps, useFocus } from "../../../ops/nav";
import { firstName, isRepeat, nameOf, ticketAge, ticketCost, ticketQuestions } from "../../../ops/calc";
import { addDays, daysBetween, eur, fmtDate, fmtDay, fmtStamp, weekday } from "../../../ops/time";
import type { MaterialReq, Note, OpsState, PartNeed, Ticket, TicketStatus } from "../../../ops/types";
import { D, Field, I, Ico, Input, OpsPage, RefLink, Select, TextArea, Who, cls, downloadCSV, peopleOptions } from "./kit";
import { GroupField, PhotoPick, Steps, type Step } from "./smallworks/shared";
import "../../../styles/ops-smallworks.css";

/* ── what each ticket needs ──────────────────────────────────────────── */

const PRE_ORDER: MaterialReq["stage"][] = ["Requested", "Sourcing", "Quotation Received", "Awaiting Approval"];
const IN_HAND: MaterialReq["stage"][] = ["Delivered", "Installed"];
const SUPPLIERS = ["Nore Electrical Wholesale", "Leinster Cable and Supply", "Southeast Switchgear", "Lumen Lighting Distribution"];

type Flag = "repeat" | "parts" | "stale" | "ready" | "verify";
type Filter = "all" | Flag;
const FLAG_LABEL: Record<Flag, string> = {
  repeat: "Repeat visit",
  parts: "Missing materials",
  stale: "Overdue update",
  ready: "Ready to book",
  verify: "Awaiting verification",
};
const FLAG_TONE: Record<Flag, Tone> = { repeat: "bad", parts: "bad", stale: "warn", ready: "ok", verify: "info" };
const FILTER_LABEL: Record<Filter, string> = {
  all: "All open",
  repeat: "Repeat visits",
  parts: "Missing materials",
  stale: "Overdue updates",
  ready: "Ready to book",
  verify: "Awaiting verification",
};
const STATUS_TONE: Record<TicketStatus, Tone> = {
  New: "neutral",
  Assigned: "info",
  "Awaiting parts": "bad",
  "Ready to book": "ok",
  "Return visit booked": "accent",
  "Awaiting verification": "warn",
  Completed: "ok",
};

const reqOf = (s: OpsState, p: PartNeed) => (p.reqId ? s.materials.find((m) => m.id === p.reqId) : undefined);
const quietDays = (s: OpsState, t: Ticket) => daysBetween(t.lastUpdate, s.today);

function flagsOf(s: OpsState, t: Ticket): Flag[] {
  if (t.status === "Completed") return [];
  const f: Flag[] = [];
  if (isRepeat(t)) f.push("repeat");
  if (t.parts.some((p) => { const r = reqOf(s, p); return !r || PRE_ORDER.includes(r.stage); })) f.push("parts");
  if (quietDays(s, t) > s.staleDays) f.push("stale");
  if (t.status === "Ready to book") f.push("ready");
  if (t.status === "Awaiting verification") f.push("verify");
  return f;
}

type NextKind = "assign" | "raise" | "chase" | "book" | "repair" | "verify" | "done";
interface Next {
  kind: NextKind;
  label: string;
  why: string;
  partIndex?: number;
  reqId?: string;
}

/** The one next step for a ticket, in the order the work has to happen. */
function nextStep(s: OpsState, t: Ticket): Next {
  if (t.status === "Completed") return { kind: "done", label: "Completed", why: `Verified by ${nameOf(s, t.verifiedBy)}. Nothing left to do.` };
  if (t.status === "Awaiting verification") return { kind: "verify", label: "Verify completion", why: "The repair is recorded. A supervisor checks the readings and photos before the ticket closes." };
  if (!t.electrician) return { kind: "assign", label: "Assign electrician", why: "Nobody is assigned yet." };
  const pi = t.parts.findIndex((p) => !p.reqId);
  if (pi > -1) return { kind: "raise", label: "Raise parts request", why: `The ${t.parts[pi].item.toLowerCase()} is identified but nobody has asked purchasing for it.`, partIndex: pi };
  const waiting = t.parts.map((p) => reqOf(s, p)).find((r): r is MaterialReq => !!r && (PRE_ORDER.includes(r.stage) || r.stage === "Ordered"));
  if (waiting)
    return {
      kind: "chase",
      label: `Open ${waiting.id} in Purchasing`,
      why: waiting.stage === "Ordered" ? `On order (${waiting.po}) with ${waiting.supplier}, due ${fmtDate(waiting.expected)}. Book the return visit once it arrives.` : `${waiting.id} is at "${waiting.stage}". Purchasing needs to approve and place the order.`,
      reqId: waiting.id,
    };
  if (t.status === "Return visit booked" && t.nextVisit) return { kind: "repair", label: "Record repair", why: `Visit booked for ${fmtDay(t.nextVisit)} with ${nameOf(s, t.electrician)}. Record the repair and a photo when it is done.` };
  return {
    kind: "book",
    label: t.visits.length ? "Book return visit" : "Book first visit",
    why: t.status === "Ready to book" ? "The parts are in. Book the return visit and confirm access with the customer." : "No visit is booked yet.",
  };
}

const PRI_W = { P1: 300, P2: 200, P3: 100 };
const FLAG_W: Record<Flag, number> = { repeat: 80, parts: 70, ready: 60, stale: 40, verify: 30 };

interface Row {
  t: Ticket;
  flags: Flag[];
  next: Next;
  age: number;
  quiet: number;
  score: number;
}

function rowsOf(s: OpsState): Row[] {
  return s.tickets.map((t) => {
    const flags = flagsOf(s, t);
    const age = ticketAge(s, t);
    return { t, flags, next: nextStep(s, t), age, quiet: quietDays(s, t), score: PRI_W[t.priority] + flags.reduce((a, f) => a + FLAG_W[f], 0) + Math.min(age, 40) };
  });
}

/** The route a ticket takes to closed, with the parts steps only when parts are involved. */
function routeOf(s: OpsState, t: Ticket): Step[] {
  const reqs = t.parts.map((p) => reqOf(s, p));
  const steps: Step[] = [{ label: "Assigned", done: !!t.electrician, note: t.electrician ? firstName(s, t.electrician) : undefined }];
  if (t.parts.length) {
    const first = reqs[0];
    steps.push({ label: "Part requested", done: reqs.every(Boolean), note: first?.id });
    steps.push({ label: "Ordered", done: reqs.every((r) => r && (r.stage === "Ordered" || IN_HAND.includes(r.stage))), note: first?.po });
    steps.push({ label: "Delivered", done: reqs.every((r) => r && IN_HAND.includes(r.stage)), note: first?.deliveredOn ? fmtDate(first.deliveredOn).slice(0, 5) : first?.expected && first.stage === "Ordered" ? "due " + fmtDate(first.expected).slice(0, 5) : undefined });
  }
  const booked = ["Return visit booked", "Awaiting verification", "Completed"].includes(t.status);
  steps.push({ label: t.visits.length ? `Visit ${t.visits.length + (t.status === "Awaiting verification" || t.status === "Completed" ? 0 : 1)} booked` : "Visit booked", done: booked, note: t.nextVisit ? fmtDate(t.nextVisit).slice(0, 5) : undefined });
  steps.push({ label: "Repair recorded", done: t.status === "Awaiting verification" || t.status === "Completed" });
  steps.push({ label: "Verified", done: t.status === "Completed", note: t.verifiedBy ? firstName(s, t.verifiedBy) : undefined });
  return steps;
}

/** Next working day from a date (skips Sunday). */
const nextWorkDay = (iso: string) => {
  const d = addDays(iso, 1);
  return weekday(d) === 6 ? addDays(d, 1) : d;
};

/* ── page ────────────────────────────────────────────────────────────── */

export default function SmallWorks() {
  const s = useOps();
  const rows = useMemo(() => rowsOf(s), [s]);
  const open = rows.filter((r) => r.t.status !== "Completed");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<"urgency" | "age">("urgency");
  const [q, setQ] = useState("");
  const [showDone, setShowDone] = useState(false);
  const [sel, setSel] = useState<string | null>(() => [...open].sort((a, b) => b.score - a.score)[0]?.t.id || null);

  useFocus("SmallWorks", (f) => {
    const valid: Filter[] = ["all", "repeat", "parts", "stale", "ready", "verify"];
    let nf: Filter = filter;
    if (f.filter && valid.includes(f.filter as Filter)) nf = f.filter as Filter;
    if (f.id) {
      const r = rows.find((x) => x.t.id === f.id);
      if (r) {
        setSel(r.t.id);
        if (r.t.status === "Completed") setShowDone(true);
        else if (nf !== "all" && !r.flags.includes(nf as Flag)) nf = "all";
      }
    }
    setFilter(nf);
    setQ("");
  });

  const count = (f: Flag) => open.filter((r) => r.flags.includes(f)).length;
  const needle = q.trim().toLowerCase();
  const match = (r: Row) => !needle || [r.t.id, r.t.customer, r.t.site, r.t.asset, r.t.fault, nameOf(s, r.t.electrician)].join(" ").toLowerCase().includes(needle);
  const shown = open.filter((r) => (filter === "all" || r.flags.includes(filter)) && match(r));
  const byUrgency = (a: Row, b: Row) => b.score - a.score;
  const byAge = (a: Row, b: Row) => b.age - a.age;
  const now = shown.filter((r) => r.flags.length > 0 || r.t.priority === "P1").sort(byUrgency);
  const inHand = shown.filter((r) => !(r.flags.length > 0 || r.t.priority === "P1")).sort(byUrgency);
  const done = rows.filter((r) => r.t.status === "Completed" && match(r)).sort((a, b) => b.t.lastUpdate.localeCompare(a.t.lastUpdate));
  const selected = rows.find((r) => r.t.id === sel) || null;

  const exportCsv = () =>
    downloadCSV(
      `moroney-small-works-${s.today}`,
      ["Ticket", "Priority", "Status", "Customer", "Site", "Asset", "Fault", "Electrician", "Visits", "Days open", "Next step", "Flags", "Cost so far (EUR)"],
      [...open].sort(byUrgency).map((r) => [r.t.id, r.t.priority, r.t.status, r.t.customer, r.t.site, r.t.asset, r.t.fault, nameOf(s, r.t.electrician), r.t.visits.length, r.age, r.next.label, r.flags.map((f) => FLAG_LABEL[f]).join("; "), ticketCost(s, r.t).total]),
    );

  const sub = `${open.length} open tickets. ${count("repeat")} repeat visits, ${count("parts")} waiting on parts not yet ordered, ${count("ready")} ready to book, ${count("verify")} awaiting verification.`;

  return (
    <OpsPage
      title="Small Works & Maintenance"
      sub={sub}
      className="sw-page"
      actions={
        <>
          <Btn icon={<Ico d={I.download} />} onClick={exportCsv}>
            Export queue
          </Btn>
          <Btn icon={<Ico d={I.doc} />} onClick={() => openOps("Reports", { id: "smallworks" })}>
            Small works report
          </Btn>
        </>
      }
      controls={
        <>
          <Seg
            label="Filter the queue"
            value={filter}
            onPick={(v) => setFilter(v as Filter)}
            items={[
              { id: "all", label: "All open", count: open.length },
              { id: "repeat", label: "Repeat visits", count: count("repeat") },
              { id: "parts", label: "Missing materials", count: count("parts") },
              { id: "stale", label: "Overdue updates", count: count("stale") },
              { id: "ready", label: "Ready to book", count: count("ready") },
              { id: "verify", label: "Awaiting verification", count: count("verify") },
            ]}
          />
        </>
      }
    >
      <div className="ops-split is-wide-side sw-split">
        <section className="ui-card is-flush sw-queue" aria-label="Work queue">
          <div className="sw-queue-head">
            <div className="sw-queue-title">
              <h3>Work queue</h3>
              <span>{sort === "urgency" ? "Most urgent first: priority, repeat visits, missing parts, then age" : "Oldest tickets first"}</span>
            </div>
            <div className="sw-queue-tools">
              <SearchField value={q} onChange={setQ} placeholder="Customer, asset, ticket" />
              <Seg size="sm" label="Sort the queue" value={sort} onPick={(v) => setSort(v as "urgency" | "age")} items={[{ id: "urgency", label: "Urgency" }, { id: "age", label: "Age" }]} />
            </div>
          </div>
          {(filter !== "all" || needle) && (
            <div className="sw-active">
              {filter !== "all" && (
                <button type="button" className="sw-active-chip" onClick={() => setFilter("all")} aria-label={`Remove filter ${FILTER_LABEL[filter]}`}>
                  Showing {FILTER_LABEL[filter].toLowerCase()}
                  <Ico d={I.x} size={12} sw={2.2} />
                </button>
              )}
              {needle && (
                <button type="button" className="sw-active-chip" onClick={() => setQ("")} aria-label="Clear search">
                  Matching "{q.trim()}"
                  <Ico d={I.x} size={12} sw={2.2} />
                </button>
              )}
              <span className="sw-active-n">{shown.length} of {open.length} open</span>
            </div>
          )}

          {sort === "urgency" ? (
            <>
              <QueueGroup title="Needs action" meta={`${now.length} tickets`} rows={now} sel={sel} onPick={setSel} s={s} />
              <QueueGroup title="In hand" meta={`${inHand.length} tickets, nothing overdue`} rows={inHand} sel={sel} onPick={setSel} s={s} />
            </>
          ) : (
            <QueueGroup title="By age" meta={`${shown.length} tickets`} rows={[...shown].sort(byAge)} sel={sel} onPick={setSel} s={s} />
          )}
          {!shown.length && <div className="sw-empty">No open tickets match. {filter !== "all" ? "Clear the filter to see the whole queue." : ""}</div>}

          <div className="sw-done">
            <button type="button" className="sw-done-toggle" aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}>
              <Ico d={showDone ? I.up : I.down} size={13} sw={2} />
              Completed and verified
              <span>{done.length}</span>
            </button>
            {showDone && <QueueGroup rows={done} sel={sel} onPick={setSel} s={s} />}
          </div>
        </section>

        <div className="sw-panel-wrap">{selected ? <TicketPanel key={selected.t.id} s={s} row={selected} /> : <div className="ui-card sw-none">Pick a ticket from the queue to see its history and next step.</div>}</div>
      </div>
    </OpsPage>
  );
}

function QueueGroup({ title, meta, rows, sel, onPick, s }: { title?: string; meta?: string; rows: Row[]; sel: string | null; onPick: (id: string) => void; s: OpsState }) {
  if (!rows.length) return null;
  return (
    <div className="sw-group">
      {title && (
        <div className="sw-group-head">
          <b>{title}</b>
          <span>{meta}</span>
        </div>
      )}
      <ul className="sw-list">
        {rows.map((r, i) => (
          <li key={r.t.id} style={{ ["--i" as string]: Math.min(i, 12) }}>
            <button type="button" className={cls("sw-row", sel === r.t.id && "is-on", r.t.status === "Completed" && "is-done")} onClick={() => onPick(r.t.id)} aria-pressed={sel === r.t.id}>
              <span className={"sw-pri is-" + r.t.priority}>{r.t.priority}</span>
              <span className="sw-row-main">
                <span className="sw-row-top">
                  <b>{r.t.id}</b>
                  <span>{r.t.customer}</span>
                </span>
                <span className="sw-row-fault">{r.t.fault}</span>
                {r.flags.length > 0 && (
                  <span className="sw-row-flags">
                    {r.flags.map((f) => (
                      <Chip key={f} tone={FLAG_TONE[f]}>
                        {f === "repeat" ? `Visit ${r.t.visits.length + 1}` : f === "stale" ? `${r.quiet} days quiet` : FLAG_LABEL[f]}
                      </Chip>
                    ))}
                  </span>
                )}
              </span>
              <span className="sw-row-side">
                <span className={cls("sw-row-next", r.next.kind === "done" && "is-done")}>{r.next.kind === "chase" ? "With purchasing" : r.next.label}</span>
                <span className="sw-row-meta">
                  {r.t.electrician ? <Avatar name={nameOf(s, r.t.electrician)} size={18} /> : <span className="sw-row-none">Unassigned</span>}
                  {r.age} days open
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── the selected ticket ─────────────────────────────────────────────── */

type Mode = null | "assign" | "book" | "repair" | "verify" | "part" | "note";

function TicketPanel({ s, row }: { s: OpsState; row: Row }) {
  const { t, next, flags } = row;
  const [mode, setMode] = useState<Mode>(null);
  const cost = ticketCost(s, t);
  const questions = ticketQuestions(s, t);
  const linkedQa = s.quality.filter((x) => x.ticketId === t.id);
  const done = t.status === "Completed";

  const run = (k: NextKind | Mode) => {
    if (k === "raise" && next.partIndex !== undefined) return ops.createPartsRequest(t.id, next.partIndex);
    if (k === "chase" && next.reqId) return openOps("Purchasing", { id: next.reqId });
    if (k === "done") return;
    setMode(k as Mode);
  };

  const menu: MenuItem[] = [];
  if (!done) {
    menu.push({ label: "Request an update", icon: <Ico d={I.chat} />, onSelect: () => ops.requestTicketUpdate(t.id) });
    if (next.kind !== "assign") menu.push({ label: t.electrician ? "Reassign electrician" : "Assign electrician", icon: <Ico d={I.user} />, onSelect: () => setMode("assign") });
    if (next.kind !== "book") menu.push({ label: t.nextVisit ? "Move the booked visit" : "Book a visit", icon: <Ico d={I.calendar} />, onSelect: () => setMode("book") });
    if (next.kind !== "repair" && t.status !== "Awaiting verification") menu.push({ label: "Record repair", icon: <Ico d={I.camera} />, onSelect: () => setMode("repair") });
    t.parts.forEach((p, i) => {
      if (!p.reqId && i !== next.partIndex) menu.push({ label: `Raise request: ${p.item}`, icon: <Ico d={I.plus} />, onSelect: () => ops.createPartsRequest(t.id, i) });
    });
    menu.push({ label: "Add a part needed", icon: <Ico d={I.plus} />, onSelect: () => setMode("part") });
    menu.push("divider");
  }
  menu.push({ label: "Log customer contact", icon: <Ico d={I.doc} />, onSelect: () => setMode("note") });
  if (linkedQa[0]) menu.push({ label: `Open ${linkedQa[0].id} in Quality`, icon: <Ico d={I.flag} />, onSelect: () => openOps("Quality", { id: linkedQa[0].id }) });

  const tone = done ? "is-ok" : flags.includes("repeat") || flags.includes("parts") ? "is-bad" : flags.includes("stale") ? "is-warn" : "is-calm";

  return (
    <aside className="ui-card sw-panel" aria-label={`Ticket ${t.id}`}>
      <header className="sw-p-head">
        <div className="sw-p-ids">
          <span className={"sw-pri is-" + t.priority}>{t.priority}</span>
          <b>{t.id}</b>
          <Chip tone={STATUS_TONE[t.status]} dot>
            {t.status}
          </Chip>
          {flags.includes("repeat") && <Chip tone="bad">Repeat visit</Chip>}
        </div>
        <h2>{t.customer}</h2>
        <p>
          <Ico d={I.pin} size={13} /> {t.site}, {t.region}
        </p>
      </header>

      <div className={cls("sw-why", tone)}>
        <h4>{done ? "Closed" : "Why it is still open"}</h4>
        <p>{done ? t.repair || "Repair recorded and verified." : t.unresolved || next.why}</p>
        {!done && t.unresolved && next.why !== t.unresolved && <p className="sw-why-next">{next.why}</p>}
        <div className="sw-why-actions">
          {next.kind !== "done" && (
            <Btn variant="primary" icon={<Ico d={next.kind === "chase" ? I.arrow : next.kind === "raise" ? I.plus : next.kind === "verify" ? I.check : next.kind === "repair" ? I.camera : next.kind === "book" ? I.calendar : I.user} />} onClick={() => run(next.kind)}>
              {next.label}
            </Btn>
          )}
          <Menu
            label="More actions"
            align="end"
            items={menu}
            trigger={(o, toggle) => (
              <Btn aria-expanded={o} onClick={toggle} icon={<Ico d={I.down} size={13} />}>
                More
              </Btn>
            )}
          />
        </div>
      </div>

      <Steps steps={routeOf(s, t)} label="Route to closed" />

      {mode && (
        <div className="sw-form-wrap">
          {mode === "assign" && <AssignForm s={s} t={t} onDone={() => setMode(null)} />}
          {mode === "book" && <BookForm s={s} t={t} onDone={() => setMode(null)} />}
          {mode === "repair" && <RepairForm t={t} onDone={() => setMode(null)} />}
          {mode === "verify" && <VerifyForm s={s} t={t} onDone={() => setMode(null)} />}
          {mode === "part" && <PartForm t={t} onDone={() => setMode(null)} />}
          {mode === "note" && <NoteForm t={t} onDone={() => setMode(null)} />}
        </div>
      )}

      {!done && (
        <div className="ops-guide sw-guide">
          <h4>
            <Ico d={I.chat} /> Questions to ask
          </h4>
          <ol>
            {questions.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>
      )}

      <PanelSection title="The job">
        <dl className="ops-kv">
          <dt>Equipment</dt>
          <dd>{t.asset}</dd>
          <dt>Reported fault</dt>
          <dd>{t.fault}</dd>
          <dt>Electrician</dt>
          <dd>{t.electrician ? <Who id={t.electrician} sub={s.people.find((p) => p.id === t.electrician)?.phone} /> : <span className="ops-bad">Nobody assigned</span>}</dd>
          <dt>Opened</dt>
          <dd>
            <D iso={t.opened} /> <span className="ops-muted">({row.age} days)</span>
          </dd>
          <dt>Next appointment</dt>
          <dd>{t.nextVisit ? <b className="sw-strong">{fmtDay(t.nextVisit)} {fmtDate(t.nextVisit).slice(6)}</b> : <span className="ops-muted">None booked</span>}</dd>
          <dt>Last update</dt>
          <dd className={cls(flags.includes("stale") && "ops-warn")}>
            <D iso={t.lastUpdate} /> {row.quiet > 0 && <span className={flags.includes("stale") ? "" : "ops-muted"}>({row.quiet} days ago)</span>}
          </dd>
        </dl>
        <div className="sw-cost">
          <div>
            <span>Cost so far</span>
            <b className="ops-num">{eur(cost.total)}</b>
          </div>
          <div>
            <span>Labour, {t.visits.reduce((a, v) => a + v.hours, 0)} h</span>
            <b className="ops-num">{eur(cost.labour)}</b>
          </div>
          <div>
            <span>Parts</span>
            <b className="ops-num">{eur(cost.parts)}</b>
          </div>
        </div>
      </PanelSection>

      <PanelSection title="Parts required" meta={t.parts.length ? `${t.parts.length}` : undefined} action={!done ? <Btn size="sm" variant="ghost" icon={<Ico d={I.plus} size={13} />} onClick={() => setMode("part")}>Add part</Btn> : undefined}>
        {t.parts.length ? (
          <ul className="sw-parts">
            {t.parts.map((p, i) => {
              const r = reqOf(s, p);
              return (
                <li key={p.item + i} className={cls(!r && "is-missing")}>
                  <div className="sw-part-main">
                    <b>
                      {p.qty} x {p.item}
                    </b>
                    <small>
                      {p.spec}. {p.supplier}, about {eur(p.estCost * p.qty)}
                    </small>
                  </div>
                  {r ? (
                    <div className="sw-part-req">
                      <RefLink r={{ kind: "material", id: r.id }} />
                      <Chip tone={IN_HAND.includes(r.stage) ? "ok" : r.stage === "Ordered" ? "accent" : "warn"}>{r.stage}</Chip>
                      <small>
                        {r.po ? `${r.po}. ` : ""}
                        {r.deliveredOn ? `Delivered ${fmtDate(r.deliveredOn)}` : r.expected ? `Expected ${fmtDate(r.expected)}` : `Order by ${fmtDate(r.orderBy)}`}
                      </small>
                    </div>
                  ) : (
                    <div className="sw-part-req">
                      <Chip tone="bad">No purchase request</Chip>
                      {!done && next.partIndex !== i && (
                        <Btn size="sm" onClick={() => ops.createPartsRequest(t.id, i)}>
                          Raise request
                        </Btn>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="sw-quiet">No parts recorded. Add one if the electrician identifies a part to order.</p>
        )}
      </PanelSection>

      <PanelSection title="Visit history" meta={`${t.visits.length} visit${t.visits.length === 1 ? "" : "s"}, ${t.visits.reduce((a, v) => a + v.hours, 0)} h on site`}>
        {t.visits.length || t.nextVisit ? (
          <ol className="ops-timeline sw-visits">
            {t.visits.map((v, i) => (
              <li key={v.date + i} className={cls(i === t.visits.length - 1 && !done && "is-bad", done && i === t.visits.length - 1 && "is-accent")}>
                <span className="sw-v-head">
                  <b>Visit {i + 1}</b> <D iso={v.date} /> <span className="ops-muted">{nameOf(s, v.who)}, {v.hours} h</span>
                </span>
                <span className="sw-v-out">{v.outcome}</span>
              </li>
            ))}
            {t.nextVisit && (
              <li className="is-accent">
                <span className="sw-v-head">
                  <b>Visit {t.visits.length + 1}</b> <D iso={t.nextVisit} /> <span className="ops-muted">{nameOf(s, t.electrician)}, booked</span>
                </span>
              </li>
            )}
          </ol>
        ) : (
          <p className="sw-quiet">No visits yet.</p>
        )}
      </PanelSection>

      <PanelSection title="Customer communication" meta={`${t.comms.length}`} action={<Btn size="sm" variant="ghost" icon={<Ico d={I.plus} size={13} />} onClick={() => setMode("note")}>Log contact</Btn>}>
        {t.comms.length ? (
          <ul className="sw-comms">
            {t.comms.slice(0, 8).map((c) => (
              <li key={c.id}>
                <span className={"sw-c-kind is-" + c.kind}>{KIND_LABEL[c.kind]}</span>
                <div>
                  <p>{c.text}</p>
                  <small>
                    {s.people.some((p) => p.id === c.who) ? nameOf(s, c.who) : c.who}, {fmtStamp(c.at)}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sw-quiet">Nothing logged with the customer yet.</p>
        )}
      </PanelSection>

      <PanelSection title="Completion evidence" meta={t.evidence.length ? `${t.evidence.length} photo${t.evidence.length === 1 ? "" : "s"}` : undefined}>
        {t.evidence.length ? (
          <div className="ops-gallery">
            {t.evidence.map((e) => (
              <figure key={e.id}>
                <img className="ops-photo" src={e.photo} alt={e.caption} loading="lazy" />
                <figcaption>
                  {e.caption}. {firstName(s, e.who)}, {fmtStamp(e.at)}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="sw-quiet">No photos yet. The electrician adds a photo of the finished repair and test readings when recording it.</p>
        )}
        {t.verifiedBy && (
          <p className="sw-verified">
            <Ico d={I.check} size={14} sw={2.2} /> Verified by {nameOf(s, t.verifiedBy)}
          </p>
        )}
      </PanelSection>

      {linkedQa.length > 0 && (
        <PanelSection title="Quality register">
          <ul className="sw-qa">
            {linkedQa.map((x) => (
              <li key={x.id}>
                <RefLink r={{ kind: "quality", id: x.id }} />
                <span>{x.title}</span>
                <Chip tone={x.status === "Closed" ? "ok" : x.severity === "Critical" ? "bad" : "warn"}>{x.status}</Chip>
              </li>
            ))}
          </ul>
        </PanelSection>
      )}
    </aside>
  );
}

const KIND_LABEL: Record<Note["kind"], string> = { update: "Note", visit: "Visit", email: "Email", whatsapp: "WhatsApp", system: "Pulse", decision: "Decision" };

function PanelSection({ title, meta, action, children }: { title: string; meta?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="sw-sec">
      <div className="sw-sec-head">
        <h3>{title}</h3>
        {meta && <span>{meta}</span>}
        {action && <div className="sw-sec-action">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/* ── forms ───────────────────────────────────────────────────────────── */

function FormShell({ title, children, onCancel, onSubmit, submit, disabled }: { title: string; children: ReactNode; onCancel: () => void; onSubmit: () => void; submit: string; disabled?: boolean }) {
  return (
    <form
      className="sw-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h4>{title}</h4>
      {children}
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={onCancel}>
          Cancel
        </Btn>
        <Btn variant="primary" type="submit" disabled={disabled}>
          {submit}
        </Btn>
      </div>
    </form>
  );
}

function AssignForm({ s, t, onDone }: { s: OpsState; t: Ticket; onDone: () => void }) {
  const [who, setWho] = useState(t.electrician || "");
  const [err, setErr] = useState<string | null>(null);
  const opts = [{ value: "", label: "Choose an electrician" }, ...peopleOptions(s, ["electrician", "supervisor"]).filter((o) => s.people.find((p) => p.id === o.value)?.base === t.region), ...peopleOptions(s, ["electrician", "supervisor"]).filter((o) => s.people.find((p) => p.id === o.value)?.base !== t.region)];
  return (
    <FormShell
      title={t.electrician ? "Reassign electrician" : "Assign electrician"}
      submit="Assign"
      onCancel={onDone}
      onSubmit={() => {
        if (!who) return setErr("Choose who will take the ticket.");
        if (who === t.electrician) return setErr(`${nameOf(s, who)} already has this ticket.`);
        ops.assignElectrician(t.id, who);
        onDone();
      }}
    >
      <Field label="Electrician" hint={`People based in ${t.region} are listed first.`} error={err}>
        <Select value={who} onChange={(v) => { setWho(v); setErr(null); }} options={opts} />
      </Field>
    </FormShell>
  );
}

function BookForm({ s, t, onDone }: { s: OpsState; t: Ticket; onDone: () => void }) {
  const [date, setDate] = useState(t.nextVisit || nextWorkDay(s.today));
  const [who, setWho] = useState(t.electrician || "");
  const [risk, setRisk] = useState(false);
  const [err, setErr] = useState<{ date?: string; who?: string; risk?: string }>({});
  const pending = t.parts.map((p) => ({ p, r: reqOf(s, p) })).filter((x) => !x.r || !IN_HAND.includes(x.r.stage));
  const busy = who ? s.shifts.filter((x) => x.person === who && x.date === date && x.kind !== "office") : [];
  return (
    <FormShell
      title={t.visits.length ? `Book visit ${t.visits.length + 1}` : "Book the first visit"}
      submit="Book visit"
      onCancel={onDone}
      onSubmit={() => {
        const e: typeof err = {};
        if (!date) e.date = "Pick a date.";
        else if (date < s.today) e.date = "The visit cannot be in the past.";
        if (!who) e.who = "Choose who is going.";
        if (pending.length && !risk) e.risk = "Tick to confirm you want to book before the part arrives.";
        setErr(e);
        if (Object.keys(e).length) return;
        ops.bookVisit(t.id, date, who);
        onDone();
      }}
    >
      {pending.length > 0 && (
        <div className="sw-warn" role="alert">
          <b>The part is not in yet.</b>
          {pending.map((x) => (
            <span key={x.p.item}>
              {x.p.item}: {x.r ? `${x.r.id} is at "${x.r.stage}"${x.r.expected ? `, expected ${fmtDate(x.r.expected)}` : ""}.` : "no purchase request exists."}
            </span>
          ))}
          <span>Booking now risks another visit that cannot fix the fault.</span>
        </div>
      )}
      <div className="ops-form">
        <Field label="Date" error={err.date} hint={date ? fmtDay(date) : undefined}>
          <Input type="date" value={date} min={s.today} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Electrician" error={err.who} hint={busy.length ? `Already rostered: ${busy[0].label}. The visit replaces it.` : undefined}>
          <Select value={who} onChange={setWho} options={[{ value: "", label: "Choose" }, ...peopleOptions(s, ["electrician", "supervisor"])]} />
        </Field>
      </div>
      {pending.length > 0 && (
        <div className={cls("sw-risk", err.risk && "is-error")}>
          <Check checked={risk} onChange={setRisk} label="Book anyway" />
          <span>Book anyway. I have checked with purchasing.</span>
          {err.risk && <small>{err.risk}</small>}
        </div>
      )}
    </FormShell>
  );
}

function RepairForm({ t, onDone }: { t: Ticket; onDone: () => void }) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState("");
  const [caption, setCaption] = useState("");
  const [err, setErr] = useState<{ text?: string; photo?: string; caption?: string }>({});
  const part = t.parts.find((p) => p.reqId);
  return (
    <FormShell
      title="Record the repair"
      submit="Submit for verification"
      onCancel={onDone}
      onSubmit={() => {
        const e: typeof err = {};
        if (text.trim().length < 12) e.text = "Say what was done and how it was tested, in a sentence or two.";
        if (!photo) e.photo = "Pick the photo of the finished repair.";
        if (!caption.trim()) e.caption = "Add a caption so the supervisor knows what the photo shows.";
        setErr(e);
        if (Object.keys(e).length) return;
        ops.recordRepair(t.id, text.trim(), photo, caption.trim());
        onDone();
      }}
    >
      <Field label="What was done" error={err.text}>
        <TextArea value={text} onChange={(e) => setText(e.target.value)} placeholder={part ? `Fitted the new ${part.item.toLowerCase()}, ran under load and tested.` : "Found the fault, repaired it and tested the circuit."} />
      </Field>
      <GroupField label="Photo evidence" error={err.photo} hint="Site photos from the electrician's phone.">
        <PhotoPick value={photo} onChange={setPhoto} label="Choose a photo" />
      </GroupField>
      <Field label="Caption" error={err.caption}>
        <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="New contactor fitted, test readings on the panel" />
      </Field>
      <p className="sw-note">The ticket moves to Awaiting verification. It is not closed until a supervisor checks it.</p>
    </FormShell>
  );
}

function VerifyForm({ s, t, onDone }: { s: OpsState; t: Ticket; onDone: () => void }) {
  const [sup, setSup] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const qa = s.quality.filter((x) => x.ticketId === t.id && x.status !== "Closed");
  return (
    <FormShell
      title="Verify and close"
      submit="Verify and close ticket"
      onCancel={onDone}
      onSubmit={() => {
        if (!sup) return setErr("Choose the supervisor who checked the work.");
        ops.verifyCompletion(t.id, sup);
        onDone();
      }}
    >
      <Field label="Verified by" error={err}>
        <Select value={sup} onChange={(v) => { setSup(v); setErr(null); }} options={[{ value: "", label: "Choose a supervisor" }, ...peopleOptions(s, ["supervisor"])]} />
      </Field>
      <div className="sw-confirm">
        <b>This will:</b>
        <span>Mark {t.id} completed for {t.customer}.</span>
        {t.evidence[0] && <span>Keep the evidence on file: {t.evidence[0].caption}.</span>}
        {qa.length > 0 && <span>Close {qa.map((x) => x.id).join(", ")} in the quality register.</span>}
      </div>
    </FormShell>
  );
}

function PartForm({ t, onDone }: { t: Ticket; onDone: () => void }) {
  const [item, setItem] = useState("");
  const [spec, setSpec] = useState("");
  const [qty, setQty] = useState("1");
  const [cost, setCost] = useState("");
  const [supplier, setSupplier] = useState(SUPPLIERS[0]);
  const [raise, setRaise] = useState(true);
  const [err, setErr] = useState<{ item?: string; spec?: string; qty?: string; cost?: string }>({});
  return (
    <FormShell
      title="Add a part needed"
      submit={raise ? "Add and raise request" : "Add part"}
      onCancel={onDone}
      onSubmit={() => {
        const e: typeof err = {};
        const n = Number(qty);
        const c = Number(cost);
        if (!item.trim()) e.item = "Say what the part is.";
        if (!spec.trim()) e.spec = "Give the make and model, or the rating.";
        if (!Number.isFinite(n) || n < 1) e.qty = "At least 1.";
        if (!Number.isFinite(c) || c <= 0) e.cost = "Rough cost each, in euro.";
        setErr(e);
        if (Object.keys(e).length) return;
        const index = t.parts.length;
        mutate(
          (d) => {
            const tk = d.tickets.find((x) => x.id === t.id);
            if (!tk) return;
            tk.parts.push({ item: item.trim(), spec: spec.trim(), qty: n, estCost: c, supplier });
            tk.lastUpdate = d.today;
          },
          `Part added to ${t.id}: ${item.trim()}`,
          { kind: "ticket", id: t.id },
        );
        if (raise) ops.createPartsRequest(t.id, index);
        else toast(`${item.trim()} added to ${t.id}. No request raised yet.`, "warn");
        onDone();
      }}
    >
      <div className="ops-form">
        <Field label="Part" error={err.item}>
          <Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Overload relay" />
        </Field>
        <Field label="Specification" error={err.spec}>
          <Input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="Schneider LRD332, 23 to 32 A" />
        </Field>
        <Field label="Quantity" error={err.qty}>
          <Input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Cost each (EUR)" error={err.cost}>
          <Input type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <Field label="Supplier">
          <Select value={supplier} onChange={setSupplier} options={SUPPLIERS} />
        </Field>
      </div>
      <div className="sw-risk">
        <Check checked={raise} onChange={setRaise} label="Raise the purchase request now" />
        <span>Send it to purchasing now</span>
      </div>
    </FormShell>
  );
}

function NoteForm({ t, onDone }: { t: Ticket; onDone: () => void }) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<Note["kind"]>("update");
  const [err, setErr] = useState<string | null>(null);
  return (
    <FormShell
      title={`Log contact with ${t.customer}`}
      submit="Add to ticket"
      onCancel={onDone}
      onSubmit={() => {
        if (text.trim().length < 4) return setErr("Write what was said or agreed.");
        mutate(
          (d) => {
            const tk = d.tickets.find((x) => x.id === t.id);
            if (!tk) return;
            tk.comms.unshift({ id: `c-${++d.seq}`, at: new Date().toISOString(), who: actorId(), text: text.trim(), kind });
            tk.lastUpdate = d.today;
          },
          `Customer contact logged on ${t.id}`,
          { kind: "ticket", id: t.id },
        );
        toast(`Logged on ${t.id}. Nothing is sent to the customer from here.`);
        onDone();
      }}
    >
      <div className="ops-form">
        <div className="is-wide">
          <Field label="How">
            <Select value={kind} onChange={(v) => setKind(v as Note["kind"])} options={[{ value: "update", label: "Phone call" }, { value: "email", label: "Email" }, { value: "whatsapp", label: "WhatsApp" }]} />
          </Field>
        </div>
        <div className="is-wide">
          <Field label="What was said or agreed" error={err}>
            <TextArea value={text} onChange={(e) => { setText(e.target.value); setErr(null); }} placeholder="Told Gerard the part is due tomorrow and asked for Line 2 access on Friday at 07:00." />
          </Field>
        </div>
      </div>
    </FormShell>
  );
}
