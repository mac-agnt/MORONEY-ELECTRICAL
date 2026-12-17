import { useEffect, useState } from "react";
import { Btn, Card, Chip, Empty, IconBtn, Menu, Seg } from "../../../components/ui";
import { ops, useOps } from "../../../ops/store";
import { openOps, useFocus } from "../../../ops/nav";
import { nameOf } from "../../../ops/calc";
import { fmtStamp, relAge } from "../../../ops/time";
import type { OpsState, Source } from "../../../ops/types";
import BrandLogo from "../../../components/BrandLogo";
import { markOf } from "../../../components/brandMarks";
import { Ico, I, OpsPage, RefLink, Who, cls } from "./kit";
import ConfirmBtn from "./reports/ConfirmBtn";
import WhatsAppInbox from "./sources/WhatsAppInbox";
import ImportPreview from "./sources/ImportPreview";
import "../../../styles/ops-sources.css";

type Tab = "connectors" | "import" | "whatsapp";
const IDS: Source["id"][] = ["LiveCosts", "Blip", "Excel", "Outlook", "WhatsApp"];
const MATCH_REF: Record<string, { kind: "job" | "tender"; id: string }> = { "LCM-1": { kind: "job", id: "ME-2481" }, "BLM-1": { kind: "job", id: "ME-2481" }, "XLM-1": { kind: "tender", id: "TN-0611" } };
const MATCH_EFFECT: Record<string, string> = {
  "LCM-1": "Posts €1,260 of labour to ME-2481.",
  "BLM-1": "Adds a timesheet note to ME-2481.",
  "XLM-1": "Marks the clash as handled; verify the outcome in the tender register.",
};

/** How old a refresh can be before we call it out, by cadence. */
function staleHours(c: string) {
  if (/minute|live/i.test(c)) return 24;
  if (/nightly|daily/i.test(c)) return 30;
  return 24 * 7;
}
const ageH = (ts: string) => (Date.now() - new Date(ts).getTime()) / 3600000;
const isSourceId = (x: string): x is Source["id"] => (IDS as string[]).includes(x);

export default function Sources() {
  const s = useOps();
  const [tab, setTab] = useState<Tab>("connectors");
  const [hi, setHi] = useState<string | null>(null);

  useFocus("Sources", (f) => {
    const t = f.tab === "whatsapp" || f.tab === "import" || f.tab === "connectors" ? f.tab : null;
    if (f.id?.startsWith("WA-")) {
      setTab("whatsapp");
      setHi(f.id);
      return;
    }
    setTab(t || "connectors");
    if (f.id && isSourceId(f.id)) setHi(f.id);
  });
  useEffect(() => {
    if (!hi || !isSourceId(hi) || tab !== "connectors") return;
    const t = window.setTimeout(() => document.getElementById("src-" + hi)?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
    const u = window.setTimeout(() => setHi(null), 4000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(u);
    };
  }, [hi, tab]);

  const issues = s.sources.reduce((a, x) => a + x.matches.filter((m) => !m.resolved).length, 0);
  const waNew = s.wa.filter((w) => w.status === "New").length;
  const sub = `${s.sources.length} simulated connectors feeding one record. ${issues} matching issue${issues === 1 ? "" : "s"} to resolve, ${waNew} WhatsApp update${waNew === 1 ? "" : "s"} waiting. Nothing here contacts a real system.`;

  return (
    <OpsPage
      className="src-page"
      title="Connected Systems"
      sub={sub}
      actions={
        <Btn variant="primary" icon={<Ico d={I.download} />} onClick={() => setTab("import")}>
          Preview LiveCosts import
        </Btn>
      }
      controls={
        <Seg
          label="Connected systems"
          value={tab}
          onPick={(v) => setTab(v as Tab)}
          items={[
            { id: "connectors", label: "Connectors", count: issues || "" },
            { id: "import", label: "LiveCosts import" },
            { id: "whatsapp", label: "WhatsApp inbox", count: waNew || "" },
          ]}
        />
      }
    >
      {tab === "connectors" && <Connectors s={s} hi={hi} onTab={setTab} />}
      {tab === "import" && <ImportPreview />}
      {tab === "whatsapp" && <WhatsAppInbox highlight={hi} />}
    </OpsPage>
  );
}

function Connectors({ s, hi, onTab }: { s: OpsState; hi: string | null; onTab: (t: Tab) => void }) {
  const open = s.sources.flatMap((src) => src.matches.filter((m) => !m.resolved).map((m) => ({ src, m })));
  const resolved = s.sources.flatMap((src) => src.matches.filter((m) => m.resolved).map((m) => ({ src, m })));
  const events = s.log.filter((l) => isSourceId(l.who) || IDS.some((id) => l.text.startsWith(id)) || /^WhatsApp/.test(l.text)).slice(0, 14);
  return (
    <div className="ops-stack">
      <div className="src-cards">
        {s.sources.map((src, i) => (
          <ConnectorCard key={src.id} src={src} i={i} on={hi === src.id} onTab={onTab} waNew={s.wa.filter((w) => w.status === "New").length} />
        ))}
        <div className="src-note">
          <Ico d={I.bolt} />
          <p>
            Every connector on this page is simulated for the demonstration. Refresh, import and resolve change the records held in this browser only; Pulse makes no external requests and sends no messages.
          </p>
        </div>
      </div>

      <div className="ops-split is-even">
        <Card title="Unresolved matching issues" meta={open.length ? `${open.length} where a source record does not line up with Pulse` : "Everything lines up"} pad={false}>
          {open.length ? (
            <ul className="src-issues">
              {open.map(({ src, m }) => (
                <li key={m.id}>
                  <span className="src-issue-src">
                    <SourceTile id={src.id} size={30} />
                  </span>
                  <div className="src-issue-body">
                    <div className="src-issue-top">
                      <b>{src.id}</b>
                      <span className="ops-dim">{m.id}</span>
                      {MATCH_REF[m.id] && <RefLink r={MATCH_REF[m.id]} />}
                    </div>
                    <p>{m.text}</p>
                    <p className="src-fix">
                      <Ico d={I.spark} size={13} /> Suggested fix: <b>{m.fix}</b>. {MATCH_EFFECT[m.id] || ""}
                    </p>
                  </div>
                  <ConfirmBtn label="Resolve" question={m.fix + "?"} confirm="Apply fix" onConfirm={() => ops.resolveMatch(src.id, m.id)} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={<Ico d={I.check} />} title="No matching issues" sub="Every posting, hour and note from the connected systems is matched to a Pulse record." />
          )}
          {resolved.length > 0 && (
            <div className="src-resolved">
              <span className="ops-dim">Resolved</span>
              {resolved.map(({ src, m }) => (
                <Chip key={m.id} tone="ok" dot>
                  {src.id} {m.id}: {m.fix}
                </Chip>
              ))}
            </div>
          )}
        </Card>

        <Card title="Recent sync events" meta="What each connector brought in, newest first" pad={false}>
          {events.length ? (
            <ul className="src-events">
              {events.map((e) => (
                <li key={e.id}>
                  <span className="src-ev-src">{isSourceId(e.who) ? <SourceTile id={e.who} size={24} /> : <Ico d={I.refresh} />}</span>
                  <span className="ops-cell2">
                    <b>{e.text}</b>
                    <small>
                      {isSourceId(e.who) ? e.who : nameOf(s, e.who)}, {fmtStamp(e.at)}
                    </small>
                  </span>
                  {e.ref && e.ref.kind !== "report" && e.ref.kind !== "action" && <RefLink r={e.ref} />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="src-pad ops-dim">No sync events yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

export function SourceTile({ id, size = 40 }: { id: string; size?: number }) {
  const m = markOf(id);
  return (
    <span className="src-tile" style={{ width: size, height: size, background: m?.tile, borderRadius: Math.round(size * 0.26) }}>
      <BrandLogo tool={id} size={Math.round(size * (id === "LiveCosts" || id === "Blip" ? 0.78 : 0.62))} />
    </span>
  );
}

function ConnectorCard({ src, i, on, onTab, waNew }: { src: Source; i: number; on: boolean; onTab: (t: Tab) => void; waNew: number }) {
  const stale = ageH(src.lastRefresh) > staleHours(src.cadence);
  const issues = src.matches.filter((m) => !m.resolved).length;
  const items: Record<Source["id"], { label: string; onSelect: () => void }[]> = {
    LiveCosts: [{ label: "Preview the next import", onSelect: () => onTab("import") }, { label: "Open Job Costing", onSelect: () => openOps("Costing") }],
    Blip: [{ label: "Open the roster", onSelect: () => openOps("Roster", { tab: "board" }) }],
    Excel: [{ label: "Open the tender register", onSelect: () => openOps("Tenders") }],
    Outlook: [{ label: "Tenders awaiting an outcome", onSelect: () => openOps("Tenders", { filter: "awaiting" }) }],
    WhatsApp: [{ label: `Open the WhatsApp inbox (${waNew})`, onSelect: () => onTab("whatsapp") }],
  };
  return (
    <Card className={cls("src-card", on && "is-focus")} style={{ ["--i" as string]: i }}>
      <div id={"src-" + src.id} className="src-card-head">
        <SourceTile id={src.id} size={44} />
        <div className="ops-cell2">
          <b className="src-name">{src.id}</b>
          <small>Simulated connector</small>
        </div>
        {issues ? <Chip tone="warn">{issues} to match</Chip> : stale ? <Chip tone="warn">Stale</Chip> : <Chip tone="ok" dot>Up to date</Chip>}
      </div>
      <p className="src-holds">{src.holds}</p>
      <dl className="src-kv">
        <dt>Owner</dt>
        <dd>
          <Who id={src.owner} size={20} />
        </dd>
        <dt>Refreshes</dt>
        <dd>{src.cadence}</dd>
        <dt>Last refresh</dt>
        <dd className={stale ? "ops-warn" : undefined}>
          {relAge(src.lastRefresh)}
          <small>{fmtStamp(src.lastRefresh)}</small>
        </dd>
        <dt>Records</dt>
        <dd className="ops-num">{src.records.toLocaleString("en-IE")}</dd>
      </dl>
      {stale && <p className="src-stale">Not refreshed in {Math.round(ageH(src.lastRefresh) / 24)} days. Figures from {src.id} may be out of date until it is refreshed.</p>}
      <div className="ops-row is-end src-card-foot">
        <Menu
          align="end"
          label={`More for ${src.id}`}
          trigger={(_o, toggle) => (
            <IconBtn label={`More for ${src.id}`} onClick={toggle}>
              <Ico d="M5 12h.01 M12 12h.01 M19 12h.01" sw={3} />
            </IconBtn>
          )}
          items={items[src.id]}
        />
        <Btn size="sm" variant="primary" icon={<Ico d={I.refresh} />} onClick={() => ops.refreshSource(src.id)}>
          Refresh
        </Btn>
      </div>
    </Card>
  );
}
