import { useEffect, useState, type ReactNode } from "react";
import { Btn } from "../../../../components/ui";

/** A button that asks once before it acts: the first press shows what will happen and a Confirm. */
export default function ConfirmBtn({ label, confirm, question, onConfirm, variant = "primary", size = "sm", icon, title, disabled }: {
  label: ReactNode;
  confirm?: ReactNode;
  question?: ReactNode;
  onConfirm: () => void;
  variant?: "primary" | "secondary" | "solid" | "danger";
  size?: "sm" | "md";
  icon?: ReactNode;
  title?: string;
  disabled?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const t = window.setTimeout(() => setAsking(false), 8000);
    return () => window.clearTimeout(t);
  }, [asking]);
  if (!asking)
    return (
      <Btn variant={variant} size={size} icon={icon} title={title} disabled={disabled} onClick={(e) => { e.stopPropagation(); setAsking(true); }}>
        {label}
      </Btn>
    );
  return (
    <span className="rp-confirm" role="group" aria-label="Confirm" onClick={(e) => e.stopPropagation()}>
      {question && <span className="rp-confirm-q">{question}</span>}
      <Btn variant="solid" size={size} autoFocus onClick={() => { setAsking(false); onConfirm(); }}>
        {confirm || "Confirm"}
      </Btn>
      <Btn variant="ghost" size={size} onClick={() => setAsking(false)}>
        Cancel
      </Btn>
    </span>
  );
}
