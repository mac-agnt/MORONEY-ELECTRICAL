import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ops, useOps } from "../ops/store";
import type { Persona } from "../ops/types";
import "../styles/persona.css";

/* Change view: the demo is seen as Sean (director), Marie-Claire (small works) or a site
   electrician (mobile, no commercial figures). Opened from the status square at the foot of the
   rail, expanded or collapsed. The choice lives in the ops store, so it survives a reload. */

export const PERSONAS: { id: Persona; name: string; initials: string; role: string; note: string }[] = [
  { id: "sean", name: "Sean Moroney", initials: "SM", role: "Director", note: "Every module, costs and margins, management view" },
  { id: "marie", name: "Marie-Claire", initials: "MC", role: "Maintenance Works Coordinator", note: "Small works queue first, parts and return visits" },
  { id: "field", name: "Jamie Fitzgerald", initials: "JF", role: "Site Electrician", note: "Phone view: today's work, updates and photos. No commercial figures" },
];
export const personaOf = (id: Persona) => PERSONAS.find((p) => p.id === id) || PERSONAS[0];
export function usePersona() {
  return personaOf(useOps().persona);
}

export function PersonaPopover({ anchor, onClose, place }: { anchor: HTMLElement; onClose: () => void; place: "above" | "right" | "below" }) {
  const s = useOps();
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; bottom?: number; top?: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const h = window.innerHeight;
    const w = Math.min(340, window.innerWidth - 24);
    if (place === "below") setPos({ left: Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12)), top: r.bottom + 10 });
    else {
      const fit = (x: number) => Math.max(12, Math.min(x, window.innerWidth - w - 12));
      setPos(place === "right" ? { left: fit(r.right + 12), bottom: Math.max(12, h - r.bottom) } : { left: fit(r.left - 6), bottom: h - r.top + 10 });
    }
  }, [anchor, place]);

  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    box.current?.querySelector<HTMLButtonElement>(".pv-opt.is-on")?.focus();
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key);
    };
  }, [anchor, onClose]);

  if (!pos) return null;
  return createPortal(
    <div ref={box} className="pv-pop" role="dialog" aria-label="Change view" style={{ left: pos.left, bottom: pos.bottom, top: pos.top }}>
      <div className="pv-head">
        <b>Change view</b>
        <span>See Pulse as each person would.</span>
      </div>
      <div className="pv-list" role="radiogroup" aria-label="View as">
        {PERSONAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={s.persona === p.id}
            className={"pv-opt" + (s.persona === p.id ? " is-on" : "")}
            onClick={() => {
              ops.setPersona(p.id);
              onClose();
            }}
          >
            <span className="pv-av">{p.initials}</span>
            <span className="pv-txt">
              <b>{p.name}</b>
              <small>{p.role}</small>
              <em>{p.note}</em>
            </span>
            <svg className="pv-tick" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.2 4.2L19 7" />
            </svg>
          </button>
        ))}
      </div>
      <div className="pv-foot">
        {confirmReset ? (
          <>
            <span>Put every record back to the starting demo?</span>
            <button type="button" className="pv-link" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="pv-link is-strong"
              onClick={() => {
                ops.reset();
                setConfirmReset(false);
                onClose();
              }}
            >
              Reset
            </button>
          </>
        ) : (
          <>
            <span>Demo data, saved in this browser.</span>
            <button type="button" className="pv-link" onClick={() => setConfirmReset(true)}>
              Reset demo
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
