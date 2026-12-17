/* Quality & Site Supervision: the register of inspections, snags, repeat repairs, supervision and
   corrective actions. Supervision gaps and the completion gate sit on top: weekend work with no
   supervisor, and jobs that cannot be closed while a critical snag or mandatory check is open. */

import { useMemo, useState, type ReactNode } from "react";
import { AvatarStack, Btn, Card, Check, Chip, Drawer, Menu, SearchField, Seg, type MenuItem, type Tone } from "../../../components/ui";
import { getOps, ops, toast, useOps } from "../../../ops/store";
import { openOps, useFocus } from "../../../ops/nav";
import { completionBlockers, nameOf, supervisionGaps, type Coverage } from "../../../ops/calc";
import { addDays, daysBetween, fmtDate, fmtDay, fmtStamp, weekday } from "../../../ops/time";
import type { OpsState, QualityItem, QualityType } from "../../../ops/types";
import { D, Field, I, Ico, Input, OpsPage, RefLink, Select, StageChip, Table, Who, cls, downloadCSV, peopleOptions, type Col } from "./kit";
import { GroupField, PhotoPick, photoPath } from "./smallworks/shared";
import "../../../styles/ops-quality.css";

const TYPES: QualityType[] = ["Inspection", "Snag", "Repeat repair", "Supervision", "Corrective action", "Mandatory check"];
const SEVERITIES: QualityItem["severity"][] = ["Critical", "Major", "Minor"];
const SEV_TONE: Record<QualityItem["severity"], Tone> = { Critical: "bad", Major: "warn", Minor: "neutral" };
const STATUS_TONE: Record<QualityItem["status"], Tone> = { Open: "bad", "In progress": "accent", "Awaiting inspection": "warn", Closed: "ok" };
const SEV_RANK = { Critical: 0, Major: 1, Minor: 2 };

type StatusF = "open" | "Awaiting inspection" | "Closed" | "all";
type FocusF = null | "critical" | "weekend";

const isBlocking = (q: QualityItem) => q.status !== "Closed" && (q.mandatory || q.severity === "Critical");
const weekendJobs = (s: OpsState) => new Set(s.shifts.filter((x) => x.kind === "site" && x.jobId && weekday(x.date) >= 5).map((x) => x.jobId as string));
const refOf = (q: QualityItem) => (q.jobId ? { kind: "job" as const, id: q.jobId } : q.ticketId ? { kind: "ticket" as const, id: q.ticketId } : null);

type Next = { kind: "assign" | "inspect" | "signoff" | "evidence" | null; label: string };
function nextOf(q: QualityItem): Next {
  if (q.status === "Closed") return { kind: null, label: "" };
  if (q.status === "Awaiting inspection") return q.mandatory && !q.evidence.length ? { kind: "evidence", label: "Attach evidence" } : { kind: "signoff", label: "Sign off" };
  if (q.status === "Open" && (q.type === "Snag" || q.type === "Corrective action" || q.type === "Repeat repair")) return { kind: "assign", label: "Assign corrective work" };
  return { kind: "inspect", label: "Request inspection" };
}

export default function Quality() {
  const s = useOps();
  const gaps = useMemo(() => supervisionGaps(s), [s]);
  const wk = useMemo(() => weekendJobs(s), [s]);
  const [status, setStatus] = useState<StatusF>("open");
  const [type, setType] = useState<QualityType | "all">("all");
  const [sev, setSev] = useState<QualityItem["severity"] | "all">("all");
  const [focus, setFocus] = useState<FocusF>(null);
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [creating, setCreating] = useState(false);

  useFocus("Quality", (f) => {
    if (f.filter === "weekend" || f.filter === "critical") {
      setFocus(f.filter);
      setStatus("open");
      setType("all");
      setSev("all");
    }
    if (f.id && s.quality.some((x) => x.id === f.id)) {
      setOpenId(f.id);
      setMode(null);
    }
  });

  const openItems = s.quality.filter((x) => x.status !== "Closed");
  const blocking = openItems.filter(isBlocking);
  const gateJobs = s.jobs.filter((j) => j.stage === "Testing & Snagging" || j.stage === "Ready for Sign-off");
  const heldJobs = gateJobs.filter((j) => completionBlockers(s, j.id).length > 0);
  const needle = q.trim().toLowerCase();

  const rows = s.quality.filter(
    (x) =>
      (status === "all" || (status === "open" ? x.status !== "Closed" : x.status === status)) &&
      (type === "all" || x.type === type) &&
      (sev === "all" || x.severity === sev) &&
      (!focus || (focus === "critical" ? isBlocking(x) : x.type === "Supervision" || (!!x.jobId && wk.has(x.jobId)))) &&
      (!needle || [x.id, x.title, x.type, x.jobId, x.ticketId, nameOf(s, x.owner)].join(" ").toLowerCase().includes(needle)),
  );

  const openItem = (id: string, m: Mode = null) => {
    setOpenId(id);
    setMode(m);
  };
  const act = (x: QualityItem) => {
    const n = nextOf(x);
    if (n.kind === "inspect") ops.updateQuality(x.id, { status: "Awaiting inspection" }, `${x.id} inspection requested from ${nameOf(s, "grainne")}`);
    else if (n.kind) openItem(x.id, n.kind === "assign" ? "assign" : n.kind === "evidence" ? "evidence" : "signoff");
  };

  const cols: Col<QualityItem>[] = [
    { key: "id", label: "ID", w: "70px", sort: (x) => x.id, render: (x) => <b className="qa-id">{x.id}</b> },
    {
      key: "title",
      label: "Item",
      w: "minmax(240px,2fr)",
      sort: (x) => x.title,
      render: (x) => (
        <span className="ops-cell2">
          <b title={x.title}>{x.title}</b>
          <small>
            {x.type}
            {x.mandatory ? ", mandatory before completion" : ""}
          </small>
        </span>
      ),
    },
    { key: "sev", label: "Severity", w: "92px", sort: (x) => SEV_RANK[x.severity], render: (x) => <Chip tone={SEV_TONE[x.severity]}>{x.severity}</Chip> },
    { key: "status", label: "Status", w: "150px", sort: (x) => x.status, render: (x) => <Chip tone={STATUS_TONE[x.status]} dot>{x.status}</Chip> },
    { key: "ref", label: "Job or ticket", w: "100px", sort: (x) => x.jobId || x.ticketId || "", render: (x) => { const r = refOf(x); return r ? <RefLink r={r} /> : <span className="ops-muted">None</span>; } },
    { key: "owner", label: "Owner", w: "140px", sort: (x) => nameOf(s, x.owner), render: (x) => <Who id={x.owner} size={22} /> },
    { key: "due", label: "Due", w: "92px", sort: (x) => x.due, render: (x) => <span className={cls(x.status !== "Closed" && x.due < s.today && "ops-bad")}><D iso={x.due} /></span> },
    { key: "ev", label: "Evidence", w: "76px", num: true, sort: (x) => x.evidence.length, render: (x) => <span className={cls("qa-ev", !x.evidence.length && "is-none")}><Ico d={I.camera} size={13} /> {x.evidence.length}</span> },
    {
      key: "next",
      label: "",
      w: "176px",
      render: (x) => {
        const n = nextOf(x);
        if (!n.kind) return <span className="ops-muted qa-closed">Closed by {nameOf(s, x.closedBy).split(" ")[0]}</span>;
        return (
          <Btn size="sm" variant={n.kind === "signoff" || isBlocking(x) ? "primary" : "secondary"} onClick={(e) => { e.stopPropagation(); act(x); }}>
            {n.label}
          </Btn>
        );
      },
    },
  ];

  const exportCsv = () =>
    downloadCSV(
      `moroney-quality-register-${s.today}`,
      ["ID", "Type", "Item", "Severity", "Status", "Mandatory", "Job", "Ticket", "Owner", "Raised", "Due", "Evidence", "Closed by"],
      s.quality.map((x) => [x.id, x.type, x.title, x.severity, x.status, x.mandatory ? "Yes" : "No", x.jobId || "", x.ticketId || "", nameOf(s, x.owner), fmtDate(x.raised), fmtDate(x.due), x.evidence.join("; "), x.closedBy ? nameOf(s, x.closedBy) : ""]),
    );

  const current = openId ? s.quality.find((x) => x.id === openId) || null : null;
  const sub = `${openItems.length} open items. ${blocking.length} critical snags or mandatory checks, ${gaps.length} supervision gap${gaps.length === 1 ? "" : "s"}, ${heldJobs.length} job${heldJobs.length === 1 ? "" : "s"} held at completion.`;
  const typeCount = (t: QualityType) => s.quality.filter((x) => x.type === t && x.status !== "Closed").length;

  return (
    <OpsPage
      title="Quality & Site Supervision"
      sub={sub}
      className="qa-page"
      actions={
        <>
          <Btn icon={<Ico d={I.download} />} onClick={exportCsv}>
            Export register
          </Btn>
          <Btn variant="primary" icon={<Ico d={I.plus} />} onClick={() => setCreating(true)}>
            Record issue
          </Btn>
        </>
      }
    >
      <div className="qa-top">
        <SupervisionPanel s={s} gaps={gaps} focus={focus === "weekend"} />
        <GatePanel s={s} jobs={gateJobs} onOpen={(id) => openItem(id)} />
      </div>

      <Card
        pad={false}
        className="qa-reg"
        title="Quality register"
        meta={`${rows.length} of ${s.quality.length} items`}
        actions={
          <div className="qa-tools">
            <SearchField value={q} onChange={setQ} placeholder="Item, job, owner" />
            <Btn size="sm" on={focus === "critical"} aria-pressed={focus === "critical"} onClick={() => setFocus(focus === "critical" ? null : "critical")}>
              Critical and mandatory
            </Btn>
            <Btn size="sm" on={focus === "weekend"} aria-pressed={focus === "weekend"} onClick={() => setFocus(focus === "weekend" ? null : "weekend")}>
              Weekend work
            </Btn>
          </div>
        }
      >
        <div className="qa-filters">
          <Seg
            size="sm"
            label="Status"
            value={status}
            onPick={(v) => setStatus(v as StatusF)}
            items={[
              { id: "open", label: "Not closed", count: openItems.length },
              { id: "Awaiting inspection", label: "Awaiting inspection", count: s.quality.filter((x) => x.status === "Awaiting inspection").length },
              { id: "Closed", label: "Closed", count: s.quality.filter((x) => x.status === "Closed").length },
              { id: "all", label: "All", count: s.quality.length },
            ]}
          />
          <div className="qa-selects">
            <label className="qa-sel">
              <span>Type</span>
              <Select value={type} onChange={(v) => setType(v as QualityType | "all")} options={[{ value: "all", label: "All types" }, ...TYPES.map((t) => ({ value: t, label: `${t} (${typeCount(t)} open)` }))]} aria-label="Type" />
            </label>
            <label className="qa-sel">
              <span>Severity</span>
              <Select value={sev} onChange={(v) => setSev(v as QualityItem["severity"] | "all")} options={[{ value: "all", label: "All" }, ...SEVERITIES]} aria-label="Severity" />
            </label>
          </div>
        </div>
        {(focus || type !== "all" || sev !== "all" || needle) && (
          <div className="qa-active">
            {focus && <ActiveChip onClear={() => setFocus(null)}>{focus === "critical" ? "Critical snags and mandatory checks" : "Jobs with weekend work"}</ActiveChip>}
            {type !== "all" && <ActiveChip onClear={() => setType("all")}>Type: {type}</ActiveChip>}
            {sev !== "all" && <ActiveChip onClear={() => setSev("all")}>Severity: {sev}</ActiveChip>}
            {needle && <ActiveChip onClear={() => setQ("")}>Matching "{q.trim()}"</ActiveChip>}
          </div>
        )}
        <div className="qa-scroll">
          <Table
            cols={cols}
            rows={rows}
            rowKey={(x) => x.id}
            onRow={(x) => openItem(x.id)}
            selected={openId}
            dense
            initialSort={{ key: "sev", dir: 1 }}
            empty={focus === "weekend" ? "No register items on jobs with weekend work. Weekend supervision cover is shown above." : "Nothing in the register matches these filters."}
          />
        </div>
      </Card>

      {current && <ItemDrawer key={current.id} s={s} x={current} mode={mode} setMode={setMode} onClose={() => { setOpenId(null); setMode(null); }} />}
      {creating && <NewItem s={s} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); openItem(id); }} />}
    </OpsPage>
  );
}

function ActiveChip({ children, onClear }: { children: ReactNode; onClear: () => void }) {
  return (
    <button type="button" className="qa-active-chip" onClick={onClear} aria-label="Remove filter">
      {children}
      <Ico d={I.x} size={12} sw={2.2} />
    </button>
  );
}

/* ── supervision cover ───────────────────────────────────────────────── */

function SupervisionPanel({ s, gaps, focus }: { s: OpsState; gaps: Coverage[]; focus: boolean }) {
  const covered = useMemo(() => {
    const by = new Map<string, { date: string; jobId: string; lead: string }>();
    for (const x of s.shifts) if (x.kind === "site" && x.jobId && weekday(x.date) >= 5 && (x.lead || s.people.find((p) => p.id === x.person)?.kind === "supervisor")) by.set(x.date + x.jobId, { date: x.date, jobId: x.jobId, lead: x.person });
    return [...by.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [s]);
  return (
    <section className={cls("qa-panel", gaps.length ? "is-bad" : "is-ok", focus && "is-focus")} aria-label="Supervision cover">
      <header>
        <h2>
          Supervision cover <span>{gaps.length}</span>
        </h2>
        <p>Weekend work always needs a supervisor on site, and so does any site day with three or more people.</p>
      </header>
      {gaps.length ? (
        <ul>
          {gaps.map((g) => (
            <GapRow key={g.date + g.jobId} s={s} g={g} />
          ))}
        </ul>
      ) : (
        <p className="qa-clear">
          <Ico d={I.check} size={14} sw={2.2} /> Every weekend shift and every crew of three or more has a supervisor.
        </p>
      )}
      {covered.length > 0 && (
        <div className="qa-covered">
          <b>Weekend work covered</b>
          {covered.map((c) => (
            <span key={c.date + c.jobId}>
              {fmtDay(c.date)} <RefLink r={{ kind: "job", id: c.jobId }} />, {nameOf(s, c.lead)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function GapRow({ s, g }: { s: OpsState; g: Coverage }) {
  const [open, setOpen] = useState(false);
  const [sup, setSup] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const job = s.jobs.find((j) => j.id === g.jobId);
  const sups = s.people.filter((p) => p.kind === "supervisor");
  const where = (pid: string) => s.shifts.find((x) => x.person === pid && x.date === g.date);
  const opts = [
    { value: "", label: "Choose a supervisor" },
    ...sups
      .map((p) => ({ p, sh: where(p.id) }))
      .sort((a, b) => Number(!!a.sh) - Number(!!b.sh))
      .map(({ p, sh }) => ({ value: p.id, label: `${p.name}, ${sh ? (sh.kind === "leave" ? "on leave" : `on ${sh.label}`) : "free"} (${p.base})` })),
  ];
  return (
    <li>
      <div className="qa-gap">
        <div className="qa-gap-main">
          <span className="ops-row">
            <b>{fmtDay(g.date)}</b>
            {g.weekend && <Chip tone="bad">Weekend</Chip>}
            <RefLink r={{ kind: "job", id: g.jobId }} />
          </span>
          <span className="qa-gap-title">{job?.title}</span>
          <small>
            {g.people.length} rostered, no supervisor. Contracts manager {nameOf(s, job?.cm)}.
          </small>
        </div>
        <div className="qa-gap-side">
          <AvatarStack names={g.people.map((p) => nameOf(s, p))} size={22} />
          {!open && (
            <Btn size="sm" variant="primary" onClick={() => setOpen(true)}>
              Allocate supervisor
            </Btn>
          )}
        </div>
      </div>
      {open && (
        <form
          className="qa-inline"
          onSubmit={(e) => {
            e.preventDefault();
            if (!sup) return setErr("Choose who will supervise.");
            const sh = where(sup);
            if (sh?.kind === "leave") return setErr(`${nameOf(s, sup)} is on leave that day.`);
            ops.assignSupervisor(g.jobId, g.date, sup);
            setOpen(false);
          }}
        >
          <Field label={`Supervisor for ${fmtDay(g.date)}`} error={err} hint={where(sup) && where(sup)?.kind !== "leave" ? "They come off their other site that day." : undefined}>
            <Select value={sup} onChange={(v) => { setSup(v); setErr(null); }} options={opts} />
          </Field>
          <div className="ops-form-actions">
            <Btn variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Btn>
            <Btn variant="primary" type="submit">
              Allocate
            </Btn>
          </div>
        </form>
      )}
    </li>
  );
}

/* ── completion gate ─────────────────────────────────────────────────── */

function GatePanel({ s, jobs, onOpen }: { s: OpsState; jobs: OpsState["jobs"]; onOpen: (id: string) => void }) {
  const held = jobs.filter((j) => completionBlockers(s, j.id).length > 0).length;
  return (
    <section className={cls("qa-panel", held ? "is-warn" : "is-ok")} aria-label="Completion gate">
      <header>
        <h2>
          Completion gate <span>{held}</span>
        </h2>
        <p>A job cannot be signed off while a critical snag or a mandatory check is still open.</p>
      </header>
      {jobs.length ? (
        <ul>
          {jobs.map((j) => {
            const bl = completionBlockers(s, j.id);
            const items = s.quality.filter((x) => x.jobId === j.id && isBlocking(x));
            return (
              <li key={j.id} className="qa-gate">
                {j.photo ? <img src={j.photo} alt="" className="qa-gate-img" /> : <span className="qa-gate-img" aria-hidden="true" />}
                <div className="qa-gate-main">
                  <span className="ops-row">
                    <RefLink r={{ kind: "job", id: j.id }} />
                    <StageChip stage={j.stage} />
                  </span>
                  <span className="qa-gap-title">{j.title}</span>
                  {bl.length ? (
                    <ul className="qa-blockers">
                      {items.map((x) => (
                        <li key={x.id}>
                          <button type="button" onClick={() => onOpen(x.id)}>
                            <Ico d={I.flag} size={12} />
                            <span>
                              {x.mandatory ? "Mandatory check" : "Critical snag"}: {x.title}
                            </span>
                            <b>{x.id}</b>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="qa-ok">
                      <Ico d={I.check} size={13} sw={2.4} /> Clear to complete
                    </span>
                  )}
                </div>
                <div className="qa-gate-side">
                  {bl.length ? (
                    <Btn size="sm" variant="primary" onClick={() => onOpen(items[0].id)}>
                      Open {items[0].id}
                    </Btn>
                  ) : (
                    <Btn size="sm" onClick={() => openOps("Jobs", { id: j.id })}>
                      Open job
                    </Btn>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="qa-clear">No jobs are in testing or waiting for sign-off.</p>
      )}
    </section>
  );
}

/* ── one register item ───────────────────────────────────────────────── */

type Mode = null | "assign" | "evidence" | "signoff";

function ItemDrawer({ s, x, mode, setMode, onClose }: { s: OpsState; x: QualityItem; mode: Mode; setMode: (m: Mode) => void; onClose: () => void }) {
  const n = nextOf(x);
  const job = x.jobId ? s.jobs.find((j) => j.id === x.jobId) : undefined;
  const ticket = x.ticketId ? s.tickets.find((t) => t.id === x.ticketId) : undefined;
  const others = x.jobId ? completionBlockers(s, x.jobId) : [];
  const history = s.log.filter((l) => l.ref?.kind === "quality" && l.ref.id === x.id);

  const menu: MenuItem[] = [];
  if (x.status !== "Closed") {
    if (n.kind !== "assign") menu.push({ label: "Assign corrective work", icon: <Ico d={I.user} />, onSelect: () => setMode("assign") });
    if (n.kind !== "evidence") menu.push({ label: "Attach evidence", icon: <Ico d={I.camera} />, onSelect: () => setMode("evidence") });
    if (x.status !== "Awaiting inspection") menu.push({ label: "Request inspection", icon: <Ico d={I.flag} />, onSelect: () => ops.updateQuality(x.id, { status: "Awaiting inspection" }, `${x.id} inspection requested`) });
    if (n.kind !== "signoff") menu.push({ label: "Complete sign-off", icon: <Ico d={I.check} />, onSelect: () => setMode("signoff") });
  } else {
    menu.push({ label: "Reopen", icon: <Ico d={I.refresh} />, onSelect: () => ops.updateQuality(x.id, { status: "Open", closedBy: undefined }, `${x.id} reopened`) });
    menu.push({ label: "Attach evidence", icon: <Ico d={I.camera} />, onSelect: () => setMode("evidence") });
  }
  if (job) menu.push({ label: `Open ${job.id} in Jobs`, icon: <Ico d={I.arrow} />, onSelect: () => openOps("Jobs", { id: job.id }) });
  if (ticket) menu.push({ label: `Open ${ticket.id} in Small Works`, icon: <Ico d={I.arrow} />, onSelect: () => openOps("SmallWorks", { id: ticket.id }) });

  const runNext = () => {
    if (n.kind === "inspect") ops.updateQuality(x.id, { status: "Awaiting inspection" }, `${x.id} inspection requested from ${nameOf(s, "grainne")}`);
    else if (n.kind) setMode(n.kind === "assign" ? "assign" : n.kind === "evidence" ? "evidence" : "signoff");
  };

  return (
    <Drawer open onClose={onClose} width={600} title={x.title} sub={`${x.id}. ${x.type}, raised ${fmtDate(x.raised)}.`} actions={<Menu label="More actions" align="end" items={menu} trigger={(o, t) => <Btn size="sm" aria-expanded={o} onClick={t}>More</Btn>} />}>
      <div className="qa-d">
        {job?.photo && (
          <div className="qa-d-hero">
            <img src={job.photo} alt={job.title} />
            <div>
              <RefLink r={{ kind: "job", id: job.id }} />
              <b>{job.title}</b>
              <small>{job.site}</small>
            </div>
          </div>
        )}
        <div className="qa-d-chips">
          <Chip tone={SEV_TONE[x.severity]}>{x.severity}</Chip>
          <Chip tone={STATUS_TONE[x.status]} dot>
            {x.status}
          </Chip>
          {x.mandatory && <Chip tone="info">Mandatory before completion</Chip>}
          {x.status !== "Closed" && x.due < s.today && <Chip tone="bad">{daysBetween(x.due, s.today)} days overdue</Chip>}
        </div>

        {x.jobId && isBlocking(x) && (
          <div className="ops-hold">
            <h4>
              <Ico d={I.flag} /> Holding up completion of {x.jobId}
            </h4>
            <p>
              {others.length === 1 ? "This is the last item stopping the job being signed off." : `${others.length} items are stopping the job being signed off, this one included.`}
            </p>
          </div>
        )}

        {mode === "assign" && <AssignForm s={s} x={x} onDone={() => setMode(null)} />}
        {mode === "evidence" && <EvidenceForm x={x} onDone={() => setMode(null)} />}
        {mode === "signoff" && <SignOffForm s={s} x={x} onDone={() => setMode(null)} onNeedEvidence={() => setMode("evidence")} />}

        {!mode && n.kind && (
          <div className="qa-next">
            <div>
              <b>Next step</b>
              <span>
                {n.kind === "assign" && "Give the fix to someone with a date, so it does not sit in the register."}
                {n.kind === "inspect" && `When the work is done, ask ${nameOf(s, "grainne")} to inspect it.`}
                {n.kind === "evidence" && "A mandatory check needs evidence on file before it can be signed off."}
                {n.kind === "signoff" && "Inspected. Sign it off to close it."}
              </span>
            </div>
            <Btn variant="primary" onClick={runNext}>
              {n.label}
            </Btn>
          </div>
        )}
        {x.status === "Closed" && (
          <div className="qa-done">
            <Ico d={I.check} size={15} sw={2.4} /> Signed off by {nameOf(s, x.closedBy)}.
          </div>
        )}

        <section className="qa-d-sec">
          <h3>Details</h3>
          <dl className="ops-kv">
            <dt>Owner</dt>
            <dd>
              <Who id={x.owner} size={22} />
            </dd>
            <dt>Due</dt>
            <dd className={cls(x.status !== "Closed" && x.due < s.today && "ops-bad")}>{fmtDate(x.due)}</dd>
            <dt>Raised</dt>
            <dd>{fmtDate(x.raised)}</dd>
            <dt>Linked to</dt>
            <dd>{job ? `${job.id} ${job.title}` : ticket ? `${ticket.id} ${ticket.customer}, ${ticket.asset}` : "Nothing linked"}</dd>
            {job && (
              <>
                <dt>Contracts manager</dt>
                <dd>{nameOf(s, job.cm)}</dd>
              </>
            )}
          </dl>
        </section>

        <section className="qa-d-sec">
          <div className="qa-d-head">
            <h3>Evidence</h3>
            <span>{x.evidence.length}</span>
            {mode !== "evidence" && (
              <Btn size="sm" variant="ghost" icon={<Ico d={I.plus} size={13} />} onClick={() => setMode("evidence")}>
                Attach
              </Btn>
            )}
          </div>
          {x.evidence.length ? (
            <div className="ops-gallery">
              {x.evidence.map((e, i) => {
                const p = photoPath(e);
                return p ? (
                  <figure key={e + i}>
                    <img className="ops-photo" src={p} alt={e} loading="lazy" />
                    <figcaption>{e}</figcaption>
                  </figure>
                ) : (
                  <figure key={e + i} className="qa-file">
                    <Ico d={I.doc} size={18} />
                    <figcaption>{e}</figcaption>
                  </figure>
                );
              })}
            </div>
          ) : (
            <p className="qa-quiet">No evidence yet.</p>
          )}
        </section>

        {history.length > 0 && (
          <section className="qa-d-sec">
            <h3>History</h3>
            <ol className="ops-timeline">
              {history.map((l) => (
                <li key={l.id} className="is-accent">
                  {l.text}
                  <small>
                    {s.people.some((p) => p.id === l.who) ? nameOf(s, l.who) : l.who}, {fmtStamp(l.at)}
                  </small>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </Drawer>
  );
}

function FormBox({ title, children, submit, onCancel, onSubmit }: { title: string; children: ReactNode; submit: string; onCancel: () => void; onSubmit: () => void }) {
  return (
    <form
      className="qa-form"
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
        <Btn variant="primary" type="submit">
          {submit}
        </Btn>
      </div>
    </form>
  );
}

function AssignForm({ s, x, onDone }: { s: OpsState; x: QualityItem; onDone: () => void }) {
  const [owner, setOwner] = useState(x.owner);
  const [due, setDue] = useState(x.due >= s.today ? x.due : addDays(s.today, 2));
  const [err, setErr] = useState<{ owner?: string; due?: string }>({});
  return (
    <FormBox
      title="Assign corrective work"
      submit="Assign"
      onCancel={onDone}
      onSubmit={() => {
        const e: typeof err = {};
        if (!owner) e.owner = "Choose who fixes it.";
        if (!due || due < s.today) e.due = "Pick today or a later date.";
        setErr(e);
        if (Object.keys(e).length) return;
        ops.updateQuality(x.id, { owner, due, status: "In progress" }, `${x.id} assigned to ${nameOf(s, owner)}, due ${fmtDate(due)}`);
        onDone();
      }}
    >
      <div className="ops-form">
        <Field label="Who fixes it" error={err.owner}>
          <Select value={owner} onChange={setOwner} options={[{ value: "", label: "Choose" }, ...peopleOptions(s, ["supervisor", "electrician", "cm", "quality"])]} />
        </Field>
        <Field label="Due" error={err.due}>
          <Input type="date" value={due} min={s.today} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
    </FormBox>
  );
}

function EvidenceForm({ x, onDone }: { x: QualityItem; onDone: () => void }) {
  const [photo, setPhoto] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <FormBox
      title="Attach evidence"
      submit="Attach photo"
      onCancel={onDone}
      onSubmit={() => {
        if (!photo) return setErr("Pick a photo from site.");
        ops.addEvidence(x.id, photo.replace("/sites/", ""));
        onDone();
      }}
    >
      <GroupField label="Site photo" error={err} hint="Photos sent in from site.">
        <PhotoPick value={photo} onChange={(v) => { setPhoto(v); setErr(null); }} label="Choose a site photo" />
      </GroupField>
    </FormBox>
  );
}

function SignOffForm({ s, x, onDone, onNeedEvidence }: { s: OpsState; x: QualityItem; onDone: () => void; onNeedEvidence: () => void }) {
  const [by, setBy] = useState("grainne");
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<{ by?: string; ok?: string }>({});
  const needsEvidence = !!x.mandatory && !x.evidence.length;
  const blockersNow = x.jobId ? completionBlockers(s, x.jobId) : [];
  const clears = !!x.jobId && isBlocking(x) && blockersNow.length === 1;
  return (
    <FormBox
      title="Complete sign-off"
      submit="Sign off and close"
      onCancel={onDone}
      onSubmit={() => {
        const e: typeof err = {};
        if (!by) e.by = "Choose who is signing off.";
        if (!ok) e.ok = "Confirm the work has been checked.";
        setErr(e);
        if (needsEvidence || Object.keys(e).length) return;
        ops.updateQuality(x.id, { status: "Closed", closedBy: by }, `${x.id} signed off by ${nameOf(s, by)}`);
        if (x.jobId && completionBlockers(getOps(), x.jobId).length === 0 && isBlocking(x)) toast(`${x.jobId} is now clear to complete`);
        onDone();
      }}
    >
      {needsEvidence && (
        <div className="qa-warn" role="alert">
          <span>This is a mandatory check with no evidence on file. Attach the certificate or a photo first.</span>
          <Btn size="sm" onClick={onNeedEvidence}>
            Attach evidence
          </Btn>
        </div>
      )}
      <Field label="Signed off by" error={err.by}>
        <Select value={by} onChange={setBy} options={[{ value: "", label: "Choose" }, ...peopleOptions(s, ["quality", "supervisor", "cm"])]} />
      </Field>
      <div className={cls("qa-check", err.ok && "is-error")}>
        <Check checked={ok} onChange={setOk} label="Work checked" />
        <span>I have checked the work and the evidence.</span>
        {err.ok && <small>{err.ok}</small>}
      </div>
      {clears && <p className="qa-note">This is the last item holding {x.jobId}. Closing it clears the job for completion.</p>}
    </FormBox>
  );
}

/* ── new register item ───────────────────────────────────────────────── */

function NewItem({ s, onClose, onCreated }: { s: OpsState; onClose: () => void; onCreated: (id: string) => void }) {
  const [type, setType] = useState<QualityType>("Snag");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<QualityItem["severity"]>("Major");
  const [link, setLink] = useState("");
  const [owner, setOwner] = useState("grainne");
  const [due, setDue] = useState(addDays(s.today, 3));
  const [mandatory, setMandatory] = useState(false);
  const [photo, setPhoto] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  const linkOpts = [
    { value: "", label: "Choose a job or ticket" },
    ...s.jobs.filter((j) => j.stage !== "Completed").map((j) => ({ value: "job:" + j.id, label: `${j.id} ${j.title}` })),
    ...s.tickets.filter((t) => t.status !== "Completed").map((t) => ({ value: "ticket:" + t.id, label: `${t.id} ${t.customer}, ${t.asset}` })),
  ];
  return (
    <Drawer open onClose={onClose} width={620} title="Record a quality issue" sub="Goes on the register with an owner and a due date.">
      <form
        className="qa-new"
        onSubmit={(e) => {
          e.preventDefault();
          const er: Record<string, string> = {};
          if (title.trim().length < 6) er.title = "Describe the issue in a few words.";
          if (!link) er.link = "Link it to the job or ticket it belongs to.";
          if (!owner) er.owner = "Choose an owner.";
          if (!due) er.due = "Pick a due date.";
          setErr(er);
          if (Object.keys(er).length) return;
          const [kind, id] = link.split(":");
          const newId = ops.addQuality({
            ...(kind === "job" ? { jobId: id } : { ticketId: id }),
            type,
            title: title.trim(),
            severity,
            owner,
            due,
            mandatory: mandatory || type === "Mandatory check",
            evidence: photo ? [photo.replace("/sites/", "")] : [],
          });
          onCreated(newId);
        }}
      >
        <div className="ops-form">
          <Field label="Type">
            <Select value={type} onChange={(v) => { setType(v as QualityType); if (v === "Mandatory check") setMandatory(true); }} options={TYPES} />
          </Field>
          <Field label="Severity" hint={severity === "Critical" ? "A critical snag stops the job being completed." : undefined}>
            <Select value={severity} onChange={(v) => setSeverity(v as QualityItem["severity"])} options={SEVERITIES} />
          </Field>
          <div className="is-wide">
            <Field label="What is wrong" error={err.title}>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Fire stopping missing at riser penetrations, Level 2" />
            </Field>
          </div>
          <div className="is-wide">
            <Field label="Job or ticket" error={err.link}>
              <Select value={link} onChange={setLink} options={linkOpts} />
            </Field>
          </div>
          <Field label="Owner" error={err.owner}>
            <Select value={owner} onChange={setOwner} options={[{ value: "", label: "Choose" }, ...peopleOptions(s, ["quality", "supervisor", "cm", "electrician"])]} />
          </Field>
          <Field label="Due" error={err.due}>
            <Input type="date" value={due} min={s.today} onChange={(e) => setDue(e.target.value)} />
          </Field>
          <div className="is-wide qa-check">
            <Check checked={mandatory || type === "Mandatory check"} onChange={setMandatory} label="Mandatory before completion" />
            <span>Mandatory before the job can be completed</span>
          </div>
          <div className="is-wide">
            <GroupField label="Photo (optional)">
              <PhotoPick value={photo} onChange={(v) => setPhoto(v === photo ? "" : v)} label="Choose a site photo" />
            </GroupField>
          </div>
        </div>
        <div className="ops-form-actions">
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn variant="primary" type="submit">
            Add to register
          </Btn>
        </div>
      </form>
    </Drawer>
  );
}
