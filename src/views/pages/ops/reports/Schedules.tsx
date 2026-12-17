import { useMemo, useState } from "react";
import { AvatarStack, Btn, Card, Check, Chip, Drawer, IconBtn, Menu } from "../../../../components/ui";
import { mutate, ops, toast, useOps } from "../../../../ops/store";
import { nameOf } from "../../../../ops/calc";
import { fmtStamp, relAge } from "../../../../ops/time";
import { REPORTS, buildReport, reportDef } from "../../../../ops/reports";
import type { ReportId, ScheduledReport } from "../../../../ops/types";
import { Field, Ico, I, Input, Select, cls } from "../kit";
import ConfirmBtn from "./ConfirmBtn";

const CADENCES = ["Every Monday", "Every Tuesday", "Every Wednesday", "Every Thursday", "Every Friday", "Every weekday", "First Monday of the month"];
const OFFICE = ["director", "coordinator", "finance", "cm", "estimator", "purchasing", "quality", "supervisor"];

/** Scheduled reports. Delivery is simulated: a copy lands in each recipient's Pulse inbox, no email leaves. */
export default function Schedules({ onPreview }: { onPreview: (id: ReportId) => void }) {
  const s = useOps();
  const [edit, setEdit] = useState<ScheduledReport | "new" | null>(null);
  const unscheduled = REPORTS.filter((r) => !s.schedules.some((x) => x.report === r.id));
  return (
    <div className="ops-stack">
      <div className="ops-guide rp-sim">
        <h4>
          <Ico d={I.bolt} /> Delivery is simulated
        </h4>
        <ol>
          <li>Each schedule builds the report from the live records at the time shown and files a copy in every recipient's Pulse inbox.</li>
          <li>No email, text or WhatsApp is sent from this demonstration. "Send now" does the same thing straight away.</li>
        </ol>
      </div>
      <div className="rp-sched-list">
        {s.schedules.map((x, i) => {
          const def = reportDef(x.report);
          return (
            <Card key={x.id} className={cls("rp-sched", !x.enabled && "is-off")} style={{ ["--i" as string]: i }}>
              <div className="rp-sched-main">
                <Check checked={x.enabled} label={x.enabled ? `Pause ${def.title}` : `Turn on ${def.title}`} onChange={(v) => { ops.updateSchedule(x.id, { enabled: v }); toast(v ? `${def.title} scheduled` : `${def.title} paused`); }} />
                <div className="ops-cell2">
                  <b>{def.title}</b>
                  <small>
                    {x.enabled ? `${x.cadence} at ${x.time}` : `Paused. Was ${x.cadence.toLowerCase()} at ${x.time}`}
                  </small>
                </div>
              </div>
              <div className="rp-sched-who">
                <AvatarStack names={x.recipients.map((r) => nameOf(s, r))} max={5} size={24} />
                <small>{x.recipients.length} recipient{x.recipients.length === 1 ? "" : "s"}</small>
              </div>
              <div className="rp-sched-sent">
                <small className="ops-muted">Last delivered</small>
                <span>{x.lastSent ? `${fmtStamp(x.lastSent)} (${relAge(x.lastSent)})` : "Not yet"}</span>
              </div>
              <div className="ops-row is-end">
                <ConfirmBtn
                  label="Send now (simulated)"
                  title="Files a copy in each recipient's Pulse inbox. No email is sent."
                  question={`To ${x.recipients.length} Pulse inbox${x.recipients.length === 1 ? "" : "es"}, no email.`}
                  confirm="Send"
                  disabled={!x.recipients.length}
                  onConfirm={() => ops.sendScheduleNow(x.id)}
                />
                <Menu
                  align="end"
                  label={`More for ${def.title}`}
                  trigger={(_o, toggle) => (
                    <IconBtn label={`More for ${def.title}`} onClick={toggle}>
                      <Ico d="M5 12h.01 M12 12h.01 M19 12h.01" sw={3} />
                    </IconBtn>
                  )}
                  items={[
                    { label: "Edit schedule and recipients", onSelect: () => setEdit(x) },
                    { label: "Preview the report", onSelect: () => onPreview(x.report) },
                    { label: x.enabled ? "Pause" : "Turn on", onSelect: () => ops.updateSchedule(x.id, { enabled: !x.enabled }) },
                  ]}
                />
              </div>
            </Card>
          );
        })}
      </div>
      {unscheduled.length > 0 && (
        <div>
          <Btn variant="dashed" icon={<Ico d={I.plus} />} onClick={() => setEdit("new")}>
            Schedule another report
          </Btn>
        </div>
      )}
      <EditSchedule target={edit} onClose={() => setEdit(null)} />
    </div>
  );
}

function EditSchedule({ target, onClose }: { target: ScheduledReport | "new" | null; onClose: () => void }) {
  const s = useOps();
  const unscheduled = REPORTS.filter((r) => !s.schedules.some((x) => x.report === r.id));
  const init = (): ScheduledReport =>
    target && target !== "new" ? { ...target, recipients: [...target.recipients] } : { id: "", report: unscheduled[0]?.id || "handover", cadence: "Every Friday", time: "16:00", recipients: ["sean"], enabled: true };
  const [f, setF] = useState<ScheduledReport>(init);
  const [key, setKey] = useState<string | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const k = target === "new" ? "new" : target?.id || null;
  if (k !== key) {
    setKey(k);
    if (target) setF(init());
    setErr({});
  }
  const preview = useMemo(() => (target ? buildReport(s, f.report, s.today) : null), [s, f.report, target]);
  if (!target || !preview) return null;
  const people = s.people.filter((p) => OFFICE.includes(p.kind));
  const toggle = (id: string) => setF({ ...f, recipients: f.recipients.includes(id) ? f.recipients.filter((r) => r !== id) : [...f.recipients, id] });
  const save = () => {
    const e: Record<string, string> = {};
    if (!f.recipients.length) e.recipients = "Pick at least one recipient.";
    if (!/^\d{2}:\d{2}$/.test(f.time)) e.time = "Use 24-hour time, for example 07:00.";
    setErr(e);
    if (Object.keys(e).length) return;
    if (target === "new") {
      mutate((d) => {
        d.schedules.push({ ...f, id: `SCH-${d.schedules.length + 1 + d.seq}` });
        d.seq++;
      }, `Scheduled ${reportDef(f.report).title}, ${f.cadence.toLowerCase()} at ${f.time}`);
      toast(`${reportDef(f.report).title} scheduled`);
    } else {
      ops.updateSchedule(target.id, { cadence: f.cadence, time: f.time, recipients: f.recipients, enabled: f.enabled });
      toast("Schedule saved");
    }
    onClose();
  };
  return (
    <Drawer open onClose={onClose} title={target === "new" ? "Schedule a report" : `Edit ${reportDef(f.report).title}`} sub="Delivery is simulated: a copy goes to each recipient's Pulse inbox." width={560}>
      <div className="ops-form">
        {target === "new" && (
          <div className="is-wide">
            <Field label="Report">
              <Select value={f.report} onChange={(v) => setF({ ...f, report: v as ReportId })} options={unscheduled.map((r) => ({ value: r.id, label: r.title }))} />
            </Field>
          </div>
        )}
        <Field label="When">
          <Select value={f.cadence} onChange={(v) => setF({ ...f, cadence: v })} options={CADENCES} />
        </Field>
        <Field label="Time" error={err.time}>
          <Input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
        </Field>
        <div className="is-wide">
          <Field label={`Recipients (${f.recipients.length})`} error={err.recipients}>
            <div className="rp-people" role="group" aria-label="Recipients">
              {people.map((p) => (
                <label key={p.id} className={cls("rp-person", f.recipients.includes(p.id) && "is-on")}>
                  <input type="checkbox" checked={f.recipients.includes(p.id)} onChange={() => toggle(p.id)} />
                  <span className="ops-cell2">
                    <b>{p.name}</b>
                    <small>{p.role}</small>
                  </span>
                </label>
              ))}
            </div>
          </Field>
        </div>
        <label className="rp-toggle is-wide">
          <input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} />
          <span>Schedule is on</span>
        </label>
        <div className="is-wide rp-mail">
          <span className="rp-mail-label">What recipients see in Pulse</span>
          <div className="rp-mail-card">
            <b>
              {preview.title}, {preview.period}
            </b>
            <small>
              To {f.recipients.map((r) => nameOf(s, r)).join(", ") || "nobody yet"}. {f.cadence} at {f.time}.
            </small>
            <p>{preview.intro}</p>
            <ul>
              {preview.summary.slice(0, 5).map((x) => (
                <li key={x.label}>
                  <span>{x.label}</span>
                  <b className={cls(x.tone && "ops-" + x.tone)}>{x.value}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="is-wide ops-form-actions">
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn variant="primary" onClick={save}>
            {target === "new" ? "Add schedule" : "Save schedule"}
          </Btn>
        </div>
      </div>
    </Drawer>
  );
}
