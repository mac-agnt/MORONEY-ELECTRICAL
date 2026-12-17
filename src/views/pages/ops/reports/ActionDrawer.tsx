import { useEffect, useState } from "react";
import { Btn, Drawer } from "../../../../components/ui";
import { ops, useOps } from "../../../../ops/store";
import { nameOf } from "../../../../ops/calc";
import { fmtDate } from "../../../../ops/time";
import { MEETING_LABEL, nextThursday } from "../../../../ops/reports";
import type { Action, MeetingKind } from "../../../../ops/types";
import { Field, Ico, I, Input, Select, peopleOptions, RefLink } from "../kit";

export type ActionDraft = { title: string; owner: string; due: string; meeting: MeetingKind | ""; ref?: Action["ref"]; from: string };

/** Raise a management action from a report row (or anywhere on the page). It lands on the chosen
    meeting's agenda and in the outstanding actions register until someone closes it. */
export default function ActionDrawer({ draft, onClose, onMeeting }: { draft: ActionDraft | null; onClose: () => void; onMeeting: (kind: MeetingKind) => void }) {
  const s = useOps();
  const [f, setF] = useState<ActionDraft | null>(draft);
  const [err, setErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    setF(draft);
    setErr({});
    setDone(null);
  }, [draft]);
  if (!draft || !f) return null;
  const set = (p: Partial<ActionDraft>) => setF({ ...f, ...p });
  const submit = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 6) e.title = "Say what needs to happen, in a few words.";
    if (!f.owner) e.owner = "Pick who owns it.";
    if (!f.due) e.due = "Pick a due date.";
    else if (f.due < s.today) e.due = "The due date cannot be in the past.";
    setErr(e);
    if (Object.keys(e).length) return;
    const id = ops.addAction({ title: f.title.trim(), owner: f.owner, due: f.due, meeting: f.meeting || undefined, ref: f.ref });
    setDone(id);
  };
  const thu = nextThursday(s.today);
  return (
    <Drawer open onClose={onClose} title={done ? `${done} raised` : "Create a management action"} sub={done ? "It stays in the outstanding actions register until it is closed." : `From ${f.from}`} width={520}>
      {done ? (
        <div className="ops-stack">
          <div className="ops-guide">
            <h4>
              <Ico d={I.check} /> {done} is with {nameOf(s, f.owner)}, due {fmtDate(f.due)}
            </h4>
            <ol>
              <li>{f.meeting ? `It is on the agenda for the next ${MEETING_LABEL[f.meeting].toLowerCase()} meeting${f.meeting === "contracts" ? `, Thursday ${fmtDate(thu)}` : ""}.` : "It is not tied to a meeting; it shows in the register."}</li>
              {f.ref && (
                <li>
                  It is linked to <RefLink r={f.ref} />, so the record shows it too.
                </li>
              )}
              <li>When the owner reports back, record the decision in meeting mode or close the action from the register.</li>
            </ol>
          </div>
          <div className="ops-form-actions">
            <Btn variant="ghost" onClick={onClose}>
              Close
            </Btn>
            {f.meeting && (
              <Btn
                variant="primary"
                icon={<Ico d={I.play} />}
                onClick={() => {
                  onMeeting(f.meeting as MeetingKind);
                  onClose();
                }}
              >
                Go to meeting mode
              </Btn>
            )}
          </div>
        </div>
      ) : (
        <div className="ops-form">
          <div className="is-wide">
            <Field label="What needs to happen" error={err.title}>
              <Input value={f.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
            </Field>
          </div>
          <Field label="Owner" error={err.owner}>
            <Select value={f.owner} onChange={(v) => set({ owner: v })} options={[{ value: "", label: "Pick a person" }, ...peopleOptions(s, ["director", "coordinator", "finance", "cm", "estimator", "purchasing", "quality", "supervisor"])]} />
          </Field>
          <Field label="Due" error={err.due} hint={f.due ? `Next contracts meeting: Thursday ${fmtDate(thu)}` : undefined}>
            <Input type="date" value={f.due} min={s.today} onChange={(e) => set({ due: e.target.value })} />
          </Field>
          <div className="is-wide">
            <Field label="Review at" hint="The action comes up on that meeting's agenda until it is closed.">
              <Select
                value={f.meeting}
                onChange={(v) => set({ meeting: v as MeetingKind | "" })}
                options={[
                  { value: "contracts", label: "Thursday contracts managers meeting" },
                  { value: "estimating", label: "Thursday estimating review" },
                  { value: "smallworks", label: "Small works review" },
                  { value: "", label: "No meeting, register only" },
                ]}
              />
            </Field>
          </div>
          {f.ref && (
            <p className="is-wide rp-note">
              Linked to <RefLink r={f.ref} />.
            </p>
          )}
          <div className="is-wide ops-form-actions">
            <Btn variant="ghost" onClick={onClose}>
              Cancel
            </Btn>
            <Btn variant="primary" icon={<Ico d={I.plus} />} onClick={submit}>
              Raise action
            </Btn>
          </div>
        </div>
      )}
    </Drawer>
  );
}
