import { useEffect, useMemo, useState } from "react";
import { Btn, Card, Chip, Empty, SectionHead } from "../../../../components/ui";
import { getOps, ops, useOps } from "../../../../ops/store";
import { firstName, nameOf } from "../../../../ops/calc";
import { addDays, daysBetween, fmtDate, fmtTime } from "../../../../ops/time";
import { MEETING_LABEL, meetingItems, nextThursday, type MeetingItem } from "../../../../ops/reports";
import type { Meeting, MeetingKind, OpsState } from "../../../../ops/types";
import { D, Field, Ico, I, Input, RefLink, Select, TextArea, Who, cls, peopleOptions } from "../kit";
import ConfirmBtn from "./ConfirmBtn";

const KINDS: { id: MeetingKind; title: string; when: string; who: string }[] = [
  { id: "contracts", title: "Contracts managers meeting", when: "Thursdays 09:30", who: "Sean, Orla, Declan, Ciarán, Paddy" },
  { id: "estimating", title: "Estimating review", when: "Thursdays 11:00", who: "Sean, Fiona, Eamon" },
  { id: "smallworks", title: "Small works review", when: "Fridays 12:00", who: "Sean, Marie-Claire, Declan" },
];

/** Run a meeting one item at a time: what is wrong, the actions already open on it, the decision and
    any new action. Closing carries every unresolved action into the next meeting. */
export default function MeetingMode({ focus, onFocused, onReport }: { focus: { kind: MeetingKind; ref?: string } | null; onFocused: () => void; onReport: (kind: MeetingKind) => void }) {
  const s = useOps();
  const openMtgs = s.meetings.filter((m) => m.status === "Open");
  const [mid, setMid] = useState<string | null>(openMtgs[0]?.id || null);
  const [closed, setClosed] = useState<{ id: string; carried: number } | null>(null);

  useEffect(() => {
    if (!focus) return;
    const id = ops.startMeeting(focus.kind);
    if (focus.ref) {
      const now = getOps();
      const mt = now.meetings.find((x) => x.id === id);
      const i = mt ? meetingItems(now, mt).findIndex((it) => it.ref === focus.ref || it.actions.some((a) => a.id === focus.ref)) : -1;
      if (i >= 0) ops.meetingIndex(id, i);
    }
    setMid(id);
    setClosed(null);
    onFocused();
  }, [focus, onFocused]);

  const m = s.meetings.find((x) => x.id === mid && x.status === "Open");
  if (closed) {
    const cm = s.meetings.find((x) => x.id === closed.id);
    if (cm) return <ClosedSummary m={cm} carried={closed.carried} onBack={() => { setClosed(null); setMid(null); }} />;
  }
  if (!m) return <Chooser s={s} onStart={(k) => { setMid(ops.startMeeting(k)); setClosed(null); }} onReport={onReport} />;
  return <Running key={m.id} m={m} onClose={(carried) => setClosed({ id: m.id, carried })} onLeave={() => setMid(null)} />;
}

/* ── choosing a meeting ─────────────────────────────────────────────── */

function Chooser({ s, onStart, onReport }: { s: OpsState; onStart: (k: MeetingKind) => void; onReport: (k: MeetingKind) => void }) {
  return (
    <div className="ops-stack">
      <div className="rp-mtg-pick">
        {KINDS.map((k, i) => {
          const open = s.meetings.find((m) => m.kind === k.id && m.status === "Open");
          const probe: Meeting = open || { id: "probe", kind: k.id, date: s.today, status: "Open", decisions: [], index: 0 };
          const items = meetingItems(s, probe);
          const carried = s.actions.filter((a) => a.status === "Open" && a.meeting === k.id);
          const last = s.meetings.filter((m) => m.kind === k.id && m.status === "Closed").sort((a, b) => b.date.localeCompare(a.date))[0];
          return (
            <Card key={k.id} className="rp-mtg-card" style={{ ["--i" as string]: i }}>
              <div className="rp-mtg-card-head">
                <h3>{k.title}</h3>
                {open ? <Chip tone="accent" dot>{open.id} in progress</Chip> : <Chip>{k.when}</Chip>}
              </div>
              <p className="rp-dim">{k.who}</p>
              <dl className="rp-mtg-nums">
                <div>
                  <dt>Agenda items</dt>
                  <dd>{items.length}</dd>
                </div>
                <div>
                  <dt>Open actions</dt>
                  <dd>{carried.length}</dd>
                </div>
                <div>
                  <dt>Overdue</dt>
                  <dd className={cls(carried.some((a) => a.due < s.today) && "ops-bad")}>{carried.filter((a) => a.due < s.today).length}</dd>
                </div>
              </dl>
              <p className="rp-dim rp-small">{last ? `Last held ${fmtDate(last.date)} (${last.id}), ${last.decisions.length} decisions.` : "No previous meeting on record."}</p>
              <div className="ops-row is-end">
                <Btn size="sm" variant="ghost" icon={<Ico d={I.doc} />} onClick={() => onReport(k.id)}>
                  Agenda report
                </Btn>
                <Btn size="sm" variant="primary" icon={<Ico d={I.play} />} onClick={() => onStart(k.id)}>
                  {open ? `Continue ${open.id}` : "Start meeting"}
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
      <History s={s} />
    </div>
  );
}

function History({ s }: { s: OpsState }) {
  const past = s.meetings.filter((m) => m.status === "Closed").sort((a, b) => b.date.localeCompare(a.date));
  const [open, setOpen] = useState<string | null>(past[0]?.id || null);
  return (
    <>
      <SectionHead title="Previous meetings" meta={`${past.length} on record`} />
      {past.length ? (
        <Card pad={false}>
          {past.map((m) => (
            <div key={m.id} className={cls("rp-hist", open === m.id && "is-open")}>
              <button type="button" className="rp-hist-head" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
                <b>{m.id}</b>
                <span>{MEETING_LABEL[m.kind]} meeting</span>
                <D iso={m.date} />
                <span className="rp-dim">{m.decisions.length} decision{m.decisions.length === 1 ? "" : "s"}</span>
                <Ico d={open === m.id ? I.up : I.down} size={13} />
              </button>
              {open === m.id && (
                <ul className="rp-dec-list">
                  {m.decisions.map((d, i) => {
                    const a = d.action ? s.actions.find((x) => x.id === d.action) : undefined;
                    return (
                      <li key={i}>
                        <span className="rp-dec-ref">{d.ref}</span>
                        <span>{d.text}</span>
                        {a && (
                          <Chip tone={a.status === "Done" ? "ok" : a.due < s.today ? "bad" : "neutral"}>
                            {a.id} {a.status === "Done" ? "done" : a.due < s.today ? "overdue" : "open"}
                          </Chip>
                        )}
                      </li>
                    );
                  })}
                  {!m.decisions.length && <li className="rp-dim">No decisions recorded.</li>}
                </ul>
              )}
            </div>
          ))}
        </Card>
      ) : (
        <Card>
          <Empty title="No meetings closed yet" sub="Start one above; when you close it the decisions are filed here." />
        </Card>
      )}
    </>
  );
}

/* ── the running meeting ───────────────────────────────────────────── */

function Running({ m, onClose, onLeave }: { m: Meeting; onClose: (carried: number) => void; onLeave: () => void }) {
  const s = useOps();
  const items = useMemo(() => meetingItems(s, m), [s, m]);
  const idx = Math.min(m.index, Math.max(0, items.length - 1));
  const item = items[idx];
  const decided = (it: MeetingItem) => m.decisions.some((d) => d.ref === it.ref);
  const decidedCount = items.filter(decided).length;
  const carry = s.actions.filter((a) => a.status === "Open" && a.meeting === m.kind && a.raisedOn < s.today).length;
  const raised = m.decisions.filter((d) => d.action).length;
  const go = (i: number) => ops.meetingIndex(m.id, Math.max(0, Math.min(items.length - 1, i)));

  return (
    <div className="ops-stack">
      <Card className="rp-mtg-bar">
        <div className="rp-mtg-bar-row">
          <div>
            <h2>
              {m.id} {MEETING_LABEL[m.kind]} meeting
            </h2>
            <p className="rp-dim">
              {fmtDate(m.date)}. {decidedCount} of {items.length} items decided, {raised} new action{raised === 1 ? "" : "s"}.
            </p>
          </div>
          <div className="ops-row is-end">
            <Btn variant="ghost" size="sm" onClick={onLeave}>
              Leave open
            </Btn>
            <ConfirmBtn
              label="Close meeting"
              variant="secondary"
              question={`${carry} open action${carry === 1 ? "" : "s"} will carry to the next meeting.`}
              confirm="Close and carry"
              onConfirm={() => {
                ops.closeMeeting(m.id);
                onClose(carry);
              }}
            />
          </div>
        </div>
        <div className="rp-progress" aria-hidden="true">
          {items.map((it, i) => (
            <i key={it.key} className={cls(decided(it) && "is-done", i === idx && "is-on")} />
          ))}
        </div>
      </Card>

      {!item ? (
        <Card>
          <Empty icon={<Ico d={I.check} />} title="Nothing on the agenda" sub="No exceptions or open actions for this meeting. Close it to file the record." />
        </Card>
      ) : (
        <div className="ops-split is-wide-side rp-mtg-split">
          <ItemStage key={item.key} m={m} item={item} n={idx + 1} total={items.length} decided={decided(item)} onPrev={() => go(idx - 1)} onNext={() => go(idx + 1)} />
          <div className="ops-stack ops-sticky">
            <Card title="Agenda" meta={`${items.filter((i) => i.fromPrevious).length} carried from earlier meetings`} pad={false}>
              <ol className="rp-agenda">
                {items.map((it, i) => (
                  <li key={it.key}>
                    <button type="button" className={cls("rp-agenda-row", i === idx && "is-on", decided(it) && "is-done")} onClick={() => go(i)} aria-current={i === idx ? "step" : undefined}>
                      <span className={cls("rp-agenda-mark", it.tone && "is-" + it.tone)}>{decided(it) ? <Ico d={I.check} size={11} sw={2.6} /> : i + 1}</span>
                      <span className="rp-agenda-text">
                        <b>{it.title}</b>
                        <small>
                          {it.fromPrevious ? `Carried${it.carried ? ` ${it.carried}x` : ""}` : "New"}
                          {it.actions.filter((a) => a.status === "Open").length ? `, ${it.actions.filter((a) => a.status === "Open").length} open action${it.actions.filter((a) => a.status === "Open").length === 1 ? "" : "s"}` : ""}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </Card>
            <Card title="Decisions so far" meta={m.decisions.length ? `${m.decisions.length} recorded` : "None yet"}>
              {m.decisions.length ? (
                <ul className="ops-timeline">
                  {[...m.decisions].reverse().map((d, i) => (
                    <li key={i} className="is-accent">
                      <b>{d.ref}</b> {d.text}
                      <small>
                        {fmtTime(d.at)}
                        {d.action ? `, action ${d.action} raised` : ""}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rp-dim rp-small">Record a decision on each item as you go. They are filed with the meeting and on each record.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemStage({ m, item, n, total, decided, onPrev, onNext }: { m: Meeting; item: MeetingItem; n: number; total: number; decided: boolean; onPrev: () => void; onNext: () => void }) {
  const s = useOps();
  const next = item.points[0]?.next || item.actions.find((a) => a.status === "Open")?.title || "";
  const defaultDue = m.kind === "smallworks" ? addDays(s.today, 7) : addDays(nextThursday(s.today), s.today === nextThursday(s.today) ? 7 : 0);
  const [text, setText] = useState("");
  const [withAct, setWithAct] = useState(false);
  const [act, setAct] = useState({ title: next ? `${item.ref.startsWith("ACT") ? "" : item.ref + ": "}${next}` : "", owner: item.owner && s.people.some((p) => p.id === item.owner) ? item.owner : "", due: defaultDue });
  const [err, setErr] = useState<Record<string, string>>({});
  const mine = m.decisions.filter((d) => d.ref === item.ref);

  const record = () => {
    const e: Record<string, string> = {};
    if (text.trim().length < 4) e.text = "Write the decision in a sentence.";
    if (withAct) {
      if (act.title.trim().length < 6) e.title = "Say what the action is.";
      if (!act.owner) e.owner = "Pick an owner.";
      if (!act.due || act.due < s.today) e.due = "Pick a date from today on.";
    }
    setErr(e);
    if (Object.keys(e).length) return;
    ops.recordDecision(m.id, item.ref, text.trim(), withAct ? { title: act.title.trim(), owner: act.owner, due: act.due } : undefined);
    setText("");
    setWithAct(false);
  };

  return (
    <Card className="rp-item">
      <div className="rp-item-head">
        <span className="rp-item-n">
          Item {n} of {total}
        </span>
        {item.fromPrevious ? <Chip tone="warn">Carried{item.carried ? ` ${item.carried} time${item.carried === 1 ? "" : "s"}` : " from last meeting"}</Chip> : <Chip tone="info">New this week</Chip>}
        {decided && (
          <Chip tone="ok" dot>
            Decided
          </Chip>
        )}
        <div className="ops-row is-end rp-item-nav">
          <Btn size="sm" variant="ghost" icon={<Ico d="M14.5 6 8.5 12l6 6" />} disabled={n <= 1} onClick={onPrev}>
            Previous
          </Btn>
          <Btn size="sm" variant="secondary" disabled={n >= total} onClick={onNext}>
            Next
            <Ico d="M9.5 6l6 6-6 6" />
          </Btn>
        </div>
      </div>
      <h3 className="rp-item-title">{item.link ? <RefLink r={item.link}>{item.title}</RefLink> : item.title}</h3>

      {item.points.map((p, i) => (
        <div key={i} className={cls("rp-point", p.tone && "is-" + p.tone)}>
          <p>{p.text}</p>
          <dl className="ops-kv">
            {p.impact && (
              <>
                <dt>Impact</dt>
                <dd>{p.impact}</dd>
              </>
            )}
            {p.owner && (
              <>
                <dt>Owner</dt>
                <dd>
                  <Who id={p.owner} size={20} />
                </dd>
              </>
            )}
            {p.since && (
              <>
                <dt>Since</dt>
                <dd>
                  <D iso={p.since} /> ({daysBetween(p.since, s.today)} days)
                </dd>
              </>
            )}
            {p.next && (
              <>
                <dt>Suggested next step</dt>
                <dd>{p.next}</dd>
              </>
            )}
          </dl>
        </div>
      ))}

      {item.actions.length > 0 && (
        <div className="rp-item-acts">
          <h4>Actions on this item</h4>
          {item.actions.map((a) => (
            <div key={a.id} className={cls("rp-item-act", a.status === "Done" && "is-done")}>
              <div className="ops-cell2">
                <b>
                  {a.id} {a.title}
                </b>
                <small>
                  {nameOf(s, a.owner)}, due {fmtDate(a.due)}
                  {a.status === "Open" && a.due < s.today ? `, ${daysBetween(a.due, s.today)} days overdue` : ""}
                  {a.carried ? `, carried ${a.carried}x` : ""}
                  {a.history.length > 1 ? `. Latest: ${a.history[a.history.length - 1].text}` : ""}
                </small>
              </div>
              {a.status === "Open" ? (
                <ConfirmBtn label="Complete" variant="secondary" question="Mark done?" confirm="Mark done" onConfirm={() => ops.completeAction(a.id, `Closed in ${m.id}`)} />
              ) : (
                <Chip tone="ok" dot>
                  Done
                </Chip>
              )}
            </div>
          ))}
        </div>
      )}

      {mine.length > 0 && (
        <div className="rp-item-decs">
          <h4>Decided in this meeting</h4>
          <ul className="ops-timeline">
            {mine.map((d, i) => (
              <li key={i} className="is-accent">
                {d.text}
                <small>
                  {fmtTime(d.at)}
                  {d.action ? `, ${d.action} raised` : ""}
                </small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rp-decide">
        <Field label={mine.length ? "Add another decision" : "Decision"} error={err.text} hint="Filed with the meeting and on the record's timeline.">
          <TextArea value={text} placeholder={`For example: ${firstName(s, item.owner) || "Owner"} to report back next Thursday`} onChange={(e) => setText(e.target.value)} />
        </Field>
        <label className="rp-toggle">
          <input type="checkbox" checked={withAct} onChange={(e) => setWithAct(e.target.checked)} />
          <span>Assign an action with this decision</span>
        </label>
        {withAct && (
          <div className="ops-form rp-act-form">
            <div className="is-wide">
              <Field label="Action" error={err.title}>
                <Input value={act.title} onChange={(e) => setAct({ ...act, title: e.target.value })} />
              </Field>
            </div>
            <Field label="Owner" error={err.owner}>
              <Select value={act.owner} onChange={(v) => setAct({ ...act, owner: v })} options={[{ value: "", label: "Pick a person" }, ...peopleOptions(s, ["director", "coordinator", "finance", "cm", "estimator", "purchasing", "quality", "supervisor"])]} />
            </Field>
            <Field label="Due" error={err.due}>
              <Input type="date" min={s.today} value={act.due} onChange={(e) => setAct({ ...act, due: e.target.value })} />
            </Field>
          </div>
        )}
        <div className="ops-row is-end">
          {n < total && (
            <Btn variant="ghost" size="sm" onClick={onNext}>
              Skip for now
            </Btn>
          )}
          <Btn
            variant="primary"
            icon={<Ico d={I.check} />}
            onClick={() => {
              record();
            }}
          >
            Record decision
          </Btn>
        </div>
      </div>
    </Card>
  );
}

function ClosedSummary({ m, carried, onBack }: { m: Meeting; carried: number; onBack: () => void }) {
  const s = useOps();
  const raised = m.decisions.filter((d) => d.action).map((d) => s.actions.find((a) => a.id === d.action)).filter(Boolean);
  const open = s.actions.filter((a) => a.status === "Open" && a.meeting === m.kind);
  return (
    <div className="ops-stack">
      <Card className="rp-closed">
        <div className="rp-mtg-bar-row">
          <div>
            <h2>
              {m.id} closed
            </h2>
            <p className="rp-dim">
              {MEETING_LABEL[m.kind]} meeting, {fmtDate(m.date)}. {m.decisions.length} decision{m.decisions.length === 1 ? "" : "s"}, {raised.length} new action{raised.length === 1 ? "" : "s"}, {carried} carried to the next meeting.
            </p>
          </div>
          <Btn variant="primary" onClick={onBack}>
            Back to meetings
          </Btn>
        </div>
      </Card>
      <div className="ops-split is-even">
        <Card title="Decisions" meta="Filed with the meeting and on each record">
          {m.decisions.length ? (
            <ul className="ops-timeline">
              {m.decisions.map((d, i) => (
                <li key={i} className="is-accent">
                  <b>{d.ref}</b> {d.text}
                  <small>
                    {fmtTime(d.at)}
                    {d.action ? `, ${d.action} raised` : ""}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rp-dim">No decisions were recorded.</p>
          )}
        </Card>
        <Card title="Open actions going into the next meeting" meta={`${open.length} open`}>
          {open.length ? (
            <ul className="rp-open-list">
              {open.map((a) => (
                <li key={a.id}>
                  <span className="ops-cell2">
                    <b>
                      {a.id} {a.title}
                    </b>
                    <small>
                      {nameOf(s, a.owner)}, due {fmtDate(a.due)}
                      {a.carried ? `, carried ${a.carried}x` : ""}
                    </small>
                  </span>
                  {a.ref && <RefLink r={a.ref} />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rp-dim">Every action is closed.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
