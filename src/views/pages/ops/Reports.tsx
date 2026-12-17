import { useCallback, useState } from "react";
import { Btn, Card, Chip, Seg } from "../../../components/ui";
import { useOps } from "../../../ops/store";
import { useFocus } from "../../../ops/nav";
import { fin, nameOf, overBudget } from "../../../ops/calc";
import { eur, fmtDate, fmtStamp, mondayOf, relAge } from "../../../ops/time";
import { REPORTS, REPORT_MEETING, nextThursday, reportDef, type ReportRow } from "../../../ops/reports";
import type { MeetingKind, OpsState, ReportId } from "../../../ops/types";
import { Ico, I, OpsPage, cls } from "./kit";
import ReportViewer from "./reports/ReportViewer";
import MeetingMode from "./reports/MeetingMode";
import Schedules from "./reports/Schedules";
import ActionsRegister from "./reports/ActionsRegister";
import ActionDrawer, { type ActionDraft } from "./reports/ActionDrawer";
import "../../../styles/ops-reports.css";

type Tab = "library" | "meeting" | "schedules" | "actions";
const ACT_KINDS = ["job", "ticket", "tender", "person", "material"] as const;
type ActKind = (typeof ACT_KINDS)[number];

export default function Reports() {
  const s = useOps();
  const [tab, setTab] = useState<Tab>("library");
  const [open, setOpen] = useState<ReportId | null>(null);
  const [date, setDate] = useState(s.today);
  const [draft, setDraft] = useState<ActionDraft | null>(null);
  const [mtgFocus, setMtgFocus] = useState<{ kind: MeetingKind; ref?: string } | null>(null);

  useFocus("Reports", (f) => {
    if (f.id && REPORTS.some((r) => r.id === f.id)) {
      setOpen(f.id as ReportId);
      setTab("library");
    }
    if (f.tab === "meeting") setTab("meeting");
    else if (f.tab === "schedules" || f.tab === "actions") setTab(f.tab);
  });

  const goMeeting = useCallback((kind: MeetingKind, ref?: string) => {
    setMtgFocus({ kind, ref });
    setTab("meeting");
  }, []);
  const clearFocus = useCallback(() => setMtgFocus(null), []);
  const openReport = (id: ReportId) => {
    setOpen(id);
    setTab("library");
  };

  const createFrom = (row: ReportRow, section: string, rid: ReportId) => {
    const ref = row.ref && (ACT_KINDS as readonly string[]).includes(row.ref.kind) ? { kind: row.ref.kind as ActKind, id: row.ref.id } : undefined;
    const meeting = REPORT_MEETING[rid];
    const owner = row.owner && s.people.some((p) => p.id === row.owner) ? row.owner : "sean";
    setDraft({ title: row.suggest || `${row.ref?.id || ""} follow up`.trim(), owner, due: nextThursday(s.today), meeting, ref, from: `${reportDef(rid).title}, ${section}` });
  };

  const openActs = s.actions.filter((a) => a.status === "Open");
  const overdue = openActs.filter((a) => a.due < s.today);
  const live = s.meetings.find((m) => m.status === "Open");
  const sub = `${REPORTS.length} reports, ${s.schedules.filter((x) => x.enabled).length} on a schedule. ${openActs.length} open actions, ${overdue.length} overdue. ${live ? `${live.id} is in progress.` : `Next contracts meeting Thursday ${fmtDate(nextThursday(s.today))}.`}`;

  return (
    <OpsPage
      className="rp-page"
      title="Reports & Meetings"
      sub={sub}
      actions={
        <Btn variant="primary" icon={<Ico d={I.play} />} onClick={() => goMeeting(live?.kind || "contracts")}>
          {live ? `Continue ${live.id}` : "Start contracts meeting"}
        </Btn>
      }
      controls={
        <Seg
          label="Reports and meetings"
          value={tab}
          onPick={(v) => setTab(v as Tab)}
          items={[
            { id: "library", label: "Reports" },
            { id: "meeting", label: "Meeting mode", count: live ? "Live" : "" },
            { id: "schedules", label: "Schedules", count: s.schedules.filter((x) => x.enabled).length },
            { id: "actions", label: "Actions", count: openActs.length },
          ]}
        />
      }
    >
      {tab === "library" &&
        (open ? (
          <ReportViewer key={open} id={open} date={date} setDate={setDate} onBack={() => setOpen(null)} onCreateAction={(row, sec) => createFrom(row, sec, open)} onActions={() => setTab("actions")} />
        ) : (
          <Library s={s} onOpen={openReport} onCreate={(row) => createFrom(row, "Exceptions this week", "costing")} onMeeting={goMeeting} onActions={() => setTab("actions")} />
        ))}
      {tab === "meeting" && <MeetingMode focus={mtgFocus} onFocused={clearFocus} onReport={(k) => openReport(k === "contracts" ? "contracts" : k === "estimating" ? "estimating" : "smallworks")} />}
      {tab === "schedules" && <Schedules onPreview={openReport} />}
      {tab === "actions" && <ActionsRegister />}
      <ActionDrawer draft={draft} onClose={() => setDraft(null)} onMeeting={(k) => goMeeting(k)} />
    </OpsPage>
  );
}

/* ── the library ───────────────────────────────────────────────────── */

function Library({ s, onOpen, onCreate, onMeeting, onActions }: { s: OpsState; onOpen: (id: ReportId) => void; onCreate: (row: ReportRow) => void; onMeeting: (k: MeetingKind, ref?: string) => void; onActions: () => void }) {
  return (
    <div className="ops-stack">
      <div className="rp-lib">
        <div className="rp-cards">
          {REPORTS.map((r, i) => {
            const last = s.reports.find((x) => x.report === r.id);
            const sch = s.schedules.find((x) => x.report === r.id);
            return (
              <Card key={r.id} className="rp-card is-hover" style={{ ["--i" as string]: i }}>
                <div className="rp-card-top">
                  <span className="rp-card-when">
                    <Ico d={I.calendar} size={13} /> {r.when}
                  </span>
                  {sch ? sch.enabled ? <Chip tone="ok" dot>Scheduled</Chip> : <Chip tone="warn">Paused</Chip> : <Chip>On request</Chip>}
                </div>
                <h3>{r.title}</h3>
                <p>{r.blurb}</p>
                <div className="rp-card-foot">
                  <span className="ops-cell2">
                    <small>For {r.audience}</small>
                    <small>{last ? `Last generated ${relAge(last.at)}, ${fmtStamp(last.at)}` : "Not generated yet"}</small>
                  </span>
                  <Btn size="sm" variant="secondary" icon={<Ico d={I.arrow} />} onClick={() => onOpen(r.id)} aria-label={`Open ${r.title}`}>
                    Open
                  </Btn>
                </div>
              </Card>
            );
          })}
        </div>
        <div className="ops-stack">
          <MondayToThursday s={s} onOpen={onOpen} onCreate={onCreate} onMeeting={onMeeting} />
          <Card title="Report history" meta={`${s.reports.length} filed`} pad={false}>
            <ul className="rp-history">
              {s.reports.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => onOpen(r.report)}>
                    <span className="ops-cell2">
                      <b>{reportDef(r.report).title}</b>
                      <small>
                        {r.period}, {r.by === "Scheduled" ? "by schedule" : nameOf(s, r.by)}
                      </small>
                    </span>
                    <span className="ops-date ops-dim">{fmtStamp(r.at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <ActionsRegister limit={8} onAll={onActions} />
    </div>
  );
}

/** Story 5 as a checklist: each step ticks itself off from the records, and each has its button. */
function MondayToThursday({ s, onOpen, onCreate, onMeeting }: { s: OpsState; onOpen: (id: ReportId) => void; onCreate: (row: ReportRow) => void; onMeeting: (k: MeetingKind, ref?: string) => void }) {
  const mon = mondayOf(s.today);
  const top = [...overBudget(s)].sort((a, b) => fin(s, a).variance - fin(s, b).variance)[0];
  const report = s.reports.find((r) => r.report === "costing" && r.at.slice(0, 10) >= mon);
  const act = top ? s.actions.find((a) => a.ref?.id === top.id && a.raisedOn >= mon && a.meeting === "contracts") : undefined;
  const mtg = s.meetings.find((m) => m.kind === "contracts" && m.date >= mon);
  const decided = !!mtg && !!top && mtg.decisions.some((d) => d.ref === top.id || (act && d.ref === act.id));
  const steps = [
    { done: !!report, title: "Monday's costing report", text: report ? `Filed ${fmtStamp(report.at)}${report.by === "Scheduled" ? " by the schedule" : ""}.` : "Not generated this week.", btn: "Open report", go: () => onOpen("costing") },
    {
      done: !!act,
      title: top ? `Raise an action on ${top.id}` : "Raise an action on the worst exception",
      text: act ? `${act.id} with ${nameOf(s, act.owner)}, due ${fmtDate(act.due)}.` : top ? `${eur(-fin(s, top).variance)} over budget, margin ${(fin(s, top).margin * 100).toFixed(2)}%.` : "Nothing over budget this week.",
      btn: "Create action",
      go: () =>
        top &&
        onCreate({
          cells: {},
          ref: { kind: "job", id: top.id },
          owner: top.cm,
          suggest: `Recovery plan for ${top.id}: bring the forecast back towards budget (${eur(-fin(s, top).variance)} over)`,
        }),
    },
    { done: !!mtg, title: "Review it at Thursday's meeting", text: mtg ? `${mtg.id}, ${fmtDate(mtg.date)}${mtg.status === "Open" ? ", in progress" : ", closed"}.` : `Thursday ${fmtDate(nextThursday(s.today))}.`, btn: mtg?.status === "Closed" ? "View" : "Meeting mode", go: () => onMeeting("contracts", act?.id || top?.id) },
    { done: decided, title: "Record the decision", text: decided ? "Decision filed on the job and with the meeting." : "Open the item in meeting mode and record what was agreed.", btn: "Record", go: () => onMeeting("contracts", act?.id || top?.id) },
  ];
  const next = steps.findIndex((x) => !x.done);
  return (
    <Card title="Monday to Thursday" meta={next < 0 ? "Done this week" : `Step ${next + 1} of 4`} className="rp-story">
      <ol className="rp-steps">
        {steps.map((st, i) => (
          <li key={i} className={cls(st.done && "is-done", i === next && "is-next")}>
            <span className="rp-step-mark">{st.done ? <Ico d={I.check} size={12} sw={2.6} /> : i + 1}</span>
            <span className="ops-cell2">
              <b>{st.title}</b>
              <small>{st.text}</small>
            </span>
            {i === next && (
              <Btn size="sm" variant="primary" onClick={st.go} disabled={i === 1 && !top}>
                {st.btn}
              </Btn>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
