/* Shared parts for the Moroney operations modules. Built on the Pulse primitives in components/ui.tsx
   and styled in styles/ops.css; colours come from the theme tokens only. */

import { useMemo, useState, type ReactNode } from "react";
import { Avatar, Chip, PageHead, type Tone } from "../../../components/ui";
import { useOps, useToasts } from "../../../ops/store";
import { openRef, type Ref } from "../../../ops/nav";
import { STAGE_TONE, healthOf, nameOf } from "../../../ops/calc";
import { eur, fmtDate, pct } from "../../../ops/time";
import type { Job, OpsState, Stage } from "../../../ops/types";
import "../../../styles/ops.css";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/** The page frame every operations module uses: PageHead plus the body. */
export function OpsPage({ title, sub, actions, controls, children, className }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; controls?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cls("ui-page is-wide ops-page", className)}>
      <PageHead title={title} sub={sub} actions={actions}>
        {controls}
      </PageHead>
      {children}
      <Toasts />
    </div>
  );
}

export function Toasts() {
  const list = useToasts();
  if (!list.length) return null;
  return (
    <div className="ops-toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={cls("ops-toast", t.tone && "is-" + t.tone)}>
          <Ico d="M5 12.5l4.2 4.2L19 7" />
          {t.text}
        </div>
      ))}
    </div>
  );
}

export const Ico = ({ d, size = 15, sw = 1.8 }: { d: string; size?: number; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
export const I = {
  arrow: "M5 12h13 M13 6.5 18.5 12 13 17.5",
  plus: "M12 5v14 M5 12h14",
  check: "M5 12.5l4.2 4.2L19 7",
  x: "M6 6l12 12 M18 6 6 18",
  down: "M6 9.5l6 6 6-6",
  up: "M6 14.5l6-6 6 6",
  sort: "M8 9.5 12 5.5l4 4 M8 14.5l4 4 4-4",
  bolt: "M13 3 5 13.5h6L10 21l8-10.5h-6Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7.5V12l3 2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4.5 20c.9-3.4 3.8-5.3 7.5-5.3s6.6 1.9 7.5 5.3",
  doc: "M7 3.5h7l4.5 4.5v11A1.5 1.5 0 0 1 17 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z M14 3.5V8h4.5",
  print: "M7 8.5V4h10v4.5 M7 16.5H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 8.5h14a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-2 M7 13.5h10V20H7Z",
  download: "M12 4.5v11 M7.5 11 12 15.5 16.5 11 M5 19.5h14",
  chat: "M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-4-.8L3 21l1.9-4.9A8.3 8.3 0 0 1 4 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z",
  pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z M12 12.5a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z",
  camera: "M4 8h3l1.6-2.5h6.8L17 8h3v11H4Z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  flag: "M5.5 21V4.5h11l-1.6 4 1.6 4h-11",
  refresh: "M20 12a8 8 0 1 1-2.3-5.6 M20 4.5v4h-4",
  play: "M8 5.5v13l10-6.5Z",
  calendar: "M4 5.5h16v14H4Z M4 9.5h16 M8.5 3.5v4 M15.5 3.5v4",
  spark: "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M6 6l2.5 2.5 M15.5 15.5 18 18 M6 18l2.5-2.5 M15.5 8.5 18 6",
};

/* ── money and numbers ─────────────────────────────────────────────── */

export const Money = ({ v, tone, signed }: { v: number; tone?: "auto" | "bad" | "ok"; signed?: boolean }) => {
  const t = tone === "auto" ? (v < 0 ? "bad" : v > 0 ? "ok" : undefined) : tone;
  return <span className={cls("ops-num", t && "is-" + t)}>{signed && v > 0 ? "+" : ""}{eur(v)}</span>;
};
export const Pct = ({ v, tone }: { v: number; tone?: Tone }) => <span className={cls("ops-num", tone && "is-" + tone)}>{pct(v)}</span>;
export const D = ({ iso }: { iso?: string }) => <span className="ops-date">{fmtDate(iso)}</span>;

/* ── chips ─────────────────────────────────────────────────────────── */

export const StageChip = ({ stage }: { stage: Stage }) => <Chip tone={STAGE_TONE[stage]} dot>{stage}</Chip>;
export function HealthChip({ s, job }: { s: OpsState; job: Job }) {
  const h = healthOf(s, job);
  return (
    <Chip tone={h.tone} dot>
      {h.label}
    </Chip>
  );
}

/* ── people and record links ───────────────────────────────────────── */

export function Who({ id, sub, size = 24 }: { id?: string; sub?: ReactNode; size?: number }) {
  const s = useOps();
  const name = id ? nameOf(s, id) : "Unassigned";
  return (
    <span className="ops-who">
      <Avatar name={name} size={size} />
      <span>
        <b>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
    </span>
  );
}

export function RefLink({ r, children, tab }: { r: Ref; children?: ReactNode; tab?: string }) {
  return (
    <button
      type="button"
      className="ops-ref"
      onClick={(e) => {
        e.stopPropagation();
        openRef(r, tab);
      }}
    >
      {children || r.id}
    </button>
  );
}

/* ── forms ─────────────────────────────────────────────────────────── */

export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <label className={cls("ops-field", error && "is-error")}>
      <span className="ops-field-label">{label}</span>
      {children}
      {hint && !error && <span className="ops-field-hint">{hint}</span>}
      {error && <span className="ops-field-error">{error}</span>}
    </label>
  );
}
export const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cls("ops-input", p.className)} />;
export const TextArea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={cls("ops-input is-area", p.className)} />;
export function Select({ value, onChange, options, ...rest }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[] } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value">) {
  return (
    <select {...rest} className="ops-input is-select" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}
export const peopleOptions = (s: OpsState, kinds?: string[]) => s.people.filter((p) => !kinds || kinds.includes(p.kind)).map((p) => ({ value: p.id, label: `${p.name}, ${p.role}` }));

/* ── tables ────────────────────────────────────────────────────────── */

export type Col<T> = { key: string; label: string; w: string; num?: boolean; sort?: (r: T) => number | string; render: (r: T) => ReactNode };

/** A sortable table on the shared .ui-table grid. Click a head to sort; click again to flip. */
export function Table<T>({ cols, rows, rowKey, onRow, selected, initialSort, empty, dense }: { cols: Col<T>[]; rows: T[]; rowKey: (r: T) => string; onRow?: (r: T) => void; selected?: string | null; initialSort?: { key: string; dir: 1 | -1 }; empty?: ReactNode; dense?: boolean }) {
  const [sort, setSort] = useState(initialSort || null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const c = cols.find((x) => x.key === sort.key);
    if (!c?.sort) return rows;
    return [...rows].sort((a, b) => {
      const x = c.sort!(a), y = c.sort!(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, cols]);
  const template = cols.map((c) => c.w).join(" ");
  return (
    <div className={cls("ui-table ops-table", dense && "is-dense")} style={{ ["--cols" as string]: template }} role="table">
      <div className="ui-tr is-head" role="row">
        {cols.map((c) => (
          <div key={c.key} className={cls("ui-td", c.num && "is-num")} role="columnheader">
            {c.sort ? (
              <button type="button" className={cls("ops-sort", sort?.key === c.key && "is-on")} onClick={() => setSort((p) => (p?.key === c.key ? { key: c.key, dir: (p.dir * -1) as 1 | -1 } : { key: c.key, dir: c.num ? -1 : 1 }))}>
                {c.label}
                <Ico d={sort?.key === c.key ? (sort.dir === 1 ? I.up : I.down) : I.sort} size={11} sw={2.2} />
              </button>
            ) : (
              c.label
            )}
          </div>
        ))}
      </div>
      {sorted.map((r, i) => (
        <div key={rowKey(r)} className={cls("ui-tr", onRow && "is-click", selected === rowKey(r) && "is-selected")} style={{ ["--i" as string]: Math.min(i, 14) }} role="row" onClick={onRow ? () => onRow(r) : undefined} tabIndex={onRow ? 0 : undefined} onKeyDown={onRow ? (e) => e.key === "Enter" && onRow(r) : undefined}>
          {cols.map((c) => (
            <div key={c.key} className={cls("ui-td", c.num && "is-num")} role="cell">
              {c.render(r)}
            </div>
          ))}
        </div>
      ))}
      {!sorted.length && <div className="ops-empty-row">{empty || "Nothing matches these filters."}</div>}
    </div>
  );
}

/* ── small charts (SVG, theme colours) ─────────────────────────────── */

export function Spark({ values, w = 120, h = 32, tone = "ink" }: { values: number[]; w?: number; h?: number; tone?: "ink" | "accent" | "bad" | "ok" }) {
  if (values.length < 2) return null;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={"ops-spark is-" + tone} aria-hidden="true">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" />
    </svg>
  );
}

/** A horizontal stacked bar: actual, committed, to complete, against a budget marker. */
export function CostBar({ actual, committed, etc, budget, max }: { actual: number; committed: number; etc: number; budget: number; max: number }) {
  const w = (v: number) => `${Math.max(0, (v / (max || 1)) * 100)}%`;
  const over = actual + committed + etc > budget;
  return (
    <div className="ops-costbar" title={`Actual ${eur(actual)}, committed ${eur(committed)}, to complete ${eur(etc)}, budget ${eur(budget)}`}>
      <i className="is-actual" style={{ width: w(actual) }} />
      <i className="is-committed" style={{ width: w(committed) }} />
      <i className={cls("is-etc", over && "is-over")} style={{ width: w(etc) }} />
      <b style={{ left: w(budget) }} />
    </div>
  );
}

export function Legend({ items }: { items: { label: string; cls: string }[] }) {
  return (
    <div className="ops-legend">
      {items.map((i) => (
        <span key={i.label}>
          <i className={i.cls} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/* ── exports ───────────────────────────────────────────────────────── */

export function downloadCSV(name: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name.endsWith(".csv") ? name : name + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Opens a clean printable document; the browser's print dialog saves it as PDF. */
export function printDoc(title: string, bodyHtml: string) {
  const w = window.open("", "_blank", "width=980,height=1200");
  if (!w) return false;
  w.document.write(`<!doctype html><html lang="en-IE"><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page{size:A4;margin:16mm 14mm}
  body{font-family:Geist,system-ui,-apple-system,Segoe UI,sans-serif;color:#17191D;margin:0;font-size:11.5px;line-height:1.5}
  header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #D9232E;padding-bottom:10px;margin-bottom:16px}
  header img{height:38px}
  h1{font-size:19px;margin:0 0 2px;letter-spacing:-.3px} h2{font-size:13.5px;margin:20px 0 8px}
  .meta{color:#5b606a;font-size:11px}
  table{width:100%;border-collapse:collapse;margin:6px 0 10px} th,td{text-align:left;padding:5px 6px;border-bottom:1px solid #E5E7EB;vertical-align:top}
  th{font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:#5b606a} td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
  .bad{color:#B3141D;font-weight:600} .ok{color:#16794A} p{margin:4px 0 8px}
  .kpis{display:flex;gap:10px;margin:8px 0 4px} .kpis div{flex:1;border:1px solid #E5E7EB;border-radius:8px;padding:8px 10px} .kpis b{display:block;font-size:16px}
  footer{margin-top:24px;border-top:1px solid #E5E7EB;padding-top:8px;color:#8a8f98;font-size:10px}
</style></head><body>
<header><div><h1>${title}</h1><div class="meta">Moroney Electrical Contractors (Kilkenny) Ltd · Generated in Pulse ${new Date().toLocaleString("en-GB", { timeZone: "Europe/Dublin", hour12: false }).replace(",", "")}</div></div><img src="${location.origin}/brand/moroney-logo-2026.png" alt="Moroney Electrical"></header>
${bodyHtml}
<footer>Demonstration data. All figures, records and names other than the company are fictional.</footer>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script>
</body></html>`);
  w.document.close();
  return true;
}

/** Plain-text escape for printDoc bodies. */
export const h = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
