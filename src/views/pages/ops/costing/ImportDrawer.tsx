/* The simulated LiveCosts import: preview the postings waiting in LiveCosts, tick the ones to take,
   confirm, and they post against the jobs. */

import { useState } from "react";
import { Btn, Check, Drawer } from "../../../../components/ui";
import { ops, useOps } from "../../../../ops/store";
import { KIND_LABEL, fin } from "../../../../ops/calc";
import { eur, fmtStamp, isoWeek, relAge } from "../../../../ops/time";
import { cls } from "../kit";

export function ImportDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Drawer open={open} onClose={onClose} title="Import from LiveCosts" sub="Postings waiting in LiveCosts since the last import. Simulated: nothing leaves this browser." width={700}>
      {open && <ImportBody onDone={onClose} />}
    </Drawer>
  );
}

function ImportBody({ onDone }: { onDone: () => void }) {
  const s = useOps();
  const [lines] = useState(() => ops.importPreview());
  const [on, setOn] = useState<Set<number>>(() => new Set(lines.map((_, i) => i)));
  const [confirm, setConfirm] = useState(false);
  const picked = lines.filter((_, i) => on.has(i));
  const total = picked.reduce((a, l) => a + l.amount, 0);
  const src = s.sources.find((x) => x.id === "LiveCosts");
  if (!lines.length)
    return <p className="ops-dim">Nothing is waiting in LiveCosts. The last import was {relAge(s.lastImport)}.</p>;
  return (
    <div className="ops-stack">
      <div className="cst-imp-meta">
        <span>
          Last import {relAge(s.lastImport)}, {fmtStamp(s.lastImport)}
        </span>
        <span>{src ? `${src.records.toLocaleString("en-IE")} postings held` : ""}</span>
        <span>Week {isoWeek(s.today)}</span>
      </div>
      <div className="cst-imp" role="table" aria-label="Postings to import">
        <div className="cst-imp-row is-head" role="row">
          <span role="columnheader">
            <Check checked={on.size === lines.length} mixed={on.size > 0 && on.size < lines.length} label="Select all postings" onChange={(v) => setOn(v ? new Set(lines.map((_, i) => i)) : new Set())} />
          </span>
          <span role="columnheader">Job</span>
          <span role="columnheader">Posting</span>
          <span role="columnheader">Type</span>
          <span role="columnheader" className="is-num">
            Amount
          </span>
        </div>
        {lines.map((l, i) => {
          const j = s.jobs.find((x) => x.id === l.jobId);
          const left = j ? fin(s, j).etc[l.kind] : 0;
          return (
            <div key={i} className={cls("cst-imp-row", !on.has(i) && "is-off")} role="row">
              <span role="cell">
                <Check
                  checked={on.has(i)}
                  label={`Import ${l.desc} for ${l.jobId}`}
                  onChange={(v) => {
                    const n = new Set(on);
                    if (v) n.add(i);
                    else n.delete(i);
                    setOn(n);
                    setConfirm(false);
                  }}
                />
              </span>
              <span role="cell" className="ops-cell2">
                <b>{l.jobId}</b>
                <small>{j?.title}</small>
              </span>
              <span role="cell" className="ops-cell2">
                <b>{l.desc}</b>
                <small>
                  {eur(left)} left to complete on {KIND_LABEL[l.kind].toLowerCase()}
                </small>
              </span>
              <span role="cell">{KIND_LABEL[l.kind]}</span>
              <span role="cell" className="ops-num is-num">
                {eur(l.amount)}
              </span>
            </div>
          );
        })}
        <div className="cst-imp-row is-total" role="row">
          <span role="cell" />
          <span role="cell">
            <b>
              {picked.length} of {lines.length} selected
            </b>
          </span>
          <span role="cell" />
          <span role="cell" />
          <span role="cell" className="ops-num is-num">
            <b>{eur(total)}</b>
          </span>
        </div>
      </div>
      <p className="cst-note">Each posting moves cost from estimate to complete into actual. Forecasts only move where a posting is larger than what was left to complete, so importing never double counts.</p>
      {confirm && (
        <div className="cst-confirm" role="alert">
          Post {picked.length} line{picked.length === 1 ? "" : "s"} worth {eur(total)} to {new Set(picked.map((l) => l.jobId)).size} jobs? The LiveCosts refresh time updates to now.
        </div>
      )}
      <div className="ops-form-actions">
        <Btn variant="ghost" onClick={confirm ? () => setConfirm(false) : onDone}>
          {confirm ? "Back" : "Cancel"}
        </Btn>
        <Btn
          variant="primary"
          disabled={!picked.length}
          onClick={() => {
            if (!confirm) return setConfirm(true);
            ops.commitImport(picked);
            onDone();
          }}
        >
          {confirm ? "Confirm import" : `Import ${picked.length} posting${picked.length === 1 ? "" : "s"}`}
        </Btn>
      </div>
    </div>
  );
}
