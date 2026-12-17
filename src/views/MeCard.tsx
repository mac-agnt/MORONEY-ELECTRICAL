import { useRef, useState } from "react";
import { Seg } from "../components/ui";
import { PersonaPopover, usePersona } from "./PersonaSwitch";
import { usePersist } from "../components/usePersist";
import type { Ev } from "./pages/work/calendar/model";
import * as M from "./topbar/model";
import "../styles/me.css";

/* The signed-in card at the foot of the rail: who you are and how reachable you
   are. Available lets everything through; Focus holds anything that isn't urgent
   until the next meeting (or an hour); Away hands approvals to your delegate.
   The top-bar island and Team today read the same status. */

const MODES = [
  { id: "available", label: "Available" },
  { id: "focus", label: "Focus" },
  { id: "away", label: "Away" },
];

function useStatus() {
  const [status, setStatus] = usePersist<M.Status>("me:status", { mode: "available" });
  const [calEvents] = usePersist<Ev[]>("cal:events", []);
  const [filled] = usePersist<string[]>("cal:filled", []);
  const pick = (id: string) => {
    const now = Date.now();
    if (id === "focus") setStatus({ mode: "focus", until: M.focusUntil(M.myMeetings(M.eventsToday(calEvents, filled), now), now) });
    else setStatus({ mode: id as M.Mode });
  };
  return { status, pick };
}

const WORD: Record<M.Mode, string> = { available: "Available", focus: "Focus", away: "Away" };

/** Avatar, name and role. The dot on the avatar is your status; pressing the avatar opens Change view. */
export function MeRow() {
  const { status } = useStatus();
  const who = usePersona();
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className="me-row">
      <button ref={ref} type="button" className={"me-avatar is-" + status.mode} title={"Change view (" + WORD[status.mode] + ")"} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {who.initials}
      </button>
      <div className="me-who">
        <div className="me-name">{who.name}</div>
        <div className="me-role">
          {M.ME.org} · {who.role}
        </div>
      </div>
      {open && ref.current && <PersonaPopover anchor={ref.current} place="above" onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Available, Focus or Away, and one line on what that does right now. */
export function MeStatus() {
  const { status, pick } = useStatus();
  const note =
    status.mode === "focus"
      ? "Holding updates until " + M.clock(status.until || Date.now()) + ". Urgent still gets through."
      : status.mode === "away"
        ? M.ME.delegate + " has your approvals. Urgent still gets through."
        : "Everything reaches you as it lands.";
  return (
    <div className="me-status">
      <Seg size="sm" label="Your status" value={status.mode} onPick={pick} items={MODES} />
      <p className="me-status-note" key={status.mode}>
        {note}
      </p>
    </div>
  );
}

/** The collapsed rail's avatar, with the same status dot. It opens Change view too. */
export function MeMini() {
  const { status } = useStatus();
  const who = usePersona();
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={ref} type="button" className={"me-avatar is-mini is-" + status.mode} title={who.name + ", " + WORD[status.mode] + ". Change view"} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {who.initials}
      </button>
      {open && ref.current && <PersonaPopover anchor={ref.current} place="right" onClose={() => setOpen(false)} />}
    </>
  );
}
