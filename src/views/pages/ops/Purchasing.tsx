/* Purchasing & Materials: the purchasing queue for jobs and maintenance tickets. Missing orders and
   delayed deliveries sit on top because they are different problems with different fixes. Every
   request opens a drawer with its stages, what it unblocks and the one next step. */

import { useMemo, useRef, useState, type ReactNode } from "react";
import { Btn, Card, Chip, Drawer, Menu, SearchField, Seg, type MenuItem, type Tone } from "../../../components/ui";
import { actorId, getOps, mutate, ops, toast, useOps } from "../../../ops/store";
import { openOps, useFocus } from "../../../ops/nav";
import { activeJobs, delayedDeliveries, fin, missingOrders, nameOf, type MissingOrder } from "../../../ops/calc";
import { addDays, daysBetween, eur, eurK, fmtDate, fmtStamp } from "../../../ops/time";
import { MAT_STAGES, type MatStage, type MaterialReq, type OpsState } from "../../../ops/types";
import { D, Field, I, Ico, Input, Money, OpsPage, RefLink, Select, Table, TextArea, Who, cls, downloadCSV, peopleOptions, type Col } from "./kit";
import { GroupField, Steps } from "./smallworks/shared";
import "../../../styles/ops-purchasing.css";

const PRE_ORDER: MatStage[] = ["Requested", "Sourcing", "Quotation Received", "Awaiting Approval"];
const SUPPLIERS = ["Nore Electrical Wholesale", "Leinster Cable and Supply", "Southeast Switchgear", "Lumen Lighting Distribution"];
const STAGE_TONE: Record<MatStage, Tone> = {
  Requested: "neutral",
  Sourcing: "info",
  "Quotation Received": "info",
  "Awaiting Approval": "warn",
  Ordered: "accent",
  Delivered: "ok",
  Installed: "ok",
};

type NextKind = "advance" | "approve" | "deliver" | "install" | "ticket" | null;
const refOf = (r: MaterialReq) => (r.jobId ? { kind: "job" as const, id: r.jobId } : { kind: "ticket" as const, id: r.ticketId || "" });
const isLate = (s: OpsState, r: MaterialReq) => r.stage === "Ordered" && !!r.expected && r.expected < s.today;
const isOverdueToOrder = (s: OpsState, r: MaterialReq) => PRE_ORDER.includes(r.stage) && r.orderBy < s.today;

function nextOf(s: OpsState, r: MaterialReq): { kind: NextKind; label: string } {
  if (PRE_ORDER.includes(r.stage)) {
    if (r.stage === "Awaiting Approval" || isOverdueToOrder(s, r) || r.ticketId) return { kind: "approve", label: "Approve order" };
    return { kind: "advance", label: `Move to ${PRE_ORDER[PRE_ORDER.indexOf(r.stage) + 1]}` };
  }
  if (r.stage === "Ordered") return { kind: "deliver", label: "Record delivery" };
  if (r.stage === "Delivered") return r.jobId ? { kind: "install", label: "Allocate to job" } : { kind: "ticket", label: `Book ${r.ticketId}` };
  return { kind: null, label: "" };
}

/** What the request holds up, in one line. */
function unblocks(s: OpsState, r: MaterialReq): string {
  if (r.ticketId) {
    const t = s.tickets.find((x) => x.id === r.ticketId);
    return t ? `${t.customer}: ${t.fault}` : r.ticketId;
  }
  const j = s.jobs.find((x) => x.id === r.jobId);
  return j ? `${j.title}, ${j.stage.toLowerCase()}` : r.jobId || "";
}

type Confirm = null | "approve" | "deliver" | "install" | "expected" | "chase";
type Open = { id: string; confirm: Confirm; done?: string };
type ProblemFocus = null | "missing" | "delayed";

export default function Purchasing() {
  const s = useOps();
  const missing = useMemo(() => missingOrders(s), [s]);
  const delayed = useMemo(() => delayedDeliveries(s), [s]);
  const [stage, setStage] = useState<MatStage | "all">("all");
  const [scope, setScope] = useState<"all" | "job" | "ticket">("all");
  const [view, setView] = useState<"list" | "board">("list");
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState<ProblemFocus>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [creating, setCreating] = useState(false);
  const missingRef = useRef<HTMLDivElement>(null);
  const delayedRef = useRef<HTMLDivElement>(null);

  useFocus("Purchasing", (f) => {
    if (f.filter === "missing" || f.filter === "delayed") {
      setFocus(f.filter);
      setStage("all");
      window.setTimeout(() => (f.filter === "missing" ? missingRef : delayedRef).current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
    if (f.id && s.materials.some((m) => m.id === f.id)) setOpen({ id: f.id, confirm: null });
  });

  const missingIds = new Set(missing.map((m) => m.reqId).filter(Boolean) as string[]);
  const delayedIds = new Set(delayed.map((m) => m.id));
  const needle = q.trim().toLowerCase();
  const rows = s.materials.filter(
    (r) =>
      (stage === "all" || r.stage === stage) &&
      (scope === "all" || (scope === "job" ? !!r.jobId : !!r.ticketId)) &&
      (!focus || (focus === "missing" ? missingIds.has(r.id) || (!!r.ticketId && PRE_ORDER.includes(r.stage)) : delayedIds.has(r.id))) &&
      (!needle || [r.id, r.item, r.spec, r.supplier, r.jobId, r.ticketId, r.po, nameOf(s, r.owner)].join(" ").toLowerCase().includes(needle)),
  );

  const awaiting = s.materials.filter((r) => r.stage === "Awaiting Approval").length;
  const onOrder = s.materials.filter((r) => r.stage === "Ordered");
  const sub = `${missing.length} missing order${missing.length === 1 ? "" : "s"}, ${delayed.length} late deliver${delayed.length === 1 ? "y" : "ies"}, ${awaiting} awaiting approval. ${eur(onOrder.reduce((a, r) => a + r.estCost, 0))} on order across ${onOrder.length} purchase orders.`;

  const act = (r: MaterialReq) => {
    const n = nextOf(s, r);
    if (n.kind === "advance") {
      ops.advanceMaterial(r.id);
      toast(`${r.id} moved to ${PRE_ORDER[PRE_ORDER.indexOf(r.stage) + 1]}`);
    } else if (n.kind === "approve" || n.kind === "deliver" || n.kind === "install") setOpen({ id: r.id, confirm: n.kind });
    else if (n.kind === "ticket" && r.ticketId) openOps("SmallWorks", { id: r.ticketId });
  };

  const exportCsv = () =>
    downloadCSV(
      `moroney-purchasing-${s.today}`,
      ["Request", "Item", "Specification", "Job or ticket", "Supplier", "Qty", "Unit", "Estimated cost (EUR)", "Stage", "Order by", "Ordered on", "PO", "Expected", "Delivered", "Owner", "Delay impact"],
      s.materials.map((r) => [r.id, r.item, r.spec, r.jobId || r.ticketId || "", r.supplier, r.qty, r.unit, r.estCost, r.stage, fmtDate(r.orderBy), fmtDate(r.orderedOn), r.po || "", fmtDate(r.expected), fmtDate(r.deliveredOn), nameOf(s, r.owner), r.impact]),
    );

  const cols: Col<MaterialReq>[] = [
    {
      key: "item",
      label: "Item and specification",
      w: "minmax(220px,1.7fr)",
      sort: (r) => r.item,
      render: (r) => (
        <span className="ops-cell2">
          <b title={r.item}>{r.item}</b>
          <small title={r.spec}>
            {r.id}. {r.spec}
          </small>
        </span>
      ),
    },
    { key: "for", label: "For", w: "84px", sort: (r) => r.jobId || r.ticketId || "", render: (r) => <RefLink r={refOf(r)} /> },
    { key: "supplier", label: "Supplier", w: "minmax(130px,1fr)", sort: (r) => r.supplier, render: (r) => <span title={r.supplier}>{r.supplier}</span> },
    { key: "qty", label: "Qty", w: "70px", num: true, sort: (r) => r.qty, render: (r) => `${r.qty} ${r.unit}` },
    { key: "cost", label: "Est. cost", w: "86px", num: true, sort: (r) => r.estCost, render: (r) => <Money v={r.estCost} /> },
    { key: "orderBy", label: "Order by", w: "88px", sort: (r) => r.orderBy, render: (r) => <span className={cls(isOverdueToOrder(s, r) && "ops-bad")}><D iso={r.orderBy} /></span> },
    {
      key: "ordered",
      label: "Ordered, due",
      w: "100px",
      sort: (r) => r.expected || "9",
      render: (r) =>
        r.orderedOn ? (
          <span className="ops-cell2">
            <b className={cls(isLate(s, r) && "ops-bad")}>{r.deliveredOn ? `In ${fmtDate(r.deliveredOn)}` : `Due ${fmtDate(r.expected)}`}</b>
            <small>Ordered {fmtDate(r.orderedOn)}</small>
          </span>
        ) : (
          <span className="ops-muted">Not ordered</span>
        ),
    },
    { key: "owner", label: "Owner", w: "128px", sort: (r) => nameOf(s, r.owner), render: (r) => <Who id={r.owner} size={22} /> },
    { key: "stage", label: "Stage", w: "132px", sort: (r) => MAT_STAGES.indexOf(r.stage), render: (r) => <Chip tone={STAGE_TONE[r.stage]} dot>{r.stage}</Chip> },
    {
      key: "impact",
      label: "Delay impact",
      w: "minmax(150px,1.3fr)",
      render: (r) => (
        <span className={cls("pu-impact", (isLate(s, r) || isOverdueToOrder(s, r)) && "is-bad")} title={r.impact}>
          {isLate(s, r) ? `${daysBetween(r.expected!, s.today)} days late. ` : isOverdueToOrder(s, r) ? `${daysBetween(r.orderBy, s.today)} days past order-by. ` : ""}
          {r.impact}
        </span>
      ),
    },
    {
      key: "next",
      label: "",
      w: "136px",
      render: (r) => {
        const n = nextOf(s, r);
        if (!n.kind) return <span className="ops-muted pu-done">Installed</span>;
        return (
          <Btn size="sm" variant={n.kind === "approve" || n.kind === "deliver" ? "primary" : "secondary"} onClick={(e) => { e.stopPropagation(); act(r); }}>
            {n.label}
          </Btn>
        );
      },
    },
  ];

  const current = open ? s.materials.find((m) => m.id === open.id) || null : null;

  return (
    <OpsPage
      title="Purchasing & Materials"
      sub={sub}
      className="pu-page"
      actions={
        <>
          <Btn icon={<Ico d={I.download} />} onClick={exportCsv}>
            Export
          </Btn>
          <Btn variant="primary" icon={<Ico d={I.plus} />} onClick={() => setCreating(true)}>
            New purchase request
          </Btn>
        </>
      }
    >
      <div className="pu-problems">
        <div ref={missingRef} className={cls("pu-prob is-bad", focus === "missing" && "is-focus")}>
          <header>
            <h2>
              Missing orders <span>{missing.length}</span>
            </h2>
            <p>Should already be on order and is not. Nothing is coming until someone raises or approves it.</p>
          </header>
          {missing.length ? (
            <ul>
              {missing.map((m) => (
                <MissingRow key={m.key} s={s} m={m} onOpen={(id, c) => setOpen({ id, confirm: c })} />
              ))}
            </ul>
          ) : (
            <p className="pu-clear">
              <Ico d={I.check} size={14} sw={2.2} /> Every part that is needed has an order placed or a request in hand.
            </p>
          )}
        </div>
        <div ref={delayedRef} className={cls("pu-prob is-warn", focus === "delayed" && "is-focus")}>
          <header>
            <h2>
              Delayed deliveries <span>{delayed.length}</span>
            </h2>
            <p>Ordered in time, but the supplier has missed the expected date. Chase the supplier, not the team.</p>
          </header>
          {delayed.length ? (
            <ul>
              {delayed.map((r) => (
                <li key={r.id}>
                  <div className="pu-prob-main">
                    <b>{r.item}</b>
                    <small>
                      {r.po} with {r.supplier}. Due {fmtDate(r.expected)}, <span className="ops-bad">{daysBetween(r.expected!, s.today)} days late</span>
                    </small>
                    <small className="pu-prob-impact">{r.impact}</small>
                  </div>
                  <div className="pu-prob-side">
                    <RefLink r={refOf(r)} />
                    <div className="ops-row">
                      <Btn size="sm" variant="primary" onClick={() => setOpen({ id: r.id, confirm: "deliver" })}>
                        Record delivery
                      </Btn>
                      <Menu
                        label={`More for ${r.id}`}
                        align="end"
                        items={[
                          { label: "Log a supplier chase", icon: <Ico d={I.chat} />, onSelect: () => setOpen({ id: r.id, confirm: "chase" }) },
                          { label: "Set a new expected date", icon: <Ico d={I.calendar} />, onSelect: () => setOpen({ id: r.id, confirm: "expected" }) },
                          { label: "Open the request", icon: <Ico d={I.doc} />, onSelect: () => setOpen({ id: r.id, confirm: null }) },
                        ]}
                        trigger={(o, t) => (
                          <Btn size="sm" variant="ghost" aria-expanded={o} aria-label={`More actions for ${r.id}`} onClick={t}>
                            <Ico d={I.down} size={13} />
                          </Btn>
                        )}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pu-clear">
              <Ico d={I.check} size={14} sw={2.2} /> No supplier is late on an open order.
            </p>
          )}
        </div>
      </div>

      <div className="pu-strip" role="group" aria-label="Filter by stage">
        {MAT_STAGES.map((st, i) => {
          const list = s.materials.filter((r) => r.stage === st);
          return (
            <button key={st} type="button" className={cls("pu-stage", stage === st && "is-on", "is-" + STAGE_TONE[st])} aria-pressed={stage === st} onClick={() => setStage(stage === st ? "all" : st)}>
              <span className="pu-stage-n">{i + 1}</span>
              <b>{st}</b>
              <span className="pu-stage-count">{list.length}</span>
              <small>{eurK(list.reduce((a, r) => a + r.estCost, 0))}</small>
            </button>
          );
        })}
      </div>

      <Card
        pad={false}
        className="pu-queue"
        title="Purchasing queue"
        meta={`${rows.length} of ${s.materials.length} requests, linked to jobs and maintenance tickets`}
        actions={
          <div className="pu-tools">
            <SearchField value={q} onChange={setQ} placeholder="Item, supplier, PO, job" />
            <Seg size="sm" label="Jobs or tickets" value={scope} onPick={(v) => setScope(v as typeof scope)} items={[{ id: "all", label: "All" }, { id: "job", label: "Jobs" }, { id: "ticket", label: "Tickets" }]} />
            <Seg size="sm" label="View" value={view} onPick={(v) => setView(v as typeof view)} items={[{ id: "list", label: "List" }, { id: "board", label: "Board" }]} />
          </div>
        }
      >
        {(stage !== "all" || focus || needle) && (
          <div className="pu-active">
            {focus && (
              <button type="button" className="pu-active-chip" onClick={() => setFocus(null)} aria-label="Remove filter">
                Showing {focus === "missing" ? "missing orders" : "delayed deliveries"}
                <Ico d={I.x} size={12} sw={2.2} />
              </button>
            )}
            {stage !== "all" && (
              <button type="button" className="pu-active-chip" onClick={() => setStage("all")} aria-label="Remove stage filter">
                Stage: {stage}
                <Ico d={I.x} size={12} sw={2.2} />
              </button>
            )}
            {needle && (
              <button type="button" className="pu-active-chip" onClick={() => setQ("")} aria-label="Clear search">
                Matching "{q.trim()}"
                <Ico d={I.x} size={12} sw={2.2} />
              </button>
            )}
          </div>
        )}
        {view === "list" ? (
          <div className="pu-scroll">
            <Table cols={cols} rows={rows} rowKey={(r) => r.id} onRow={(r) => setOpen({ id: r.id, confirm: null })} selected={open?.id} dense initialSort={{ key: "stage", dir: 1 }} empty="No purchase requests match these filters." />
          </div>
        ) : (
          <div className="ops-board pu-board">
            {MAT_STAGES.filter((st) => stage === "all" || st === stage).map((st) => {
              const list = rows.filter((r) => r.stage === st);
              return (
                <div key={st} className="ops-col">
                  <div className="ops-col-head">
                    {st} <span>{list.length}</span>
                  </div>
                  {list.map((r) => (
                    <button key={r.id} type="button" className={cls("ops-card", (isLate(s, r) || isOverdueToOrder(s, r)) && "pu-card-late")} onClick={() => setOpen({ id: r.id, confirm: null })}>
                      <b>{r.item}</b>
                      <small>
                        {r.id} for {r.jobId || r.ticketId}
                      </small>
                      <span className="pu-card-foot">
                        <span className="ops-num">{eur(r.estCost)}</span>
                        {isLate(s, r) ? <Chip tone="bad">Late</Chip> : isOverdueToOrder(s, r) ? <Chip tone="bad">Past order-by</Chip> : <small>{r.supplier.split(" ")[0]}</small>}
                      </span>
                    </button>
                  ))}
                  {!list.length && <small className="pu-col-empty">Nothing at this stage</small>}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {current && open && <RequestDrawer s={s} r={current} state={open} setState={setOpen} />}
      {creating && <NewRequest s={s} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); setOpen({ id, confirm: null }); }} />}
    </OpsPage>
  );
}

function MissingRow({ s, m, onOpen }: { s: OpsState; m: MissingOrder; onOpen: (id: string, c: Confirm) => void }) {
  const raise = () => {
    if (m.ticketId === undefined || m.partIndex === undefined) return;
    const id = ops.createPartsRequest(m.ticketId, m.partIndex);
    if (id) onOpen(id, null);
  };
  return (
    <li>
      <div className="pu-prob-main">
        <b>{m.label}</b>
        <small>
          {m.spec}. About {eur(m.estCost)}
        </small>
        <small className="pu-prob-impact">
          {m.reqId ? `${m.reqId} should have been ordered by ${fmtDate(m.since)}. ` : `Identified ${fmtDate(m.since)}, no request raised. `}
          {m.impact}
        </small>
      </div>
      <div className="pu-prob-side">
        <span className="ops-row">
          <RefLink r={m.ref} />
          <span className="pu-days">{daysBetween(m.since, s.today)} days</span>
        </span>
        {m.reqId ? (
          <Btn size="sm" variant="primary" onClick={() => onOpen(m.reqId!, "approve")}>
            Approve order
          </Btn>
        ) : (
          <Btn size="sm" variant="primary" icon={<Ico d={I.plus} size={13} />} onClick={raise}>
            Raise request
          </Btn>
        )}
      </div>
    </li>
  );
}

/* ── one request ─────────────────────────────────────────────────────── */

function RequestDrawer({ s, r, state, setState }: { s: OpsState; r: MaterialReq; state: Open; setState: (o: Open | null) => void }) {
  const n = nextOf(s, r);
  const ticket = r.ticketId ? s.tickets.find((t) => t.id === r.ticketId) : undefined;
  const job = r.jobId ? s.jobs.find((j) => j.id === r.jobId) : undefined;
  const log = s.log.filter((l) => l.ref?.id === r.id);
  const idx = MAT_STAGES.indexOf(r.stage);
  const set = (c: Confirm, done?: string) => setState({ id: r.id, confirm: c, done });
  const expectedIfApproved = r.expected && r.expected > s.today ? r.expected : addDays(s.today, r.ticketId ? 1 : 3);

  const menu: MenuItem[] = [];
  if (PRE_ORDER.includes(r.stage) && n.kind !== "advance" && r.stage !== "Awaiting Approval") menu.push({ label: `Move to ${PRE_ORDER[PRE_ORDER.indexOf(r.stage) + 1]}`, icon: <Ico d={I.arrow} />, onSelect: () => { ops.advanceMaterial(r.id); toast(`${r.id} moved on`); } });
  if (PRE_ORDER.includes(r.stage) && n.kind !== "approve") menu.push({ label: "Approve order now", icon: <Ico d={I.check} />, onSelect: () => set("approve") });
  if (r.stage === "Ordered") {
    menu.push({ label: "Log a supplier chase", icon: <Ico d={I.chat} />, onSelect: () => set("chase") });
    menu.push({ label: "Set a new expected date", icon: <Ico d={I.calendar} />, onSelect: () => set("expected") });
  }
  if (r.stage === "Delivered" && r.ticketId) menu.push({ label: "Mark installed", icon: <Ico d={I.check} />, onSelect: () => set("install") });
  menu.push({ label: r.ticketId ? `Open ${r.ticketId} in Small Works` : `Open ${r.jobId} in Jobs`, icon: <Ico d={I.arrow} />, onSelect: () => openOps(r.ticketId ? "SmallWorks" : "Jobs", { id: r.ticketId || r.jobId }) });

  const steps = MAT_STAGES.map((st, i) => ({
    label: st === "Quotation Received" ? "Quoted" : st === "Awaiting Approval" ? "Approval" : st,
    done: i <= idx,
    note: st === "Requested" ? fmtDate(r.requestedOn).slice(0, 5) : st === "Ordered" && r.orderedOn ? fmtDate(r.orderedOn).slice(0, 5) : st === "Delivered" && r.deliveredOn ? fmtDate(r.deliveredOn).slice(0, 5) : undefined,
  }));

  return (
    <Drawer
      open
      onClose={() => setState(null)}
      width={600}
      title={r.item}
      sub={`${r.id} for ${r.jobId || r.ticketId}. ${r.supplier}.`}
      actions={
        <Menu label="More actions" align="end" items={menu} trigger={(o, t) => <Btn size="sm" aria-expanded={o} onClick={t}>More</Btn>} />
      }
    >
      <div className="pu-d">
        <div className="pu-d-chips">
          <Chip tone={STAGE_TONE[r.stage]} dot>
            {r.stage}
          </Chip>
          {isLate(s, r) && <Chip tone="bad">{daysBetween(r.expected!, s.today)} days late</Chip>}
          {isOverdueToOrder(s, r) && <Chip tone="bad">{daysBetween(r.orderBy, s.today)} days past order-by</Chip>}
          {r.po && <Chip>{r.po}</Chip>}
        </div>

        <Steps steps={steps} label="Purchasing stages" />

        {state.done && (
          <div className="pu-result" role="status">
            <Ico d={I.check} size={16} sw={2.2} />
            <div>
              <p>{state.done}</p>
              {r.ticketId && r.stage === "Delivered" && (
                <Btn size="sm" variant="primary" onClick={() => openOps("SmallWorks", { id: r.ticketId })}>
                  Book the visit in Small Works
                </Btn>
              )}
            </div>
          </div>
        )}

        {state.confirm === "approve" && (
          <ConfirmBox
            title="Approve the purchase order"
            onCancel={() => set(null)}
            confirm="Approve and place order"
            onConfirm={() => {
              const po = ops.approveOrder(r.id);
              const after = getOps().materials.find((m) => m.id === r.id);
              set(null, `${po} placed with ${r.supplier} for ${eur(r.estCost)}. Expected ${fmtDate(after?.expected)}. Simulated: nothing is sent to the supplier.`);
            }}
          >
            <dl className="ops-kv">
              <dt>Supplier</dt>
              <dd>{r.supplier}</dd>
              <dt>Item</dt>
              <dd>
                {r.qty} {r.unit} {r.item} ({r.spec})
              </dd>
              <dt>Order value</dt>
              <dd>
                <b className="ops-num">{eur(r.estCost)}</b>
              </dd>
              <dt>Charged to</dt>
              <dd>{r.jobId ? `${r.jobId}, committed cost until delivery` : `${r.ticketId}, maintenance ticket`}</dd>
              <dt>Expected</dt>
              <dd>{fmtDate(expectedIfApproved)}</dd>
            </dl>
          </ConfirmBox>
        )}

        {state.confirm === "deliver" && (
          <ConfirmBox
            title="Record the delivery"
            onCancel={() => set(null)}
            confirm="Record delivery"
            onConfirm={() => {
              ops.recordDelivery(r.id);
              if (r.ticketId) {
                toast(`${r.ticketId} is ready to book. It is not complete until the repair is recorded and verified.`);
                set(null, `Delivered. ${r.ticketId} is now ready to book a return visit. The repair is not complete: the visit still has to happen, then a supervisor verifies it.`);
              } else set(null, `Delivered to ${r.jobId}. ${eur(r.estCost)} moved from committed to actual cost. The crew can now be scheduled. Allocate it to the job once it is on site.`);
            }}
          >
            <p className="pu-explain">
              {r.ticketId
                ? `${r.ticketId} becomes "Ready to book" so the return visit can be scheduled. It does not mark the repair complete.`
                : `${eur(r.estCost)} moves from committed to actual cost on ${r.jobId}. The forecast final cost does not change. The job is told the materials are in.`}
            </p>
            <dl className="ops-kv">
              <dt>Purchase order</dt>
              <dd>
                {r.po} with {r.supplier}
              </dd>
              <dt>Expected</dt>
              <dd>{fmtDate(r.expected)}</dd>
              <dt>Received</dt>
              <dd>{fmtDate(s.today)}, Cillin Hill stores</dd>
            </dl>
          </ConfirmBox>
        )}

        {state.confirm === "install" && (
          <ConfirmBox
            title={r.jobId ? "Allocate to the job" : "Mark installed"}
            onCancel={() => set(null)}
            confirm={r.jobId ? "Allocate and mark installed" : "Mark installed"}
            onConfirm={() => {
              ops.markInstalled(r.id);
              toast(`${r.id} allocated to ${r.jobId || r.ticketId} and marked installed`);
              set(null, `${r.item} allocated to ${r.jobId || r.ticketId} and marked installed.`);
            }}
          >
            <p className="pu-explain">
              {r.qty} {r.unit} of {r.item.toLowerCase()} leave stores for {r.jobId ? `${r.jobId} ${job?.title || ""}` : r.ticketId}. The cost is already on the job; this closes the request.
            </p>
          </ConfirmBox>
        )}

        {state.confirm === "expected" && <ExpectedForm s={s} r={r} onDone={(msg) => set(null, msg)} onCancel={() => set(null)} />}
        {state.confirm === "chase" && <ChaseForm r={r} onDone={(msg) => set(null, msg)} onCancel={() => set(null)} />}

        {!state.confirm && n.kind && (
          <div className="pu-next">
            <div>
              <b>Next step</b>
              <span>
                {n.kind === "advance" && `${nameOf(s, r.owner)} moves it on once ${r.stage === "Requested" ? "suppliers are asked" : r.stage === "Sourcing" ? "a quote is in" : "the quote is checked"}.`}
                {n.kind === "approve" && (r.stage === "Awaiting Approval" ? "The quote is in. Approve the purchase order." : r.ticketId ? "A customer is waiting on this repair. Approve straight away." : "Past its order-by date. Approve now to stop the job slipping.")}
                {n.kind === "deliver" && (isLate(s, r) ? "Late. Record it as soon as it lands, or chase the supplier." : `Due ${fmtDate(r.expected)}. Record it when it lands.`)}
                {n.kind === "install" && "On site. Allocate it to the job when the crew uses it."}
                {n.kind === "ticket" && "In stores. Book the return visit in Small Works."}
              </span>
            </div>
            <Btn
              variant="primary"
              onClick={() => {
                if (n.kind === "advance") {
                  ops.advanceMaterial(r.id);
                  toast(`${r.id} moved to ${PRE_ORDER[PRE_ORDER.indexOf(r.stage) + 1]}`);
                } else if (n.kind === "ticket") openOps("SmallWorks", { id: r.ticketId });
                else set(n.kind);
              }}
            >
              {n.label}
            </Btn>
          </div>
        )}

        <section className="pu-d-sec">
          <h3>What it unblocks</h3>
          <div className={cls("pu-unblock", (isLate(s, r) || isOverdueToOrder(s, r)) && "is-bad")}>
            {job?.photo && <img src={job.photo} alt="" className="pu-unblock-img" />}
            <div>
              <span className="ops-row">
                <RefLink r={refOf(r)} />
                {ticket && <Chip tone={ticket.status === "Ready to book" ? "ok" : ticket.status === "Awaiting parts" ? "bad" : "neutral"}>{ticket.status}</Chip>}
                {job && <Chip tone={job.stage === "Blocked" ? "bad" : "neutral"}>{job.stage}</Chip>}
              </span>
              <p>{unblocks(s, r)}</p>
              <p className="pu-unblock-impact">{r.impact}</p>
              {job?.block && <p className="pu-unblock-impact">Blocked: {job.block.reason}</p>}
              {job && (
                <small>
                  Forecast final cost {eur(fin(s, job).ffc)}, committed {eur(fin(s, job).committedTotal)}
                </small>
              )}
              {ticket && (
                <small>
                  {ticket.visits.length} visit{ticket.visits.length === 1 ? "" : "s"} so far. Electrician {nameOf(s, ticket.electrician)}.
                </small>
              )}
            </div>
          </div>
        </section>

        <section className="pu-d-sec">
          <h3>Details</h3>
          <dl className="ops-kv">
            <dt>Specification</dt>
            <dd>{r.spec}</dd>
            <dt>Quantity</dt>
            <dd>
              {r.qty} {r.unit}
            </dd>
            <dt>Estimated cost</dt>
            <dd className="ops-num">{eur(r.estCost)}</dd>
            <dt>Supplier</dt>
            <dd>{r.supplier}</dd>
            <dt>Requested</dt>
            <dd>
              {fmtDate(r.requestedOn)} by {nameOf(s, r.requestedBy)}
            </dd>
            <dt>Responsible</dt>
            <dd>
              <Who id={r.owner} size={22} />
            </dd>
            <dt>Order by</dt>
            <dd className={cls(isOverdueToOrder(s, r) && "ops-bad")}>{fmtDate(r.orderBy)}</dd>
            <dt>Needed on site</dt>
            <dd>{fmtDate(r.neededBy)}</dd>
            {r.orderedOn && (
              <>
                <dt>Ordered</dt>
                <dd>
                  {fmtDate(r.orderedOn)}, {r.po}
                </dd>
              </>
            )}
            {r.expected && (
              <>
                <dt>Expected</dt>
                <dd className={cls(isLate(s, r) && "ops-bad")}>{fmtDate(r.expected)}</dd>
              </>
            )}
            {r.deliveredOn && (
              <>
                <dt>Delivered</dt>
                <dd>{fmtDate(r.deliveredOn)}</dd>
              </>
            )}
          </dl>
        </section>

        <section className="pu-d-sec">
          <h3>Timeline</h3>
          <ol className="ops-timeline">
            {log.map((l) => (
              <li key={l.id} className="is-accent">
                {l.text}
                <small>
                  {s.people.some((p) => p.id === l.who) ? nameOf(s, l.who) : l.who}, {fmtStamp(l.at)}
                </small>
              </li>
            ))}
            {r.deliveredOn && !log.some((l) => /Delivery/.test(l.text)) && (
              <li>
                Delivered to stores
                <small>{fmtDate(r.deliveredOn)}</small>
              </li>
            )}
            {r.orderedOn && !log.some((l) => /approved/.test(l.text)) && (
              <li>
                Ordered, {r.po}, expected {fmtDate(r.expected)}
                <small>{fmtDate(r.orderedOn)}</small>
              </li>
            )}
            <li>
              Requested by {nameOf(s, r.requestedBy)}
              <small>{fmtDate(r.requestedOn)}</small>
            </li>
          </ol>
        </section>
      </div>
    </Drawer>
  );
}

function ConfirmBox({ title, children, confirm, onConfirm, onCancel }: { title: string; children: ReactNode; confirm: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="pu-confirm" role="group" aria-label={title}>
      <h4>{title}</h4>
      {children}
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={onCancel}>
          Cancel
        </Btn>
        <Btn variant="primary" onClick={onConfirm}>
          {confirm}
        </Btn>
      </div>
    </div>
  );
}

function ExpectedForm({ s, r, onDone, onCancel }: { s: OpsState; r: MaterialReq; onDone: (msg: string) => void; onCancel: () => void }) {
  const [date, setDate] = useState(addDays(s.today, 2));
  const [err, setErr] = useState<string | null>(null);
  return (
    <ConfirmBox
      title="New expected date"
      confirm="Save date"
      onCancel={onCancel}
      onConfirm={() => {
        if (!date || date < s.today) return setErr("Pick today or a later date.");
        mutate(
          (d) => {
            const m = d.materials.find((x) => x.id === r.id);
            if (m) m.expected = date;
          },
          `${r.id}: ${r.supplier} now expects ${fmtDate(date)}`,
          { kind: "material", id: r.id },
        );
        toast(`${r.id} now expected ${fmtDate(date)}`);
        onDone(`Expected date moved to ${fmtDate(date)}.`);
      }}
    >
      <Field label="Supplier's new date" error={err} hint={`Was ${fmtDate(r.expected)}.`}>
        <Input type="date" value={date} min={s.today} onChange={(e) => { setDate(e.target.value); setErr(null); }} />
      </Field>
    </ConfirmBox>
  );
}

function ChaseForm({ r, onDone, onCancel }: { r: MaterialReq; onDone: (msg: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(`Rang ${r.supplier} about ${r.po}.`);
  const [err, setErr] = useState<string | null>(null);
  return (
    <ConfirmBox
      title="Log a supplier chase"
      confirm="Log chase"
      onCancel={onCancel}
      onConfirm={() => {
        if (text.trim().length < 6) return setErr("Say who you spoke to and what they said.");
        mutate(() => {}, `${r.id} chase: ${text.trim()}`, { kind: "material", id: r.id });
        toast(`Chase logged on ${r.id}. Nothing is sent from here.`);
        onDone("Chase logged on the request.");
      }}
    >
      <Field label="What the supplier said" error={err}>
        <TextArea value={text} onChange={(e) => { setText(e.target.value); setErr(null); }} />
      </Field>
    </ConfirmBox>
  );
}

/* ── new request ─────────────────────────────────────────────────────── */

function NewRequest({ s, onClose, onCreated }: { s: OpsState; onClose: () => void; onCreated: (id: string) => void }) {
  const [kind, setKind] = useState<"job" | "ticket">("job");
  const [ref, setRef] = useState("");
  const [item, setItem] = useState("");
  const [spec, setSpec] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("no.");
  const [cost, setCost] = useState("");
  const [supplier, setSupplier] = useState(SUPPLIERS[0]);
  const [orderBy, setOrderBy] = useState(addDays(s.today, 2));
  const [neededBy, setNeededBy] = useState(addDays(s.today, 7));
  const [owner, setOwner] = useState("shane");
  const [impact, setImpact] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});

  const jobOpts = activeJobs(s).map((j) => ({ value: j.id, label: `${j.id} ${j.title}` }));
  const ticketOpts = s.tickets.filter((t) => t.status !== "Completed").map((t) => ({ value: t.id, label: `${t.id} ${t.customer}, ${t.asset}` }));

  const submit = () => {
    const e: Record<string, string> = {};
    const n = Number(qty);
    const c = Number(cost);
    if (!ref) e.ref = kind === "job" ? "Choose the job." : "Choose the ticket.";
    if (!item.trim()) e.item = "Say what is needed.";
    if (!spec.trim()) e.spec = "Give the make, model or rating.";
    if (!Number.isFinite(n) || n <= 0) e.qty = "More than 0.";
    if (!Number.isFinite(c) || c <= 0) e.cost = "Estimated total cost in euro.";
    if (!orderBy) e.orderBy = "Pick a date.";
    if (!neededBy) e.neededBy = "Pick a date.";
    else if (orderBy && neededBy < orderBy) e.neededBy = "Needed on site cannot be before the order-by date.";
    if (!impact.trim()) e.impact = "Say what stops if it is late, so purchasing can prioritise.";
    setErr(e);
    if (Object.keys(e).length) return;
    const id = ops.createRequest({
      ...(kind === "job" ? { jobId: ref } : { ticketId: ref }),
      item: item.trim(),
      spec: spec.trim(),
      qty: n,
      unit: unit.trim() || "no.",
      supplier,
      estCost: Math.round(c),
      requestedBy: actorId(),
      owner,
      orderBy,
      neededBy,
      impact: impact.trim(),
    });
    if (kind === "ticket") {
      mutate(
        (d) => {
          const t = d.tickets.find((x) => x.id === ref);
          if (!t) return;
          t.parts.push({ item: item.trim(), spec: spec.trim(), qty: n, estCost: Math.round(c / n), supplier, reqId: id });
          if (t.status !== "Awaiting verification" && t.status !== "Completed") t.status = "Awaiting parts";
          t.lastUpdate = d.today;
        },
        `${id} linked to ${ref}`,
        { kind: "ticket", id: ref },
      );
    }
    onCreated(id);
  };

  return (
    <Drawer open onClose={onClose} width={620} title="New purchase request" sub="Raised in Pulse for purchasing to source and order. Nothing is sent to a supplier.">
      <form
        className="pu-new"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="ops-form">
          <div className="is-wide">
            <GroupField label="For">
              <Seg label="Job or ticket" value={kind} onPick={(v) => { setKind(v as "job" | "ticket"); setRef(""); }} items={[{ id: "job", label: "A job" }, { id: "ticket", label: "A maintenance ticket" }]} />
            </GroupField>
          </div>
          <div className="is-wide">
            <Field label={kind === "job" ? "Job" : "Ticket"} error={err.ref}>
              <Select value={ref} onChange={setRef} options={[{ value: "", label: kind === "job" ? "Choose a job" : "Choose a ticket" }, ...(kind === "job" ? jobOpts : ticketOpts)]} />
            </Field>
          </div>
          <Field label="Item" error={err.item}>
            <Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Distribution board, 12-way" />
          </Field>
          <Field label="Specification" error={err.spec}>
            <Input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="Hager, TP&N, type B" />
          </Field>
          <Field label="Quantity" error={err.qty}>
            <Input type="number" min={0} step="any" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          <Field label="Unit">
            <Select value={unit} onChange={setUnit} options={["no.", "m", "lot", "sets", "drums", "boxes"]} />
          </Field>
          <Field label="Estimated total cost (EUR)" error={err.cost}>
            <Input type="number" min={0} step="1" value={cost} onChange={(e) => setCost(e.target.value)} />
          </Field>
          <Field label="Supplier">
            <Select value={supplier} onChange={setSupplier} options={SUPPLIERS} />
          </Field>
          <Field label="Order by" error={err.orderBy} hint="Latest date to order without delaying the work.">
            <Input type="date" value={orderBy} onChange={(e) => setOrderBy(e.target.value)} />
          </Field>
          <Field label="Needed on site" error={err.neededBy}>
            <Input type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} />
          </Field>
          <div className="is-wide">
            <Field label="Responsible">
              <Select value={owner} onChange={setOwner} options={peopleOptions(s, ["purchasing", "cm", "coordinator"])} />
            </Field>
          </div>
          <div className="is-wide">
            <Field label="If it is late" error={err.impact}>
              <TextArea value={impact} onChange={(e) => setImpact(e.target.value)} placeholder="Second fix on Level 2 stops; crew of four stood down." />
            </Field>
          </div>
        </div>
        <div className="ops-form-actions">
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn variant="primary" type="submit">
            Raise request
          </Btn>
        </div>
      </form>
    </Drawer>
  );
}
