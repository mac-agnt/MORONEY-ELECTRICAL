import { useState } from "react";
import { Btn, Card, Check, Empty } from "../../../../components/ui";
import { ops, useOps } from "../../../../ops/store";
import { KIND_LABEL, fin } from "../../../../ops/calc";
import { eur, fmtStamp, relAge } from "../../../../ops/time";
import type { CostKind, CostTxn } from "../../../../ops/types";
import BrandLogo from "../../../../components/BrandLogo";
import { D, Ico, I, Money, RefLink, Table, type Col } from "../kit";
import ConfirmBtn from "../reports/ConfirmBtn";

type Line = { jobId: string; kind: CostKind; amount: number; desc: string };

/** A simulated LiveCosts pull: see the postings before they land, untick any you don't want, post the rest. */
export default function ImportPreview() {
  const s = useOps();
  const [lines, setLines] = useState<Line[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const fetchLines = () => {
    const l = ops.importPreview();
    setLines(l);
    setPicked(new Set(l.map((_, i) => i)));
  };
  const chosen = (lines || []).filter((_, i) => picked.has(i));
  const total = chosen.reduce((a, l) => a + l.amount, 0);

  const recent = s.txns
    .filter((t) => t.source === "LiveCosts" || t.source === "Blip")
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 12);
  const cols: Col<CostTxn>[] = [
    { key: "date", label: "Date", w: "96px", sort: (t) => t.date, render: (t) => <D iso={t.date} /> },
    { key: "job", label: "Job", w: "84px", render: (t) => <RefLink r={{ kind: "job", id: t.jobId }} /> },
    { key: "kind", label: "Type", w: "96px", render: (t) => KIND_LABEL[t.kind] },
    { key: "desc", label: "Description", w: "minmax(200px,2fr)", render: (t) => <span title={t.desc}>{t.desc}</span> },
    { key: "src", label: "Source", w: "100px", render: (t) => <span className="src-inline"><BrandLogo tool={t.source} size={14} />{t.source}</span> },
    { key: "ref", label: "Reference", w: "130px", render: (t) => <span className="ops-dim">{t.ref}</span> },
    { key: "amt", label: "Amount", w: "100px", num: true, sort: (t) => t.amount, render: (t) => <Money v={t.amount} /> },
  ];

  return (
    <div className="ops-stack">
      <Card
        title="LiveCosts import preview"
        meta={`Last import ${fmtStamp(s.lastImport)} (${relAge(s.lastImport)}). Simulated: the lines are generated from the job records, not fetched from LiveCosts.`}
        actions={
          <Btn variant={lines ? "secondary" : "primary"} size="sm" icon={<Ico d={I.refresh} />} onClick={fetchLines}>
            {lines ? "Fetch again" : "Fetch new postings"}
          </Btn>
        }
        pad={false}
      >
        {!lines ? (
          <Empty icon={<BrandLogo tool="livecosts" size={26} />} title="Nothing fetched yet" sub="Fetch the postings waiting in LiveCosts to see them line by line before anything is posted to a job." />
        ) : lines.length === 0 ? (
          <Empty title="No new postings" sub="LiveCosts has nothing waiting for the jobs in progress." />
        ) : (
          <>
            <div className="src-imp" role="table" aria-label="Postings to import">
              <div className="src-imp-row is-head" role="row">
                <span role="columnheader">
                  <Check checked={picked.size === lines.length} mixed={picked.size > 0 && picked.size < lines.length} label="Select all lines" onChange={(v) => setPicked(v ? new Set(lines.map((_, i) => i)) : new Set())} />
                </span>
                <span role="columnheader">Job</span>
                <span role="columnheader">Type</span>
                <span role="columnheader">Description</span>
                <span role="columnheader" className="is-num">Amount</span>
                <span role="columnheader" className="is-num">To complete now</span>
                <span role="columnheader" className="is-num">After</span>
                <span role="columnheader">Effect on forecast</span>
              </div>
              {lines.map((l, i) => {
                const j = s.jobs.find((x) => x.id === l.jobId);
                const etc = j ? fin(s, j).etc[l.kind] : 0;
                const over = Math.max(0, l.amount - etc);
                return (
                  <div key={i} className={`src-imp-row${picked.has(i) ? "" : " is-off"}`} role="row">
                    <span role="cell">
                      <Check checked={picked.has(i)} label={`Include ${l.jobId} ${KIND_LABEL[l.kind]}`} onChange={(v) => { const n = new Set(picked); if (v) n.add(i); else n.delete(i); setPicked(n); }} />
                    </span>
                    <span role="cell" className="ops-cell2">
                      <RefLink r={{ kind: "job", id: l.jobId }} />
                      <small>{j?.title}</small>
                    </span>
                    <span role="cell">{KIND_LABEL[l.kind]}</span>
                    <span role="cell" title={l.desc}>{l.desc}</span>
                    <span role="cell" className="is-num"><Money v={l.amount} /></span>
                    <span role="cell" className="is-num ops-dim"><Money v={etc} /></span>
                    <span role="cell" className="is-num"><Money v={Math.max(0, etc - l.amount)} /></span>
                    <span role="cell" className={over ? "ops-bad" : "ops-dim"}>{over ? `Forecast up ${eur(over)}` : "None, already forecast"}</span>
                  </div>
                );
              })}
            </div>
            <div className="src-imp-foot">
              <span className="ops-dim">
                {chosen.length} of {lines.length} lines, {eur(total)}. Labour lines post as Blip timesheets, the rest as LiveCosts invoices. Each posting moves cost from "to complete" to "posted", so the forecast only moves if it goes beyond the estimate.
              </span>
              <ConfirmBtn
                label={`Post ${chosen.length} line${chosen.length === 1 ? "" : "s"}`}
                disabled={!chosen.length}
                question={`Post ${eur(total)} to ${new Set(chosen.map((c) => c.jobId)).size} jobs?`}
                confirm="Post"
                onConfirm={() => {
                  ops.commitImport(chosen);
                  setLines(null);
                  setPicked(new Set());
                }}
              />
            </div>
          </>
        )}
      </Card>
      <Card title="Latest postings" meta="From LiveCosts and Blip, newest first. Open a job for every posting behind its forecast." pad={false}>
        <Table cols={cols} rows={recent} rowKey={(t) => t.id} dense />
      </Card>
    </div>
  );
}
