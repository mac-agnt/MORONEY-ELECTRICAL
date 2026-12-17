/* The forms behind Jobs & Contracts: create a job, change a stage (with the block form), record an
   update, edit a blocker and assign a contracts manager. Each one writes through the ops store. */

import { useState } from "react";
import { Btn, Drawer } from "../../../../components/ui";
import { ops, useOps } from "../../../../ops/store";
import { CM_JOB_LIMIT, cmLoads, completionBlockers, nameOf } from "../../../../ops/calc";
import { addDays, eur, fmtDate } from "../../../../ops/time";
import { STAGES, type Dept, type Region, type Stage } from "../../../../ops/types";
import { Field, I, Ico, Input, Select, TextArea, cls, peopleOptions } from "../kit";

export const REGIONS: Region[] = ["Kilkenny", "Carlow", "Waterford", "Wexford", "Dublin"];
export const DEPTS: Dept[] = ["Commercial", "Industrial", "Residential", "Small Works", "Public Lighting"];
const OWNER_KINDS = ["director", "coordinator", "finance", "cm", "estimator", "purchasing", "quality", "supervisor"];

type Errs = Record<string, string | null>;
const anyErr = (e: Errs) => Object.values(e).some(Boolean);

/* ── create a job ──────────────────────────────────────────────────── */

export function CreateJobDrawer({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const s = useOps();
  const blank = { title: "", client: "", site: "", region: "Kilkenny" as Region, dept: "Commercial" as Dept, cm: "orla", contract: "", budgetPct: "82", start: addDays(s.today, 7), finish: addDays(s.today, 77) };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<Errs>({});
  const up = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const loads = cmLoads(s);

  const submit = () => {
    const contract = Number(String(f.contract).replace(/[€,\s]/g, ""));
    const pctN = Number(f.budgetPct);
    const e: Errs = {
      title: f.title.trim().length < 4 ? "Give the job a title of at least four characters." : null,
      client: !f.client.trim() ? "Enter the client." : null,
      site: !f.site.trim() ? "Enter the site address." : null,
      contract: !contract || contract < 1000 ? "Enter the contract value in euro, at least €1,000." : null,
      budgetPct: !pctN || pctN < 50 || pctN > 98 ? "Budget is a share of the contract between 50 and 98%." : null,
      start: !f.start ? "Pick a start date." : null,
      finish: !f.finish ? "Pick a finish date." : f.finish <= f.start ? "Finish must be after the start." : null,
    };
    setErr(e);
    if (anyErr(e)) return;
    const id = ops.createJob({ title: f.title.trim(), client: f.client.trim(), site: f.site.trim(), region: f.region, dept: f.dept, cm: f.cm, contract, budgetPct: pctN / 100, start: f.start, finish: f.finish });
    setF(blank);
    onClose();
    onCreated(id);
  };

  const contractN = Number(String(f.contract).replace(/[€,\s]/g, "")) || 0;
  return (
    <Drawer open={open} onClose={onClose} title="New job" sub="Starts at Awarded. The budget is split by the department's usual labour and materials mix." width={620}>
      <div className="ops-form">
        <Field label="Job title" error={err.title}>
          <Input value={f.title} onChange={(e) => up("title")(e.target.value)} placeholder="e.g. Unit 9 office fit-out" autoFocus />
        </Field>
        <Field label="Client" error={err.client}>
          <Input value={f.client} onChange={(e) => up("client")(e.target.value)} placeholder="e.g. Barrow Valley Developments" />
        </Field>
        <Field label="Site" error={err.site}>
          <Input value={f.site} onChange={(e) => up("site")(e.target.value)} placeholder="Street, town" />
        </Field>
        <Field label="Region">
          <Select value={f.region} onChange={(v) => up("region")(v)} options={REGIONS} />
        </Field>
        <Field label="Department">
          <Select value={f.dept} onChange={(v) => up("dept")(v)} options={DEPTS} />
        </Field>
        <Field label="Contracts manager" hint={(() => { const l = loads.find((x) => x.id === f.cm); return l ? `${l.jobs} active jobs now (limit ${CM_JOB_LIMIT - 1})` : undefined; })()}>
          <Select value={f.cm} onChange={(v) => up("cm")(v)} options={peopleOptions(s, ["cm"])} />
        </Field>
        <Field label="Contract value (€)" error={err.contract}>
          <Input inputMode="numeric" value={f.contract} onChange={(e) => up("contract")(e.target.value)} placeholder="250000" />
        </Field>
        <Field label="Budget (% of contract)" error={err.budgetPct} hint={contractN ? `Budget ${eur(Math.round((contractN * (Number(f.budgetPct) || 0)) / 100))}` : "Usually 80 to 86%"}>
          <Input inputMode="numeric" value={f.budgetPct} onChange={(e) => up("budgetPct")(e.target.value)} />
        </Field>
        <Field label="Start" error={err.start}>
          <Input type="date" value={f.start} onChange={(e) => up("start")(e.target.value)} />
        </Field>
        <Field label="Finish" error={err.finish}>
          <Input type="date" value={f.finish} onChange={(e) => up("finish")(e.target.value)} />
        </Field>
      </div>
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={onClose}>
          Cancel
        </Btn>
        <Btn variant="primary" onClick={submit}>
          Create job
        </Btn>
      </div>
    </Drawer>
  );
}

/* ── change stage (blocking needs the four fields) ─────────────────── */

export function BlockFields({ v, set, err }: { v: { reason: string; owner: string; nextAction: string; reviewDate: string }; set: (k: "reason" | "owner" | "nextAction" | "reviewDate", val: string) => void; err: Errs }) {
  const s = useOps();
  return (
    <div className="ops-form">
      <Field label="What is holding it up" error={err.reason}>
        <TextArea value={v.reason} onChange={(e) => set("reason", e.target.value)} placeholder="e.g. ESB Networks connection date not confirmed" />
      </Field>
      <Field label="Accountable owner" error={err.owner}>
        <Select value={v.owner} onChange={(x) => set("owner", x)} options={[{ value: "", label: "Choose who owns it" }, ...peopleOptions(s, OWNER_KINDS)]} />
      </Field>
      <Field label="Review date" error={err.reviewDate}>
        <Input type="date" value={v.reviewDate} onChange={(e) => set("reviewDate", e.target.value)} />
      </Field>
      <div className="is-wide">
        <Field label="Next action" error={err.nextAction}>
          <Input value={v.nextAction} onChange={(e) => set("nextAction", e.target.value)} placeholder="The one thing that unblocks it, and who does it" />
        </Field>
      </div>
    </div>
  );
}

export function validateBlock(v: { reason: string; owner: string; nextAction: string; reviewDate: string }, today: string): Errs {
  return {
    reason: v.reason.trim().length < 6 ? "Say what is holding the job up." : null,
    owner: !v.owner ? "Choose who is accountable." : null,
    nextAction: v.nextAction.trim().length < 4 ? "Say what happens next." : null,
    reviewDate: !v.reviewDate ? "Pick a review date." : v.reviewDate < today ? "The review date cannot be in the past." : null,
  };
}

export function StageDrawer({ jobId, initial, onClose }: { jobId: string | null; initial?: Stage; onClose: () => void }) {
  const s = useOps();
  const job = jobId ? s.jobs.find((j) => j.id === jobId) : undefined;
  return (
    <Drawer open={!!job} onClose={onClose} title={job ? `Change stage, ${job.id}` : ""} sub={job ? `${job.title}. Now at ${job.stage}.` : undefined} width={600}>
      {job && <StageForm key={job.id + (initial || "")} jobId={job.id} initial={initial} onDone={onClose} />}
    </Drawer>
  );
}

function StageForm({ jobId, initial, onDone }: { jobId: string; initial?: Stage; onDone: () => void }) {
  const s = useOps();
  const job = s.jobs.find((j) => j.id === jobId)!;
  const [stage, setStage] = useState<Stage>(initial || job.stage);
  const [b, setB] = useState({ reason: "", owner: job.cm, nextAction: "", reviewDate: addDays(s.today, 3) });
  const [err, setErr] = useState<Errs>({});
  const [refusal, setRefusal] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const blockers = completionBlockers(s, jobId);
  const needsConfirm = stage === "Completed" || stage === "Ready for Sign-off";

  const apply = () => {
    if (stage === "Blocked") {
      const e = validateBlock(b, s.today);
      setErr(e);
      if (anyErr(e)) return;
    }
    if (needsConfirm && !confirming) {
      setConfirming(true);
      return;
    }
    const r = ops.setStage(jobId, stage, stage === "Blocked" ? b : undefined);
    if (r) {
      setRefusal(r);
      setConfirming(false);
      return;
    }
    onDone();
  };

  return (
    <div className="ops-stack">
      <div className="jc-stagepick" role="radiogroup" aria-label="New stage">
        {STAGES.map((st, i) => (
          <button key={st} type="button" role="radio" aria-checked={stage === st} className={cls("jc-stageopt", stage === st && "is-on", job.stage === st && "is-now", st === "Blocked" && "is-bad")} onClick={() => { setStage(st); setRefusal(null); setConfirming(false); }}>
            <span className="jc-stageopt-n">{i + 1}</span>
            {st}
            {job.stage === st && <small>Now</small>}
          </button>
        ))}
      </div>

      {stage === "Blocked" && (
        <>
          <p className="jc-formnote">A blocked job shows "What is holding this job up?" at the top of its record until it is unblocked. All four fields are required.</p>
          <BlockFields v={b} set={(k, v) => setB((p) => ({ ...p, [k]: v }))} err={err} />
        </>
      )}

      {(stage === "Completed" || stage === "Ready for Sign-off") && (
        <div className={cls("jc-checks", blockers.length ? "is-bad" : "is-ok")}>
          <b>{blockers.length ? `${blockers.length} open item${blockers.length === 1 ? "" : "s"} stop completion` : "No mandatory checks or critical snags are open"}</b>
          {blockers.length > 0 && (
            <ul>
              {blockers.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          {blockers.length > 0 && stage === "Ready for Sign-off" && <span>You can move it to Ready for Sign-off, but it cannot be completed until these are closed.</span>}
        </div>
      )}

      {refusal && (
        <div className="jc-refusal" role="alert">
          <Ico d={I.x} size={14} />
          <span>
            <b>Not moved.</b> {refusal}
          </span>
        </div>
      )}

      {confirming && (
        <div className="jc-confirm" role="alert">
          Move {jobId} from {job.stage} to {stage}?{stage === "Completed" ? " Progress will be set to 100% and it leaves the active list." : " Quality will be asked to inspect before sign-off."}
        </div>
      )}

      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={confirming ? () => setConfirming(false) : onDone}>
          {confirming ? "Back" : "Cancel"}
        </Btn>
        <Btn variant={stage === "Blocked" ? "danger" : "primary"} onClick={apply} disabled={stage === job.stage && stage !== "Blocked"}>
          {confirming ? `Confirm, move to ${stage}` : stage === "Blocked" ? "Block job" : stage === job.stage ? "No change" : `Move to ${stage}`}
        </Btn>
      </div>
    </div>
  );
}

/* ── edit the blocker ──────────────────────────────────────────────── */

export function BlockEditDrawer({ jobId, onClose }: { jobId: string | null; onClose: () => void }) {
  const s = useOps();
  const job = jobId ? s.jobs.find((j) => j.id === jobId) : undefined;
  return (
    <Drawer open={!!job?.block} onClose={onClose} title={job ? `Update the blocker on ${job.id}` : ""} sub={job?.title} width={600}>
      {job?.block && <BlockEdit key={job.id} jobId={job.id} onDone={onClose} />}
    </Drawer>
  );
}

function BlockEdit({ jobId, onDone }: { jobId: string; onDone: () => void }) {
  const s = useOps();
  const blk = s.jobs.find((j) => j.id === jobId)!.block!;
  const [b, setB] = useState({ reason: blk.reason, owner: blk.owner, nextAction: blk.nextAction, reviewDate: blk.reviewDate < s.today ? addDays(s.today, 2) : blk.reviewDate });
  const [err, setErr] = useState<Errs>({});
  const save = () => {
    const e = validateBlock(b, s.today);
    setErr(e);
    if (anyErr(e)) return;
    ops.updateBlock(jobId, b);
    ops.recordUpdate(jobId, `Blocker reviewed. Next action: ${b.nextAction}. Review on ${fmtDate(b.reviewDate)}.`);
    onDone();
  };
  return (
    <div className="ops-stack">
      {blk.reviewDate < s.today && <p className="jc-formnote is-bad">The review date passed on {fmtDate(blk.reviewDate)}. Set the next one.</p>}
      <BlockFields v={b} set={(k, v) => setB((p) => ({ ...p, [k]: v }))} err={err} />
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={onDone}>
          Cancel
        </Btn>
        <Btn variant="primary" onClick={save}>
          Save blocker
        </Btn>
      </div>
    </div>
  );
}

/* ── record an update ──────────────────────────────────────────────── */

export function UpdateDrawer({ jobId, onClose }: { jobId: string | null; onClose: () => void }) {
  const s = useOps();
  const job = jobId ? s.jobs.find((j) => j.id === jobId) : undefined;
  return (
    <Drawer open={!!job} onClose={onClose} title={job ? `Record an update, ${job.id}` : ""} sub={job ? `${job.title}. Last update ${fmtDate(job.lastUpdate)}.` : undefined} width={560}>
      {job && <UpdateForm key={job.id} jobId={job.id} onDone={onClose} />}
    </Drawer>
  );
}

function UpdateForm({ jobId, onDone }: { jobId: string; onDone: () => void }) {
  const s = useOps();
  const job = s.jobs.find((j) => j.id === jobId)!;
  const [text, setText] = useState("");
  const [prog, setProg] = useState(String(job.progress));
  const [err, setErr] = useState<Errs>({});
  const save = () => {
    const p = Number(prog);
    const e: Errs = {
      text: text.trim().length < 8 ? "Write a short update: what happened and what is next." : null,
      prog: isNaN(p) || p < 0 || p > 100 ? "Progress is a number from 0 to 100." : null,
    };
    setErr(e);
    if (anyErr(e)) return;
    ops.recordUpdate(jobId, text.trim(), p);
    onDone();
  };
  return (
    <div className="ops-stack">
      <Field label="Update" error={err.text} hint="Saved to the job's activity and resets the stale flag.">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="e.g. First fix complete on Level 2. Second fix starts Monday." autoFocus />
      </Field>
      <Field label={`Progress, now ${job.progress}%`} error={err.prog}>
        <div className="jc-progin">
          <input type="range" min={0} max={100} step={1} value={Number(prog) || 0} onChange={(e) => setProg(e.target.value)} aria-label="Progress" />
          <Input inputMode="numeric" value={prog} onChange={(e) => setProg(e.target.value)} aria-label="Progress percent" />
        </div>
      </Field>
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={onDone}>
          Cancel
        </Btn>
        <Btn variant="primary" onClick={save}>
          Save update
        </Btn>
      </div>
    </div>
  );
}

/* ── assign a contracts manager (one job or many) ──────────────────── */

export function AssignDrawer({ ids, onClose, onDone }: { ids: string[] | null; onClose: () => void; onDone?: () => void }) {
  return (
    <Drawer open={!!ids && ids.length > 0} onClose={onClose} title={ids && ids.length > 1 ? `Assign ${ids.length} jobs` : "Assign contracts manager"} sub={ids ? ids.join(", ") : undefined} width={560}>
      {ids && ids.length > 0 && (
        <AssignForm
          key={ids.join()}
          ids={ids}
          onDone={() => {
            onClose();
            onDone?.();
          }}
        />
      )}
    </Drawer>
  );
}

function AssignForm({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const s = useOps();
  const loads = cmLoads(s);
  const current = new Set(ids.map((id) => s.jobs.find((j) => j.id === id)?.cm));
  const best = [...loads].filter((l) => !current.has(l.id)).sort((a, b) => a.jobs - b.jobs)[0];
  const [cm, setCm] = useState(best?.id || "");
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const moving = ids.filter((id) => s.jobs.find((j) => j.id === id)?.cm !== cm).length;
  const go = () => {
    if (!cm) return setErr("Choose a contracts manager.");
    if (!moving) return setErr(`${ids.length === 1 ? "This job is" : "These jobs are"} already with ${nameOf(s, cm)}.`);
    if (!confirm) return setConfirm(true);
    ops.assignCm(ids, cm);
    onDone();
  };
  return (
    <div className="ops-stack">
      <div className="jc-cmpick" role="radiogroup" aria-label="Contracts manager">
        {loads.map((l) => {
          const after = l.jobs + (l.id === cm ? moving : 0) - ids.filter((id) => s.jobs.find((j) => j.id === id)?.cm === l.id && cm !== l.id).length;
          const pctLoad = Math.min(1, after / CM_JOB_LIMIT);
          return (
            <button key={l.id} type="button" role="radio" aria-checked={cm === l.id} className={cls("jc-cmopt", cm === l.id && "is-on")} onClick={() => { setCm(l.id); setConfirm(false); setErr(null); }}>
              <span className="jc-cmopt-top">
                <b>{l.name}</b>
                {current.has(l.id) && <small>Current</small>}
                {l.review && <small className="is-bad">Workload review</small>}
              </span>
              <span className="jc-meter">
                <i className={cls(after >= CM_JOB_LIMIT ? "is-bad" : after >= CM_JOB_LIMIT - 2 ? "is-warn" : "is-ok")} style={{ transform: `scaleX(${pctLoad})` }} />
              </span>
              <span className="jc-cmopt-sub">
                {l.jobs} active now{after !== l.jobs ? `, ${after} after this` : ""}. {l.stale} stale, {l.blocked} blocked.
              </span>
            </button>
          );
        })}
      </div>
      {err && <span className="ops-field-error">{err}</span>}
      {confirm && (
        <div className="jc-confirm" role="alert">
          Move {moving} job{moving === 1 ? "" : "s"} to {nameOf(s, cm)}? Any blockers they own move with them, and each job records the handover.
        </div>
      )}
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={confirm ? () => setConfirm(false) : onDone}>
          {confirm ? "Back" : "Cancel"}
        </Btn>
        <Btn variant="primary" onClick={go}>
          {confirm ? "Confirm reassignment" : `Assign to ${cm ? nameOf(s, cm).split(" ")[0] : "manager"}`}
        </Btn>
      </div>
    </div>
  );
}
