/* Parts shared by Small Works, Purchasing and Quality: a site-photo picker for evidence, and a
   step strip that shows how far a record is along its route to done. Styles in ops-smallworks.css. */

import type { ReactNode } from "react";
import { cls } from "../kit";
import "../../../../styles/ops-smallworks.css";

export const SITE_PHOTOS = Array.from({ length: 14 }, (_, i) => `/sites/site-${i + 1}.jpg`);

/** A file name from the register that is one of the site photos, as an image path (else null). */
export const photoPath = (name: string) => {
  if (name.startsWith("/sites/")) return name;
  return /^site-\d+\.jpg$/.test(name) ? `/sites/${name}` : null;
};

export function PhotoPick({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="sw-pick" role="radiogroup" aria-label={label}>
      {SITE_PHOTOS.map((p, i) => (
        <button key={p} type="button" role="radio" aria-checked={value === p} aria-label={`Site photo ${i + 1}`} className={cls("sw-pick-item", value === p && "is-on")} onClick={() => onChange(p)}>
          <img src={p} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
}

export type StepState = "done" | "now" | "todo";
export type Step = { label: string; done: boolean; note?: string };

/** Marks the first unfinished step as the current one. */
export function Steps({ steps, label }: { steps: Step[]; label: string }) {
  const first = steps.findIndex((s) => !s.done);
  return (
    <ol className="sw-steps" aria-label={label} style={{ ["--n" as string]: steps.length }}>
      {steps.map((st, i) => {
        const state: StepState = st.done ? "done" : i === first ? "now" : "todo";
        return (
          <li key={st.label} className={"is-" + state} aria-current={state === "now" ? "step" : undefined}>
            <i aria-hidden="true">
              {state === "done" ? (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.2 4.2L19 7" />
                </svg>
              ) : (
                i + 1
              )}
            </i>
            <b>{st.label}</b>
            {st.note && <small>{st.note}</small>}
          </li>
        );
      })}
    </ol>
  );
}

/** Like kit's Field, but a group rather than a <label>, for controls made of several buttons. */
export function GroupField({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <div className={cls("ops-field", error && "is-error")} role="group" aria-label={label}>
      <span className="ops-field-label">{label}</span>
      {children}
      {hint && !error && <span className="ops-field-hint">{hint}</span>}
      {error && <span className="ops-field-error">{error}</span>}
    </div>
  );
}
