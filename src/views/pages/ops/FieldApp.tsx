import { useMemo, useRef, useState, type ChangeEvent } from "react";
import "../../../styles/field.css";
import LiveMap, { type LatLng } from "../../../components/LiveMap";
import { GEO } from "../../../logic/data";
import { ops, mutate, useOps, useToasts } from "../../../ops/store";
import { nameOf } from "../../../ops/calc";
import { fmtDate } from "../../../ops/time";
const nowIso = () => new Date().toISOString();
import type { Job, OpsState, Ticket } from "../../../ops/types";
import { PersonaPopover, personaOf } from "../../PersonaSwitch";

/* The site electrician's view: phone first, big touch targets, today's work only. It shows where to go,
   what is outstanding and lets the electrician post an update, ask for parts, add photos and submit a
   repair for verification. No commercial figures appear anywhere in it. */

const ME = "jamie";
const YARD: LatLng = [52.6627, -7.2306];

type Geo = { places: Record<string, LatLng>; sites: Record<string, [string, number, number, boolean?][]> };
const G = GEO as unknown as Geo;
const REGION_PLACE: Record<string, string> = { Kilkenny: "Kilkenny HQ", Carlow: "Carlow", Waterford: "Waterford", Wexford: "Wexford", Dublin: "Dublin" };

function where(customer: string, region: string): LatLng {
  const list = G.sites[REGION_PLACE[region] || "Kilkenny HQ"] || [];
  const hit = list.find((x) => x[0].toLowerCase().includes(customer.toLowerCase().split(" ")[0]));
  if (hit) return [hit[1], hit[2]];
  return G.places[REGION_PLACE[region] || "Kilkenny HQ"] || YARD;
}

/** Shrinks a camera photo so it fits the demo's local storage. */
function shrink(file: File): Promise<string> {
  return new Promise((ok, fail) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 720 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = fail;
    img.src = url;
  });
}

type Item = { kind: "ticket"; t: Ticket } | { kind: "job"; j: Job; label: string };

function itemsFor(s: OpsState): Item[] {
  const tickets = s.tickets.filter((t) => t.electrician === ME && t.status !== "Completed");
  const today = s.shifts.filter((x) => x.person === ME && x.date === s.today && x.kind === "site" && x.jobId);
  const jobs = today
    .map((x) => ({ j: s.jobs.find((j) => j.id === x.jobId), label: x.label }))
    .filter((x): x is { j: Job; label: string } => !!x.j);
  return [...tickets.map((t) => ({ kind: "ticket" as const, t })), ...jobs.map((x) => ({ kind: "job" as const, j: x.j, label: x.label }))];
}

export default function FieldApp({ theme, toggleTheme }: { theme: string; toggleTheme: () => void }) {
  const s = useOps();
  const toasts = useToasts();
  const me = personaOf("field");
  const avatar = useRef<HTMLButtonElement>(null);
  const [switching, setSwitching] = useState(false);
  const items = useMemo(() => itemsFor(s), [s]);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((x) => (x.kind === "ticket" ? x.t.id : x.j.id) === openId) || null;
  const shift = s.shifts.find((x) => x.person === ME && x.date === s.today);

  return (
    <div className="fd" data-theme-name={theme}>
      <header className="fd-top">
        {open ? (
          <button type="button" className="fd-icon" aria-label="Back to today" onClick={() => setOpenId(null)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
        ) : (
          <img className="fd-mark" src="/brand/moroney-mark.svg" alt="" />
        )}
        <div className="fd-title">
          <b>{open ? (open.kind === "ticket" ? open.t.id : open.j.id) : "Today"}</b>
          <small>{open ? (open.kind === "ticket" ? open.t.customer : open.j.client) : fmtDate(s.today)}</small>
        </div>
        <button type="button" className="fd-icon" aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} onClick={toggleTheme}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {theme === "light" ? <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /> : <path d="M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6 7 7 M17 17l1.4 1.4 M5.6 18.4 7 17 M17 7l1.4-1.4 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />}
          </svg>
        </button>
        <button ref={avatar} type="button" className="fd-avatar" aria-label={`${me.name}. Change view`} aria-haspopup="dialog" aria-expanded={switching} onClick={() => setSwitching((x) => !x)}>
          {me.initials}
        </button>
        {switching && avatar.current && <PersonaPopover anchor={avatar.current} place="below" onClose={() => setSwitching(false)} />}
      </header>

      <main className="fd-main">
        {open ? (
          open.kind === "ticket" ? (
            <TicketView s={s} t={open.t} />
          ) : (
            <JobView s={s} j={open.j} label={open.label} />
          )
        ) : (
          <>
            <section className="fd-hello">
              <h1>{(() => { const h = new Date().getHours(); return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening"; })()}, Jamie</h1>
              <p>
                {shift
                  ? shift.kind === "site"
                    ? `On site today: ${shift.label}, ${shift.hours} h.`
                    : shift.kind === "leave"
                      ? "You're on leave today."
                      : shift.label
                  : "Nothing rostered today."}{" "}
                {items.length ? `${items.length} ${items.length === 1 ? "thing" : "things"} on your list.` : ""}
              </p>
            </section>
            <ul className="fd-list">
              {items.map((x) => {
                const id = x.kind === "ticket" ? x.t.id : x.j.id;
                const repeat = x.kind === "ticket" && x.t.visits.length >= 2;
                return (
                  <li key={id}>
                    <button type="button" className="fd-card" onClick={() => setOpenId(id)}>
                      <span className="fd-card-top">
                        <b>{id}</b>
                        <span className={"fd-tag" + (x.kind === "ticket" && x.t.priority === "P1" ? " is-bad" : "")}>{x.kind === "ticket" ? `${x.t.priority} · ${x.t.status}` : x.j.stage}</span>
                      </span>
                      <span className="fd-card-what">{x.kind === "ticket" ? x.t.fault : x.label}</span>
                      <span className="fd-card-where">{x.kind === "ticket" ? `${x.t.customer}, ${x.t.site}` : `${x.j.client}, ${x.j.site}`}</span>
                      {repeat && x.kind === "ticket" && <span className="fd-card-note">Visit {x.t.visits.length + 1}. {x.t.unresolved}</span>}
                    </button>
                  </li>
                );
              })}
              {!items.length && <li className="fd-empty">Nothing assigned to you today.</li>}
            </ul>
            <p className="fd-foot">Fictional demonstration data. Costs and margins are not shown in the site view.</p>
          </>
        )}
      </main>

      <div className="fd-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="fd-toast">
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function Directions({ name, at }: { name: string; at: LatLng }) {
  return (
    <section className="fd-block">
      <h2>Directions</h2>
      <div className="fd-map">
        <LiveMap
          label={`Map from the Cillin Hill yard to ${name}`}
          height={190}
          places={[{ key: "yard", name: "Moroney yard, Cillin Hill", at: YARD, color: "var(--ink)" }]}
          sites={[{ name, at, place: "yard", van: true }]}
        />
      </div>
      <p className="fd-dim">From the Cillin Hill yard to {name}.</p>
    </section>
  );
}

function UpdateBox({ onPost, placeholder }: { onPost: (text: string) => void; placeholder: string }) {
  const [text, setText] = useState("");
  return (
    <section className="fd-block">
      <h2>Post an update</h2>
      <label className="fd-label" htmlFor="fd-update">
        What happened on site
      </label>
      <textarea id="fd-update" className="fd-input" rows={3} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} />
      <button
        type="button"
        className="fd-btn"
        disabled={!text.trim()}
        onClick={() => {
          onPost(text.trim());
          setText("");
        }}
      >
        Post update
      </button>
    </section>
  );
}

function TicketView({ s, t }: { s: OpsState; t: Ticket }) {
  const at = where(t.customer, t.region);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string>("");
  const [repair, setRepair] = useState("");
  const [caption, setCaption] = useState("");
  const [part, setPart] = useState({ item: "", spec: "", qty: "1" });
  const canComplete = t.status !== "Awaiting verification" && t.status !== "Completed";

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setPhoto(await shrink(f));
    } catch {
      setPhoto("");
    }
    e.target.value = "";
  };

  return (
    <div className="fd-detail">
      <section className="fd-block">
        <h2>{t.fault}</h2>
        <p className="fd-dim">
          {t.asset}. {t.site}.
        </p>
        <p>{t.unresolved}</p>
        {t.nextVisit && <p className="fd-dim">Next visit booked for {fmtDate(t.nextVisit)}.</p>}
      </section>

      <Directions name={`${t.customer}, ${t.site}`} at={at} />

      <section className="fd-block">
        <h2>Visits so far</h2>
        <ol className="fd-visits">
          {t.visits.map((v, i) => (
            <li key={i}>
              <b>
                {fmtDate(v.date)} · {nameOf(s, v.who)}
              </b>
              <span>{v.outcome}</span>
            </li>
          ))}
          {!t.visits.length && <li className="fd-dim">First visit.</li>}
        </ol>
      </section>

      <section className="fd-block">
        <h2>Parts</h2>
        {t.parts.map((p, i) => {
          const r = p.reqId ? s.materials.find((m) => m.id === p.reqId) : undefined;
          return (
            <div key={i} className="fd-part">
              <div>
                <b>
                  {p.qty} × {p.item}
                </b>
                <small>{p.spec}</small>
                <small>{r ? `${r.id}: ${r.stage}${r.expected ? `, due ${fmtDate(r.expected)}` : ""}` : "Not requested yet"}</small>
              </div>
              {!r && (
                <button type="button" className="fd-btn is-small" onClick={() => ops.createPartsRequest(t.id, i)}>
                  Request it
                </button>
              )}
            </div>
          );
        })}
        <details className="fd-more">
          <summary>Ask for another part</summary>
          <label className="fd-label" htmlFor="fd-pi">
            Part
          </label>
          <input id="fd-pi" className="fd-input" value={part.item} onChange={(e) => setPart({ ...part, item: e.target.value })} placeholder="e.g. Overload relay" />
          <label className="fd-label" htmlFor="fd-ps">
            Specification
          </label>
          <input id="fd-ps" className="fd-input" value={part.spec} onChange={(e) => setPart({ ...part, spec: e.target.value })} placeholder="Make, model, rating" />
          <label className="fd-label" htmlFor="fd-pq">
            Quantity
          </label>
          <input id="fd-pq" className="fd-input" inputMode="numeric" value={part.qty} onChange={(e) => setPart({ ...part, qty: e.target.value.replace(/\D/g, "") })} />
          <button
            type="button"
            className="fd-btn"
            disabled={!part.item.trim() || !part.spec.trim()}
            onClick={() => {
              const qty = Math.max(1, Number(part.qty) || 1);
              mutate((d) => {
                const tk = d.tickets.find((x) => x.id === t.id)!;
                tk.parts.push({ item: part.item.trim(), spec: part.spec.trim(), qty, estCost: 0, supplier: "To be sourced" });
              }, `${t.id}: part added from site`, { kind: "ticket", id: t.id });
              ops.createPartsRequest(t.id, t.parts.length);
              setPart({ item: "", spec: "", qty: "1" });
            }}
          >
            Send to purchasing
          </button>
        </details>
      </section>

      <UpdateBox
        placeholder="Arrived 09:10. Isolated the panel, checked the coil…"
        onPost={(text) =>
          mutate(
            (d) => {
              const tk = d.tickets.find((x) => x.id === t.id)!;
              tk.comms.unshift({ id: `c-${++d.seq}`, at: nowIso(), who: ME, text, kind: "update" });
              tk.lastUpdate = d.today;
            },
            `${t.id} update from site`,
            { kind: "ticket", id: t.id },
          )
        }
      />

      <section className="fd-block">
        <h2>Photos</h2>
        <div className="fd-photos">
          {t.evidence.map((e) => (
            <figure key={e.id}>
              <img src={e.photo} alt={e.caption} />
              <figcaption>{e.caption}</figcaption>
            </figure>
          ))}
          {photo && (
            <figure className="is-new">
              <img src={photo} alt="New photo, not yet submitted" />
              <figcaption>New, not yet submitted</figcaption>
            </figure>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
        <div className="fd-row">
          <button type="button" className="fd-btn is-ghost" onClick={() => fileRef.current?.click()}>
            Take a photo
          </button>
          <button type="button" className="fd-btn is-ghost" onClick={() => setPhoto(`/sites/site-${(t.evidence.length % 14) + 1}.jpg`)}>
            Use a sample photo
          </button>
        </div>
      </section>

      {canComplete ? (
        <section className="fd-block is-finish">
          <h2>Submit the repair</h2>
          <p className="fd-dim">A supervisor checks the readings and photos before the ticket closes.</p>
          <label className="fd-label" htmlFor="fd-rep">
            What you did and the test results
          </label>
          <textarea id="fd-rep" className="fd-input" rows={3} value={repair} onChange={(e) => setRepair(e.target.value)} placeholder="Replaced the contactor, IR test 200 MΩ, ran for an hour under load" />
          <label className="fd-label" htmlFor="fd-cap">
            Photo caption
          </label>
          <input id="fd-cap" className="fd-input" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="New contactor fitted, panel closed" />
          <button
            type="button"
            className="fd-btn is-primary"
            disabled={!repair.trim() || !photo}
            onClick={() => {
              ops.recordRepair(t.id, repair.trim(), photo, caption.trim() || "Repair photo");
              setRepair("");
              setCaption("");
              setPhoto("");
            }}
          >
            Submit for verification
          </button>
          {!photo && <p className="fd-dim">Add a photo first.</p>}
        </section>
      ) : (
        <section className="fd-block is-finish">
          <h2>Submitted</h2>
          <p>{t.status === "Completed" ? `Verified${t.verifiedBy ? " by " + nameOf(s, t.verifiedBy) : ""}.` : "Waiting for a supervisor to verify."}</p>
        </section>
      )}
    </div>
  );
}

function JobView({ s, j, label }: { s: OpsState; j: Job; label: string }) {
  const at = where(j.client, j.region);
  return (
    <div className="fd-detail">
      <section className="fd-block">
        <h2>{label}</h2>
        <p className="fd-dim">
          {j.title}. {j.site}.
        </p>
        <p>
          Contracts manager {nameOf(s, j.cm)}
          {j.supervisor ? `, supervisor ${nameOf(s, j.supervisor)}` : ""}. {j.progress}% complete.
        </p>
        {j.block && <p className="fd-warn">On hold: {j.block.reason}</p>}
      </section>
      <Directions name={`${j.client}, ${j.site}`} at={at} />
      <section className="fd-block">
        <h2>Latest from site</h2>
        <ol className="fd-visits">
          {j.notes.slice(0, 4).map((n) => (
            <li key={n.id}>
              <b>
                {fmtDate(n.at.slice(0, 10))} · {nameOf(s, n.who) || n.who}
              </b>
              <span>{n.text}</span>
            </li>
          ))}
        </ol>
      </section>
      <UpdateBox placeholder="Second fix done on level 2, waiting on the ceiling grid…" onPost={(text) => ops.recordUpdate(j.id, text, undefined, ME)} />
    </div>
  );
}
