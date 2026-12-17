import { useState } from "react";
import { Btn, Card, Chip, Drawer, IconBtn, Menu, Seg } from "../../../../components/ui";
import { ops, useOps } from "../../../../ops/store";
import { openRef } from "../../../../ops/nav";
import { daysBetween, fmtDate } from "../../../../ops/time";
import { MEETING_LABEL } from "../../../../ops/reports";
import type { Action } from "../../../../ops/types";
import { D, Field, Ico, I, Input, RefLink, Select, Table, Who, peopleOptions, type Col } from "../kit";
import ConfirmBtn from "./ConfirmBtn";

/** Every open management action, wherever it was raised, until somebody closes it. */
export default function ActionsRegister({ limit, onAll }: { limit?: number; onAll?: () => void }) {
  const s = useOps();
  const [view, setView] = useState<"open" | "overdue" | "done">("open");
  const [edit, setEdit] = useState<Action | null>(null);
  const open = s.actions.filter((a) => a.status === "Open");
  const overdue = open.filter((a) => a.due < s.today);
  const done = s.actions.filter((a) => a.status === "Done");
  const list = (view === "open" ? open : view === "overdue" ? overdue : done).slice().sort((a, b) => a.due.localeCompare(b.due));
  const shown = limit ? list.slice(0, limit) : list;

  const cols: Col<Action>[] = [
    { key: "id", label: "Action", w: "78px", sort: (a) => a.id, render: (a) => <b className="ops-num">{a.id}</b> },
    {
      key: "title",
      label: "What",
      w: "minmax(240px,2.6fr)",
      sort: (a) => a.title,
      render: (a) => (
        <span className="ops-cell2" title={a.title}>
          <b>{a.title}</b>
          <small>
            {a.meeting ? `${MEETING_LABEL[a.meeting]} meeting` : "Register only"}, raised {fmtDate(a.raisedOn)}
            {a.history.length > 1 ? `. ${a.history[a.history.length - 1].text}` : ""}
          </small>
        </span>
      ),
    },
    { key: "ref", label: "Record", w: "90px", render: (a) => (a.ref ? <RefLink r={a.ref} /> : <span className="ops-muted">None</span>) },
    { key: "owner", label: "Owner", w: "minmax(140px,1fr)", sort: (a) => a.owner, render: (a) => <Who id={a.owner} size={22} /> },
    {
      key: "due",
      label: "Due",
      w: "130px",
      sort: (a) => a.due,
      render: (a) => {
        if (a.status === "Done") return <D iso={a.due} />;
        const late = daysBetween(a.due, s.today);
        return (
          <span className="ops-cell2">
            <D iso={a.due} />
            <small className={late > 0 ? "ops-bad" : late === 0 ? "ops-warn" : undefined}>{late > 0 ? `${late} day${late === 1 ? "" : "s"} overdue` : late === 0 ? "Due today" : `In ${-late} day${late === -1 ? "" : "s"}`}</small>
          </span>
        );
      },
    },
    { key: "carried", label: "Carried", w: "72px", num: true, sort: (a) => a.carried, render: (a) => (a.carried ? <Chip tone={a.carried >= 2 ? "bad" : "warn"}>{a.carried}x</Chip> : <span className="ops-muted">0</span>) },
    {
      key: "do",
      label: "",
      w: "210px",
      render: (a) =>
        a.status === "Open" ? (
          <span className="ops-row is-end rp-reg-act">
            <ConfirmBtn label="Complete" question="" confirm="Mark done" onConfirm={() => ops.completeAction(a.id, "Closed from the register")} />
            <Menu
              align="end"
              label={`More for ${a.id}`}
              trigger={(_o, toggle) => (
                <IconBtn label={`More for ${a.id}`} onClick={(e) => { e.stopPropagation(); toggle(); }}>
                  <Ico d="M5 12h.01 M12 12h.01 M19 12h.01" sw={3} />
                </IconBtn>
              )}
              items={[
                { label: "Change owner or due date", onSelect: () => setEdit(a) },
                ...(a.ref ? [{ label: `Open ${a.ref.id}`, onSelect: () => openRef(a.ref!) }] : []),
              ]}
            />
          </span>
        ) : (
          <Chip tone="ok" dot>
            Done
          </Chip>
        ),
    },
  ];

  return (
    <>
      <Card
        pad={false}
        title={limit ? "Outstanding actions" : undefined}
        meta={limit ? `${open.length} open, ${overdue.length} overdue. They stay here until someone closes them.` : undefined}
        actions={
          <Seg
            size="sm"
            label="Which actions"
            value={view}
            onPick={(v) => setView(v as typeof view)}
            items={[
              { id: "open", label: "Open", count: open.length },
              { id: "overdue", label: "Overdue", count: overdue.length },
              { id: "done", label: "Done", count: done.length },
            ]}
          />
        }
      >
        {!limit && <div className="rp-reg-pad" />}
        <Table cols={cols} rows={shown} rowKey={(a) => a.id} empty={view === "done" ? "No actions closed yet." : "Nothing open. Every action is closed."} />
        {limit && list.length > limit && onAll && (
          <div className="rp-more">
            <Btn variant="ghost" size="sm" onClick={onAll}>
              See all {list.length}
            </Btn>
          </div>
        )}
      </Card>
      <EditAction a={edit} onClose={() => setEdit(null)} />
    </>
  );
}

function EditAction({ a, onClose }: { a: Action | null; onClose: () => void }) {
  const s = useOps();
  const [owner, setOwner] = useState("");
  const [due, setDue] = useState("");
  const [err, setErr] = useState("");
  const [seen, setSeen] = useState<string | null>(null);
  if (a && seen !== a.id) {
    setSeen(a.id);
    setOwner(a.owner);
    setDue(a.due);
    setErr("");
  }
  if (!a) return null;
  return (
    <Drawer open onClose={() => { setSeen(null); onClose(); }} title={`Edit ${a.id}`} sub={a.title} width={480}>
      <div className="ops-form">
        <Field label="Owner">
          <Select value={owner} onChange={setOwner} options={peopleOptions(s, ["director", "coordinator", "finance", "cm", "estimator", "purchasing", "quality", "supervisor"])} />
        </Field>
        <Field label="Due" error={err}>
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
        <div className="is-wide ops-form-actions">
          <Btn variant="ghost" onClick={() => { setSeen(null); onClose(); }}>
            Cancel
          </Btn>
          <Btn
            variant="primary"
            onClick={() => {
              if (!due) return setErr("Pick a due date.");
              const note = [owner !== a.owner ? `Owner changed to ${s.people.find((p) => p.id === owner)?.name}` : "", due !== a.due ? `Due date moved to ${fmtDate(due)}` : ""].filter(Boolean).join("; ");
              if (note) ops.updateAction(a.id, { owner, due }, note);
              setSeen(null);
              onClose();
            }}
          >
            Save
          </Btn>
        </div>
      </div>
    </Drawer>
  );
}
