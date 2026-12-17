/* One tender, everything about it: what the sources say, the outcome, the follow-up and the job it
   becomes. Every change goes through the shared ops store, so the register, Home, Management and
   the AI answers read the same record afterwards. */

import { useEffect, useRef, useState } from "react";
import { Btn, Chip, Drawer, Menu, Seg } from "../../../../components/ui";
import { CM_JOB_LIMIT, cmLoads, nameOf, tenderFlags } from "../../../../ops/calc";
import { openOps } from "../../../../ops/nav";
import { ops, toast, useOps } from "../../../../ops/store";
import { addDays, daysBetween, eur, fmtDate, fmtStamp, pct } from "../../../../ops/time";
import type { Evidence2, Tender, TenderStage } from "../../../../ops/types";
import { D, Field, I, Ico, Input, Money, RefLink, Select, TextArea, Who, cls, peopleOptions } from "../kit";
import { OUTCOME_TONE, PIPE, correspondence, flagTone, isDecided, openTenderActions, outcomeLine, timing, type Letter, type Section } from "./model";

type Outcome = "Won" | "Lost" | "Withdrawn";
type VerifyDraft = { stage: Outcome; winner: string; price: string; source: Evidence2["source"]; note: string };

const SRC_ICON: Record<Evidence2["source"], string> = {
  Excel: "M4 5.5h16v13H4Z M4 10h16 M4 14.5h16 M10 5.5v13",
  Outlook: "M3.5 6.5h17v11h-17Z M3.5 7l8.5 6 8.5-6",
  Phone: "M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z",
  Pulse: I.check,
};

export default function TenderDrawer({ id, section, onClose }: { id: string | null; section: Section; onClose: () => void }) {
  const s = useOps();
  const t = id ? s.tenders.find((x) => x.id === id) : undefined;
  return (
    <Drawer
      open={!!t}
      onClose={onClose}
      width={680}
      title={t ? `${t.id} ${t.project}` : ""}
      sub={t ? `${t.contractor} · ${t.region} · ${t.sector} · Estimator ${nameOf(s, t.estimator)}` : undefined}
      actions={t ? <StageMenu t={t} /> : undefined}
    >
      {t && <Body key={t.id} t={t} section={section} />}
    </Drawer>
  );
}

function StageMenu({ t }: { t: Tender }) {
  const items = PIPE.filter((st) => st !== t.stage).map((st) => ({
    label: isDecided(t) ? `Reopen at ${st}` : `Move to ${st}`,
    onSelect: () => moveStage(t, st),
  }));
  return <Menu label="Change stage" align="end" items={items} trigger={(open, toggle) => <Btn size="sm" variant="ghost" on={open} onClick={toggle} icon={<Ico d={I.down} size={13} />}>Stage</Btn>} />;
}

function moveStage(t: Tender, st: TenderStage) {
  ops.setTenderStage(t.id, st);
  toast(`${t.id} moved to ${st}`);
}

function Body({ t, section }: { t: Tender; section: Section }) {
  const s = useOps();
  const flags = tenderFlags(s, t);
  const tm = timing(s, t);
  const refs = { verify: useRef<HTMLDivElement>(null), follow: useRef<HTMLDivElement>(null), convert: useRef<HTMLDivElement>(null), mail: useRef<HTMLDivElement>(null) };
  const go = (k: Exclude<Section, null>) => {
    const el = refs[k].current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.classList.remove("is-pulse");
    void el.offsetWidth;
    el.classList.add("is-pulse");
  };
  useEffect(() => {
    if (section) window.setTimeout(() => go(section), 380);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [draft, setDraft] = useState<VerifyDraft>(() => ({ stage: t.stage === "Won" ? "Won" : t.stage === "Withdrawn" ? "Withdrawn" : "Lost", winner: t.winner || "", price: t.winningPrice ? String(t.winningPrice) : "", source: "Outlook", note: "" }));
  const letters = correspondence(s, t);
  const excel = t.evidence.find((e) => e.source === "Excel");
  const outlook = t.evidence.find((e) => e.source === "Outlook");
  const suggestion = letters.find((l) => l.proposal);
  const useLetter = (l: Letter) => {
    if (!l.proposal) return;
    setDraft({ stage: l.proposal.stage, winner: l.proposal.winner, price: l.proposal.price ? String(l.proposal.price) : "", source: l.source, note: l.proposal.note });
    go("verify");
  };
  const total = t.estimate.labour + t.estimate.materials + t.estimate.subcontract;
  const actionsAll = s.actions.filter((a) => a.ref?.kind === "tender" && a.ref.id === t.id);
  const history = s.log.filter((l) => l.ref?.kind === "tender" && l.ref.id === t.id).slice(0, 8);

  return (
    <div className="tn-drawer">
      <div className="tn-sum">
        <div className="ops-row">
          <Chip tone={OUTCOME_TONE[t.stage]} dot>{t.stage}</Chip>
          {flags.map((f) => (
            <Chip key={f} tone={flagTone(f)}>{f}</Chip>
          ))}
        </div>
        <p className="tn-sum-line">{outcomeLine(s, t)}</p>
        <span className={cls("tn-timing", tm.tone && "is-" + tm.tone)}>
          <Ico d={I.clock} size={13} />
          {tm.text}
        </span>
      </div>

      {t.conflict && (
        <div className="tn-conflict" role="note">
          <h4>
            <Ico d={I.flag} size={14} />
            The sources disagree
          </h4>
          <p>{t.conflict}</p>
          <div className="tn-vs">
            <div>
              <small>Excel tender log says</small>
              <b>{excel ? excel.note : "Nothing recorded"}</b>
              {excel && <span>{fmtDate(excel.date)}</span>}
            </div>
            <div>
              <small>Outlook says</small>
              <b>{outlook ? outlook.note : "Nothing recorded"}</b>
              {outlook && <span>{fmtDate(outlook.date)}</span>}
            </div>
          </div>
          {suggestion?.proposal && (
            <p className="tn-hint">
              A newer {suggestion.source} message of {fmtDate(suggestion.date)} names {suggestion.proposal.winner}
              {suggestion.proposal.price ? ` at ${eur(suggestion.proposal.price)}` : ""}. It has not been logged in the register.
            </p>
          )}
          <Btn size="sm" variant="solid" onClick={() => go("mail")} icon={<Ico d={I.arrow} size={13} />}>
            Read the correspondence
          </Btn>
        </div>
      )}

      <div className="tn-track" role="group" aria-label="Tender stage">
        {[...PIPE, ...(isDecided(t) ? [t.stage] : [])].map((st, i) => {
          const at = [...PIPE, t.stage].indexOf(t.stage);
          const here = st === t.stage;
          return (
            <button key={st} type="button" aria-pressed={here} className={cls("tn-step", i < at && "is-done", here && "is-on", isDecided(t) && here && "is-" + OUTCOME_TONE[st])} onClick={() => !here && !isDecided(t) && moveStage(t, st)} disabled={isDecided(t) && !here} title={isDecided(t) ? "Use Stage to reopen a decided tender" : here ? "Current stage" : `Move to ${st}`}>
              <i />
              {st}
            </button>
          );
        })}
      </div>

      <section className="tn-block">
        <h3>Register entry</h3>
        <dl className="ops-kv">
          <dt>Main contractor</dt>
          <dd>{t.contractor}</dd>
          <dt>Estimator</dt>
          <dd><Who id={t.estimator} size={20} /></dd>
          <dt>Tender value</dt>
          <dd>{t.value ? <Money v={t.value} /> : <span className="ops-muted">Not priced yet</span>}</dd>
          <dt>Submission deadline</dt>
          <dd><D iso={t.deadline} /></dd>
          <dt>Submitted</dt>
          <dd>{t.submitted ? <D iso={t.submitted} /> : <span className="ops-muted">Not submitted</span>}</dd>
          <dt>Outcome</dt>
          <dd>{isDecided(t) ? t.stage : <span className="ops-muted">Not decided</span>}</dd>
          <dt>Successful contractor</dt>
          <dd>{t.winner || <span className="ops-muted">Not recorded</span>}</dd>
          <dt>Winning price</dt>
          <dd>{t.winningPrice ? <><Money v={t.winningPrice} /> {t.stage === "Lost" && t.value > 0 && <span className="ops-muted">({eur(t.value - t.winningPrice)} below ours, {pct((t.value - t.winningPrice) / t.value, 1)})</span>}</> : <span className="ops-muted">Not recorded</span>}</dd>
          <dt>Evidence source</dt>
          <dd>{t.evidence[0] ? `${t.evidence[0].source}, ${fmtDate(t.evidence[0].date)}` : <span className="ops-muted">None on file</span>}</dd>
          <dt>Last verified</dt>
          <dd>{t.lastVerified ? <><D iso={t.lastVerified} /> <span className="ops-muted">({daysBetween(t.lastVerified, s.today) === 0 ? "today" : `${daysBetween(t.lastVerified, s.today)} days ago`})</span></> : <span className="ops-bad">Never verified</span>}</dd>
          <dt>Linked job</dt>
          <dd>{t.jobId ? <RefLink r={{ kind: "job", id: t.jobId }} /> : <span className="ops-muted">None</span>}</dd>
        </dl>
      </section>

      <section className="tn-block" ref={refs.mail}>
        <h3>Supporting correspondence <span>{letters.length}</span></h3>
        {letters.length ? (
          <div className="tn-letters">
            {letters.map((l) => (
              <LetterCard key={l.key} l={l} onUse={l.proposal && !(isDecided(t) && !t.conflict) ? () => useLetter(l) : undefined} />
            ))}
          </div>
        ) : (
          <p className="ops-muted tn-none">No correspondence on file. Record a call or email when you verify the outcome.</p>
        )}
      </section>

      <section className="tn-block" ref={refs.verify}>
        <h3>Record and verify the outcome</h3>
        <VerifyForm t={t} draft={draft} setDraft={setDraft} suggestion={suggestion} onUse={useLetter} />
      </section>

      {t.stage === "Won" && (
        <section className="tn-block" ref={refs.convert}>
          <h3>Job from this tender</h3>
          <ConvertForm t={t} />
        </section>
      )}

      <section className="tn-block" ref={refs.follow}>
        <h3>Follow-up</h3>
        <FollowUp t={t} />
      </section>

      <div className="tn-two">
        <section className="tn-block">
          <h3>Estimate</h3>
          {total ? (
            <>
              <div className="tn-split" aria-hidden="true">
                <i style={{ flexGrow: t.estimate.labour }} className="is-l" />
                <i style={{ flexGrow: t.estimate.materials }} className="is-m" />
                <i style={{ flexGrow: t.estimate.subcontract }} className="is-s" />
              </div>
              <dl className="ops-kv tn-estkv">
                <dt><i className="tn-key is-l" />Labour</dt>
                <dd><Money v={t.estimate.labour} /></dd>
                <dt><i className="tn-key is-m" />Materials</dt>
                <dd><Money v={t.estimate.materials} /></dd>
                <dt><i className="tn-key is-s" />Subcontract</dt>
                <dd><Money v={t.estimate.subcontract} /></dd>
                <dt>Estimated cost</dt>
                <dd><b><Money v={total} /></b></dd>
                <dt>Margin at our price</dt>
                <dd>{t.value ? pct((t.value - total) / t.value, 1) : "Not priced"}</dd>
              </dl>
            </>
          ) : (
            <p className="ops-muted tn-none">Not priced yet. The estimate appears once the workbook is loaded.</p>
          )}
        </section>
        <section className="tn-block">
          <h3>Documents <span>{t.docs.length}</span></h3>
          {t.docs.length ? (
            <ul className="tn-docs">
              {t.docs.map((d) => (
                <li key={d}>
                  <Ico d={I.doc} size={14} />
                  {d}
                </li>
              ))}
            </ul>
          ) : (
            <p className="ops-muted tn-none">No documents attached.</p>
          )}
        </section>
      </div>

      <section className="tn-block">
        <h3>Actions and history</h3>
        {actionsAll.length > 0 && (
          <ul className="tn-acts">
            {actionsAll.map((a) => (
              <li key={a.id} className={cls(a.status === "Done" && "is-done")}>
                <Chip tone={a.status === "Done" ? "ok" : a.due < s.today ? "bad" : "warn"} dot>{a.status === "Done" ? "Resolved" : a.due < s.today ? "Overdue" : "Open"}</Chip>
                <span>
                  <b>{a.id}</b> {a.title}
                  <small>{nameOf(s, a.owner)}, due {fmtDate(a.due)}{a.status === "Done" && a.history.length ? `. ${a.history[a.history.length - 1].text}` : ""}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        {history.length ? (
          <ul className="ops-timeline">
            {history.map((l) => (
              <li key={l.id} className="is-accent">
                {l.text}
                <small>{fmtStamp(l.at)} · {nameOf(s, l.who)}</small>
              </li>
            ))}
          </ul>
        ) : (
          !actionsAll.length && <p className="ops-muted tn-none">No changes recorded in Pulse yet.</p>
        )}
      </section>
    </div>
  );
}

function LetterCard({ l, onUse }: { l: Letter; onUse?: () => void }) {
  return (
    <article className={cls("tn-letter", "is-" + l.source.toLowerCase(), l.proposal && "is-new")}>
      <header>
        <span className="tn-src">
          <Ico d={SRC_ICON[l.source]} size={13} />
          {l.source}
        </span>
        <span className="ops-date">{fmtDate(l.date)}</span>
      </header>
      <b className="tn-subj">{l.subject}</b>
      <span className="tn-from">
        From {l.from}
        {l.to && <> to {l.to}</>}
      </span>
      <div className="tn-body">
        {l.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {(l.matched || onUse) && (
        <footer>
          {l.matched && <span>{l.matched}</span>}
          {onUse && (
            <Btn size="sm" variant="primary" onClick={onUse} icon={<Ico d={I.check} size={13} />}>
              Use to verify
            </Btn>
          )}
        </footer>
      )}
    </article>
  );
}

/* ── verify ────────────────────────────────────────────────────────── */

function VerifyForm({ t, draft, setDraft, suggestion, onUse }: { t: Tender; draft: VerifyDraft; setDraft: (d: VerifyDraft) => void; suggestion?: Letter; onUse: (l: Letter) => void }) {
  const s = useOps();
  const [step, setStep] = useState<"edit" | "confirm" | "done">("edit");
  const [err, setErr] = useState<Partial<Record<keyof VerifyDraft, string>>>({});
  const [done, setDone] = useState<{ stage: string; winner: string; acts: string[]; excel: boolean; followUp: boolean } | null>(null);
  const [editing, setEditing] = useState(!(isDecided(t) && t.winner && !t.conflict));
  const related = openTenderActions(s, t.id);
  const excelMatch = s.sources.find((x) => x.id === "Excel")?.matches.find((m) => m.text.includes(t.id) && !m.resolved);
  const upd = (p: Partial<VerifyDraft>) => {
    setDraft({ ...draft, ...p });
    setErr({});
  };

  const check = () => {
    const e: typeof err = {};
    if (draft.stage !== "Withdrawn" && draft.winner.trim().length < 3) e.winner = "Name the successful contractor, as the evidence gives it.";
    if (draft.price.trim()) {
      const n = Number(draft.price.replace(/[€,\s]/g, ""));
      if (!isFinite(n) || n <= 0) e.price = "Enter the winning price in euro, or leave it blank if it is not known.";
    }
    if (draft.note.trim().length < 8) e.note = "Say where the outcome came from, so the next person can check it.";
    setErr(e);
    return !Object.keys(e).length;
  };
  const price = draft.price.trim() ? Math.round(Number(draft.price.replace(/[€,\s]/g, ""))) : undefined;
  const winner = draft.stage === "Withdrawn" && !draft.winner.trim() ? "Not applicable, withdrawn" : draft.winner.trim();

  if (done && step === "done")
    return (
      <div className="tn-done" role="status">
        <h4>
          <Ico d={I.check} size={15} />
          Register updated
        </h4>
        <ul>
          <li>{t.id} is now {done.stage}, successful contractor {done.winner}.</li>
          <li>Conflict cleared and last verified set to {fmtDate(s.today)}.</li>
          {done.followUp && <li>Overdue follow-up closed.</li>}
          {done.acts.map((a) => (
            <li key={a}>{a} resolved and taken off the meeting list.</li>
          ))}
          {done.excel && <li>Excel tender log mismatch marked resolved in Connected Systems.</li>}
        </ul>
        <div className="ops-row">
          <Btn size="sm" variant="secondary" onClick={() => openOps("Reports", { tab: "meeting", id: "estimating" })}>Open estimating meeting</Btn>
          <Btn size="sm" variant="ghost" onClick={() => { setStep("edit"); setEditing(false); }}>Close</Btn>
        </div>
      </div>
    );

  if (!editing)
    return (
      <div className="tn-verified">
        <p>
          Verified {t.lastVerified ? fmtDate(t.lastVerified) : ""}: <b>{t.stage}</b>, successful contractor <b>{t.winner}</b>
          {t.winningPrice ? <> at <b>{eur(t.winningPrice)}</b></> : null}.
        </p>
        <Btn size="sm" variant="ghost" onClick={() => setEditing(true)}>Correct the outcome</Btn>
      </div>
    );

  if (step === "confirm")
    return (
      <div className="tn-confirm">
        <p>
          Record <b>{t.id}</b> as <b>{draft.stage}</b>, successful contractor <b>{winner}</b>
          {price ? <> at <b>{eur(price)}</b></> : null}, on the evidence of {draft.source}.
        </p>
        <ul>
          {t.conflict && <li>The conflicting notes are cleared.</li>}
          {t.followUp && <li>The follow-up for {nameOf(s, t.followUp.owner)} is closed.</li>}
          {related.map((a) => (
            <li key={a.id}>{a.id} ({a.title.toLowerCase()}) is resolved.</li>
          ))}
          {excelMatch && <li>The Excel log mismatch is marked resolved.</li>}
          <li>Every screen and the AI answers use the verified outcome from now on.</li>
        </ul>
        <div className="ops-form-actions">
          <Btn variant="ghost" onClick={() => setStep("edit")}>Back</Btn>
          <Btn
            variant="primary"
            onClick={() => {
              const acts = related.map((a) => a.id);
              const hadFollow = !!t.followUp;
              ops.verifyOutcome(t.id, { stage: draft.stage, winner, price, source: draft.source, note: draft.note.trim() });
              setDone({ stage: draft.stage, winner, acts, excel: !!excelMatch, followUp: hadFollow });
              setStep("done");
            }}
          >
            Confirm and update the register
          </Btn>
        </div>
      </div>
    );

  const p = suggestion?.proposal;
  const applied = !!p && draft.winner === p.winner && draft.stage === p.stage;
  return (
    <div className="ops-form">
      {p && suggestion && (
        <div className={cls("tn-prefill is-wide", applied && "is-on")}>
          <Ico d={I.spark} size={15} />
          <span>
            {applied ? "Filled in from" : "The evidence names a winner:"} <b>{p.winner}</b>
            {p.price ? <> at <b>{eur(p.price)}</b></> : null} ({suggestion.source}, {fmtDate(suggestion.date)}).{applied ? " Check it and edit anything that is wrong." : ""}
          </span>
          {!applied && (
            <Btn size="sm" variant="secondary" onClick={() => onUse(suggestion)}>
              Use it
            </Btn>
          )}
        </div>
      )}
      <div className="is-wide">
        <span className="ops-field-label tn-lbl">Outcome</span>
        <Seg
          label="Outcome"
          value={draft.stage}
          onPick={(v) => upd({ stage: v as Outcome, winner: v === "Won" ? "Moroney Electrical" : draft.winner === "Moroney Electrical" ? "" : draft.winner })}
          items={[
            { id: "Won", label: "Won" },
            { id: "Lost", label: "Lost" },
            { id: "Withdrawn", label: "Withdrawn" },
          ]}
        />
      </div>
      <Field label="Successful contractor" error={err.winner} hint={draft.stage === "Withdrawn" ? "Optional for a withdrawn tender" : undefined}>
        <Input value={draft.winner} onChange={(e) => upd({ winner: e.target.value })} placeholder="As named in the evidence" />
      </Field>
      <Field label="Winning price (optional)" error={err.price} hint={t.value ? `Our price was ${eur(t.value)}` : undefined}>
        <Input inputMode="numeric" value={draft.price} onChange={(e) => upd({ price: e.target.value })} placeholder="€" />
      </Field>
      <Field label="Evidence source">
        <Select value={draft.source} onChange={(v) => upd({ source: v as Evidence2["source"] })} options={["Outlook", "Excel", "Phone", "Pulse"]} />
      </Field>
      <Field label="Verified on">
        <Input value={fmtDate(s.today)} readOnly aria-readonly="true" />
      </Field>
      <Field label="Note" error={err.note} hint="Who confirmed it and how. This goes on the record as evidence.">
        <TextArea value={draft.note} onChange={(e) => upd({ note: e.target.value })} placeholder="For example: Barrowline QS email confirms the award" />
      </Field>
      <div className="ops-form-actions is-wide">
        {isDecided(t) && !t.conflict && (
          <Btn variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Btn>
        )}
        <Btn variant="primary" onClick={() => check() && setStep("confirm")}>
          Review and confirm
        </Btn>
      </div>
    </div>
  );
}

/* ── follow-up ─────────────────────────────────────────────────────── */

function FollowUp({ t }: { t: Tender }) {
  const s = useOps();
  const fu = t.followUp;
  const [open, setOpen] = useState(false);
  const [owner, setOwner] = useState(fu?.owner || t.estimator);
  const [due, setDue] = useState(addDays(s.today, 3));
  const [note, setNote] = useState(fu?.note || "");
  const [err, setErr] = useState<{ due?: string; note?: string }>({});
  const overdue = fu && fu.due < s.today;
  const save = () => {
    const e: typeof err = {};
    if (!due || due < s.today) e.due = "Pick today or a later date.";
    if (note.trim().length < 5) e.note = "Say what needs to be confirmed.";
    setErr(e);
    if (Object.keys(e).length) return;
    ops.assignFollowUp(t.id, owner, due, note.trim());
    setOpen(false);
  };
  return (
    <div className="tn-fu">
      {fu ? (
        <div className={cls("tn-fu-now", overdue && "is-bad")}>
          <Who id={fu.owner} sub={`Due ${fmtDate(fu.due)}${overdue ? `, ${daysBetween(fu.due, s.today)} days overdue` : ""}`} />
          <p>{fu.note}</p>
          {!open && (
            <Btn size="sm" variant="secondary" onClick={() => setOpen(true)}>
              {overdue ? "Reassign or reschedule" : "Change"}
            </Btn>
          )}
        </div>
      ) : (
        !open && (
          <div className="tn-fu-now">
            <p className="ops-muted">{isDecided(t) ? "Nothing to chase: the outcome is recorded." : "No follow-up set. Someone should own the next check with the main contractor."}</p>
            <Btn size="sm" variant="secondary" onClick={() => setOpen(true)} icon={<Ico d={I.plus} size={13} />}>
              Assign follow-up
            </Btn>
          </div>
        )
      )}
      {open && (
        <div className="ops-form tn-fu-form">
          <Field label="Owner">
            <Select value={owner} onChange={setOwner} options={peopleOptions(s, ["estimator", "director", "cm"])} />
          </Field>
          <Field label="Due" error={err.due}>
            <Input type="date" value={due} min={s.today} onChange={(e) => setDue(e.target.value)} />
          </Field>
          <Field label="What to confirm" error={err.note}>
            <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: ask the QS for the tender report" />
          </Field>
          <div className="ops-form-actions is-wide">
            <Btn variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Btn>
            <Btn variant="primary" onClick={save}>
              Assign follow-up
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── convert ───────────────────────────────────────────────────────── */

function ConvertForm({ t }: { t: Tender }) {
  const s = useOps();
  const loads = cmLoads(s);
  const best = [...loads].sort((a, b) => a.jobs - b.jobs)[0];
  const [cm, setCm] = useState(best?.id || "orla");
  const [confirm, setConfirm] = useState(false);
  if (t.jobId) {
    const j = s.jobs.find((x) => x.id === t.jobId);
    return (
      <div className="tn-job">
        {j?.photo && <img src={j.photo} alt="" className="tn-job-img" />}
        <div>
          <b>{t.jobId} {j?.title}</b>
          <small>{j ? `${j.stage}, contracts manager ${nameOf(s, j.cm)}. Budget and documents came from this tender.` : "Linked job"}</small>
        </div>
        <Btn size="sm" variant="secondary" onClick={() => openOps("Jobs", { id: t.jobId })} icon={<Ico d={I.arrow} size={13} />}>
          Open job
        </Btn>
      </div>
    );
  }
  const est = t.estimate;
  const sel = loads.find((l) => l.id === cm);
  return (
    <div className="tn-convert">
      <p>Won and not yet a job. Converting creates the job with the estimate as its budget and the tender documents attached.</p>
      <div className="ops-form">
        <Field label="Contracts manager" hint={sel ? `${sel.jobs} active jobs now${sel.jobs + 1 >= CM_JOB_LIMIT ? ", this would put them at the review limit" : ""}` : undefined}>
          <Select value={cm} onChange={(v) => { setCm(v); setConfirm(false); }} options={loads.map((l) => ({ value: l.id, label: `${l.name}, ${l.jobs} active jobs${l.review ? " (under review)" : ""}` }))} />
        </Field>
        <Field label="Contract value">
          <Input value={eur(t.winningPrice || t.value)} readOnly aria-readonly="true" />
        </Field>
      </div>
      {confirm ? (
        <div className="tn-confirm">
          <p>
            Create a job for <b>{t.project}</b> under <b>{nameOf(s, cm)}</b>?
          </p>
          <ul>
            <li>Contract {eur(t.winningPrice || t.value)}; budget labour {eur(est.labour)}, materials {eur(est.materials)}, subcontract {eur(est.subcontract)}.</li>
            <li>{t.docs.length} tender document{t.docs.length === 1 ? "" : "s"} attached; the job links back to {t.id}.</li>
            <li>Stage Awarded, planned start {fmtDate(addDays(s.today, 21))}.</li>
          </ul>
          <div className="ops-form-actions">
            <Btn variant="ghost" onClick={() => setConfirm(false)}>Back</Btn>
            <Btn variant="primary" onClick={() => ops.convertTender(t.id, cm)}>Create job</Btn>
          </div>
        </div>
      ) : (
        <div className="ops-form-actions">
          <Btn variant="primary" onClick={() => setConfirm(true)}>Convert to job</Btn>
        </div>
      )}
    </div>
  );
}
