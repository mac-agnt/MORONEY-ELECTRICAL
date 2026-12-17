/* The roster's two drawers: editing one person's day, and choosing who covers a piece of work
   (a supervisor for an unsupervised job-day, or crew for unallocated work). */

import { useState } from "react";
import { Btn, Check, Chip, Drawer, Seg } from "../../../../components/ui";
import { activeJobs, clashes, hoursFor, nameOf, openTickets, person, rosterWeek } from "../../../../ops/calc";
import { ops, toast, useOps } from "../../../../ops/store";
import { addDays, dayLong, dayShort, fmtDate } from "../../../../ops/time";
import type { Job, Shift, WorkNeed } from "../../../../ops/types";
import { Field, I, Ico, Input, Select, Who, cls } from "../kit";
import { assignNeed, availability, candidates, crewProposed, patchShift, putShift, removeShift, shiftTag, superviseProposed, type Avail, type Mode } from "./model";

const AV_TONE: Record<Avail["state"], "ok" | "warn" | "bad" | "neutral" | "info"> = { free: "ok", office: "ok", site: "warn", training: "info", leave: "bad" };

/* ── one person's day ─────────────────────────────────────────────── */

type Kind = "site" | "ticket" | "office" | "training" | "leave";

export function CellEditor({ target, mode, dates, onClose }: { target: { pid: string; date: string } | null; mode: Mode; dates: string[]; onClose: () => void }) {
  const s = useOps();
  const p = target ? person(s, target.pid) : undefined;
  return (
    <Drawer open={!!(target && p)} onClose={onClose} width={520} title={p ? p.name : ""} sub={target && p ? `${dayLong(target.date)} ${fmtDate(target.date)} · ${p.role}, based in ${p.base}${mode === "proposed" ? " · Proposed roster" : ""}` : undefined}>
      {target && p && <CellBody key={target.pid + target.date + mode} pid={target.pid} date={target.date} mode={mode} dates={dates} onClose={onClose} />}
    </Drawer>
  );
}

function CellBody({ pid, date, mode, dates, onClose }: { pid: string; date: string; mode: Mode; dates: string[]; onClose: () => void }) {
  const s = useOps();
  const p = person(s, pid)!;
  const shifts = mode === "live" ? s.shifts : s.proposed || [];
  const mine = shifts.filter((x) => x.person === pid && x.date === date);
  const cl = clashes(s, shifts).filter((c) => c.person === pid && c.date === date);
  const site = mine.find((x) => x.kind === "site");
  const onLeave = mine.some((x) => x.kind === "leave");
  const jobs = activeJobs(s).sort((a, b) => Number(b.region === p.base) - Number(a.region === p.base) || a.id.localeCompare(b.id));
  const tickets = openTickets(s).sort((a, b) => Number(b.region === p.base) - Number(a.region === p.base));
  const [kind, setKind] = useState<Kind>(site?.ticketId ? "ticket" : site ? "site" : "site");
  const [job, setJob] = useState(site?.jobId || jobs[0]?.id || "");
  const [ticket, setTicket] = useState(site?.ticketId || tickets[0]?.id || "");
  const [hours, setHours] = useState(String(site?.hours ?? (dates.indexOf(date) >= 5 ? 10 : 8.5)));
  const [lead, setLead] = useState(!!site?.lead || p.kind === "supervisor");
  const [err, setErr] = useState<string | null>(null);
  const others = s.people.filter((x) => x.kind === "supervisor" || x.kind === "electrician" || x.kind === "apprentice");
  const mon = dates[0];

  const save = () => {
    const h = Number(hours);
    if (kind !== "leave" && (!isFinite(h) || h <= 0 || h > 14)) return setErr("Hours must be between 0.5 and 14.");
    const j = s.jobs.find((x) => x.id === job);
    const t = s.tickets.find((x) => x.id === ticket);
    if (kind === "site" && !j) return setErr("Pick a job.");
    if (kind === "ticket" && !t) return setErr("Pick a ticket.");
    setErr(null);
    const spec =
      kind === "site"
        ? { kind: "site" as const, jobId: j!.id, label: lead ? `${j!.id} supervising` : `${j!.id} ${j!.title.split(",")[0]}`, hours: h, lead: lead || undefined }
        : kind === "ticket"
          ? { kind: "site" as const, ticketId: t!.id, label: `${t!.id} ${t!.customer}`, hours: h }
          : kind === "office"
            ? { kind: "office" as const, label: "Yard and stores, Cillin Hill", hours: h }
            : kind === "training"
              ? { kind: "training" as const, label: "Training", hours: h }
              : { kind: "leave" as const, label: "Annual leave", hours: 0 };
    putShift(mode, pid, date, spec);
    toast(`${p.name.split(" ")[0]}, ${dayShort(date)} ${fmtDate(date).slice(0, 5)}: ${kind === "leave" ? "leave" : spec.label}`);
    onClose();
  };

  return (
    <div className="rs-ed">
      <div className="rs-ed-who">
        <Who id={pid} sub={`${p.skills.join(", ")}`} />
        <span className="ops-num">{hoursFor(s, pid, mon, shifts)} h this week</span>
      </div>

      {cl.length > 0 && (
        <div className="rs-warn is-bad" role="note">
          <Ico d={I.flag} size={14} />
          {cl.map((c) => c.text).join(". ")}.
        </div>
      )}

      <section className="rs-ed-block">
        <h3>On this day</h3>
        {mine.length ? (
          mine.map((sh) => <EntryRow key={sh.id} sh={sh} mode={mode} dates={dates} others={others.map((o) => ({ value: o.id, label: o.name }))} />)
        ) : (
          <p className="ops-muted rs-none">Nothing rostered.</p>
        )}
      </section>

      <section className="rs-ed-block">
        <h3>{mine.some((x) => x.kind !== "leave") ? "Replace with" : "Roster"}</h3>
        <Seg
          size="sm"
          label="Type"
          value={kind}
          onPick={(v) => setKind(v as Kind)}
          items={[
            { id: "site", label: "Job" },
            { id: "ticket", label: "Small works" },
            { id: "office", label: "Yard" },
            { id: "training", label: "Training" },
            { id: "leave", label: "Leave" },
          ]}
        />
        <div className="ops-form">
          {kind === "site" && (
            <Field label="Job" hint={`${p.base} jobs first`}>
              <Select value={job} onChange={setJob} options={jobs.map((j) => ({ value: j.id, label: `${j.id} ${j.title}, ${j.region}` }))} />
            </Field>
          )}
          {kind === "ticket" && (
            <Field label="Ticket">
              <Select value={ticket} onChange={setTicket} options={tickets.map((t) => ({ value: t.id, label: `${t.id} ${t.customer}, ${t.region}` }))} />
            </Field>
          )}
          {kind !== "leave" && (
            <Field label="Hours" error={err}>
              <Input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} />
            </Field>
          )}
          {kind === "site" && (
            <div className="is-wide rs-check">
              <Check checked={lead} onChange={setLead} label="Supervising on site" />
              <span>Supervising on site (counts as supervisor cover for this job-day)</span>
            </div>
          )}
        </div>
        {onLeave && kind !== "leave" && (
          <div className="rs-warn is-warn">
            <Ico d={I.flag} size={14} />
            {p.name.split(" ")[0]} is on leave in Blip that day. Saving puts them on the roster as well, which shows as a clash.
          </div>
        )}
        {kind === "leave" && <p className="rs-note">Leave is normally imported from Blip. Adding it here removes any work rostered that day.</p>}
        <div className="ops-form-actions">
          {mine.some((x) => x.kind !== "leave") && (
            <Btn
              variant="ghost"
              onClick={() => {
                putShift(mode, pid, date, null);
                toast(`${p.name.split(" ")[0]} cleared for ${dayShort(date)}`);
                onClose();
              }}
            >
              Clear the day
            </Btn>
          )}
          <Btn variant="primary" onClick={save}>
            {onLeave && kind !== "leave" ? "Save anyway" : "Save"}
          </Btn>
        </div>
      </section>
    </div>
  );
}

function EntryRow({ sh, mode, dates, others }: { sh: Shift; mode: Mode; dates: string[]; others: { value: string; label: string }[] }) {
  const [to, setTo] = useState({ person: sh.person, date: sh.date });
  const moved = to.person !== sh.person || to.date !== sh.date;
  return (
    <div className={cls("rs-entry", "is-" + sh.kind)}>
      <div className="rs-entry-top">
        <span className={cls("rs-shift", "is-" + sh.kind, sh.lead && "is-lead")}>
          <b>{shiftTag(sh)}</b>
        </span>
        <span className="rs-entry-label">
          {sh.label}
          <small>{sh.hours ? `${sh.hours} h` : "Full day"}</small>
        </span>
        <Btn
          size="sm"
          variant="ghost"
          onClick={() => {
            removeShift(mode, sh.id);
            toast("Entry removed");
          }}
        >
          Remove
        </Btn>
      </div>
      {sh.kind === "site" && sh.jobId && (
        <div className="rs-check">
          <Check checked={!!sh.lead} onChange={(v) => patchShift(mode, sh.id, { lead: v || undefined, label: v ? `${sh.jobId} supervising` : sh.label.replace(" supervising", "") })} label="Supervising" />
          <span>Supervising this job today</span>
        </div>
      )}
      {sh.kind !== "leave" && (
        <div className="rs-move">
          <Field label="Move to">
            <Select value={to.person} onChange={(v) => setTo({ ...to, person: v })} options={others} />
          </Field>
          <Field label="Day">
            <Select value={to.date} onChange={(v) => setTo({ ...to, date: v })} options={dates.map((d) => ({ value: d, label: `${dayShort(d)} ${fmtDate(d)}` }))} />
          </Field>
          <Btn
            size="sm"
            variant="secondary"
            disabled={!moved}
            onClick={() => {
              patchShift(mode, sh.id, { person: to.person, date: to.date });
              toast(`Moved to ${others.find((o) => o.value === to.person)?.label.split(" ")[0]}, ${dayShort(to.date)}`);
            }}
          >
            Move
          </Btn>
        </div>
      )}
    </div>
  );
}

/* ── who covers it ────────────────────────────────────────────────── */

export type AssignTarget = { kind: "gap"; jobId: string; date: string; mode: Mode } | { kind: "need"; need: WorkNeed } | { kind: "job"; job: Job; dates: string[] };

export function AssignDrawer({ target, onClose }: { target: AssignTarget | null; onClose: () => void }) {
  const s = useOps();
  let title = "";
  let sub = "";
  if (target?.kind === "gap") {
    const j = s.jobs.find((x) => x.id === target.jobId);
    title = `Allocate a supervisor to ${target.jobId}`;
    sub = `${j?.title || ""} · ${dayLong(target.date)} ${fmtDate(target.date)}${target.mode === "proposed" ? " · Proposed roster" : ""}`;
  } else if (target?.kind === "need") {
    title = target.need.needsSupervisor ? "Allocate a supervisor" : "Assign unallocated work";
    sub = `${target.need.label} · ${dayLong(target.need.date)} ${fmtDate(target.need.date)}`;
  } else if (target?.kind === "job") {
    title = `Crew for ${target.job.id}`;
    sub = `${target.job.title} · next week · Proposed roster`;
  }
  return (
    <Drawer open={!!target} onClose={onClose} width={560} title={title} sub={sub}>
      {target && <AssignBody key={JSON.stringify(target)} target={target} onClose={onClose} />}
    </Drawer>
  );
}

function AssignBody({ target, onClose }: { target: AssignTarget; onClose: () => void }) {
  const s = useOps();
  const [anyRegion, setAnyRegion] = useState(false);
  const [anySkill, setAnySkill] = useState(false);
  const [pick, setPick] = useState<string | null>(null);

  const mode: Mode = target.kind === "gap" ? target.mode : target.kind === "job" ? "proposed" : "live";
  const shifts = mode === "live" ? s.shifts : s.proposed || [];
  const supervisors = target.kind === "gap" || (target.kind === "need" && target.need.needsSupervisor);
  const date = target.kind === "gap" ? target.date : target.kind === "need" ? target.need.date : target.dates[0];
  const job = target.kind === "gap" ? s.jobs.find((j) => j.id === target.jobId) : target.kind === "job" ? target.job : target.need.jobId ? s.jobs.find((j) => j.id === target.need.jobId) : undefined;
  const region = target.kind === "need" ? target.need.region : job?.region || "Kilkenny";
  const skill = target.kind === "need" ? target.need.skill : undefined;
  const onSite = target.kind === "gap" ? shifts.filter((x) => x.date === target.date && x.jobId === target.jobId && x.kind === "site") : [];
  const freeDays = (pid: string) => (target.kind === "job" ? target.dates.filter((d) => ["free", "office"].includes(availability(s, pid, d, shifts).state)).length : 0);

  const list = candidates(s, { date, region, skill, shifts, supervisors, anyRegion: anyRegion || supervisors, anySkill })
    .filter((c) => !(target.kind === "gap" && onSite.some((x) => x.person === c.p.id)))
    .sort((a, b) => (target.kind === "job" ? freeDays(b.p.id) - freeDays(a.p.id) : 0) || Number(b.local) - Number(a.local));
  const chosen = list.find((c) => c.p.id === pick);

  const confirm = () => {
    if (!chosen) return;
    const pid = chosen.p.id;
    if (target.kind === "gap") {
      if (target.mode === "live") ops.assignSupervisor(target.jobId, target.date, pid);
      else {
        superviseProposed(target.jobId, target.date, pid);
        toast(`${chosen.p.name} will supervise ${target.jobId} in the proposal`);
      }
    } else if (target.kind === "need") {
      assignNeed(target.need, pid);
      if (!target.need.needsSupervisor) toast(`${chosen.p.name} assigned to ${target.need.label.split(" ")[0]}`);
    } else {
      const n = crewProposed(target.job, pid, target.dates);
      toast(`${chosen.p.name} on ${target.job.id} for ${n} day${n === 1 ? "" : "s"} in the proposal`);
    }
    onClose();
  };

  return (
    <div className="rs-ed">
      {target.kind === "gap" && (
        <div className="rs-warn is-bad">
          <Ico d={I.flag} size={14} />
          {onSite.length} {onSite.length === 1 ? "person" : "people"} rostered ({onSite.map((x) => nameOf(s, x.person).split(" ")[0]).join(", ")}) and nobody supervising. {job && `${job.title}, ${job.site}. Contracts manager ${nameOf(s, job.cm)}.`}
        </div>
      )}
      {target.kind === "need" && (
        <dl className="ops-kv rs-kv">
          <dt>Work</dt>
          <dd>{target.need.label}</dd>
          <dt>People needed</dt>
          <dd>{target.need.people}</dd>
          <dt>Skill</dt>
          <dd>{target.need.skill || "Any"}</dd>
          <dt>Region</dt>
          <dd>{target.need.region}</dd>
        </dl>
      )}
      {target.kind === "job" && <p className="rs-note">{target.job.title} has no crew in the proposal. The person you pick goes on it every day next week that they are free or unallocated.</p>}

      <div className="rs-filters">
        <span>
          {list.length} {supervisors ? "supervisors and contracts managers" : `people${skill ? ` with ${skill}` : ""}${anyRegion ? "" : ` based in ${region}`}`}
        </span>
        {!supervisors && (
          <div className="ops-row">
            <label className="rs-check">
              <Check checked={anyRegion} onChange={setAnyRegion} label="Include other regions" />
              <span>Other regions</span>
            </label>
            {skill && (
              <label className="rs-check">
                <Check checked={anySkill} onChange={setAnySkill} label="Include people without the skill" />
                <span>Without {skill}</span>
              </label>
            )}
          </div>
        )}
      </div>

      <div className="rs-cands" role="radiogroup" aria-label="Candidates">
        {list.map((c) => {
          const blocked = c.a.state === "leave";
          const fd = freeDays(c.p.id);
          return (
            <button key={c.p.id} type="button" role="radio" aria-checked={pick === c.p.id} disabled={blocked || (target.kind === "job" && fd === 0)} className={cls("rs-cand", pick === c.p.id && "is-on")} onClick={() => setPick(c.p.id)}>
              <Who id={c.p.id} sub={`${c.p.kind === "cm" ? "Contracts manager" : c.p.role} · ${c.p.base}${c.local ? "" : `, travel to ${region}`}`} />
              <span className="rs-cand-meta">
                {target.kind === "job" ? <Chip tone={fd ? "ok" : "neutral"}>{fd} free day{fd === 1 ? "" : "s"}</Chip> : <Chip tone={AV_TONE[c.a.state]} dot>{c.a.text}</Chip>}
                <small>{hoursFor(s, c.p.id, date < addDays(rosterWeek(s), 7) ? rosterWeek(s) : addDays(rosterWeek(s), 7), shifts)} h this week</small>
              </span>
            </button>
          );
        })}
        {!list.length && <p className="ops-muted rs-none">Nobody matches. Include other regions{skill ? " or people without the skill" : ""}.</p>}
      </div>

      {chosen && (
        <div className="rs-confirm">
          <p>
            {target.kind === "job" ? (
              <>Put <b>{chosen.p.name}</b> on {target.job.id} for {freeDays(chosen.p.id)} day{freeDays(chosen.p.id) === 1 ? "" : "s"} next week.</>
            ) : (
              <>
                <b>{chosen.p.name}</b> {supervisors ? "supervises" : "covers"} {target.kind === "gap" ? target.jobId : target.need.label} on {dayLong(date)} {fmtDate(date)}.
              </>
            )}
          </p>
          {target.kind !== "job" && chosen.a.state === "site" && <p className="rs-note">This takes {chosen.p.name.split(" ")[0]} off {chosen.a.shift?.jobId || chosen.a.shift?.label} that day.</p>}
          {mode === "live" && <p className="rs-note">The roster and coverage update straight away. No message is sent to anyone.</p>}
          <div className="ops-form-actions">
            <Btn variant="ghost" onClick={() => setPick(null)}>
              Cancel
            </Btn>
            <Btn variant="primary" onClick={confirm}>
              {supervisors ? "Allocate supervisor" : "Assign"}
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
